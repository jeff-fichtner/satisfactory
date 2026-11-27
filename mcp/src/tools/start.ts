import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { planPlacements } from '../build/layout.js';
import { unlocksOf } from '../build/unlocks.js';
import { partsOf, type How } from '../start/parts.js';
import { planNextStep } from '../start/plan.js';
import { unlockPath, type Target } from '../start/path.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { layoutAnswer } from './build.js';
import { loadSave, resolveSave, saveArg } from './save-arg.js';

const target = z
  .union([
    z.object({ phase: z.number().int().describe('A space elevator phase.') }),
    z.object({ item: z.string().describe('A part: class or display name.'), ratePerMin: z.number() }),
  ])
  .optional()
  .describe('What to work toward; default the next space elevator phase.');

/** The target asked for, resolved against the game data. */
function targetOf(ctx: ToolContext, asked: z.infer<typeof target>): Target | undefined {
  if (asked === undefined) return undefined;
  if ('phase' in asked) return { kind: 'phase', phase: asked.phase };
  const wanted = asked.item.toLowerCase();
  const item = [...ctx.catalog.items.values()].find(
    (i) => i.className.toLowerCase() === wanted || i.displayName.toLowerCase() === wanted,
  );
  if (item === undefined) throw new Error(`"${asked.item}" is not an item in the game data.`);
  return { kind: 'part', item: item.className, ratePerMin: asked.ratePerMin };
}

export function registerStartTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'unlock_path',
    {
      title: 'Unlock path',
      description:
        "The shortest path of HUB upgrades, milestones and space elevator deliveries from where a save's run stands to a target (default the next phase): only what the target's production needs (standard recipes without fluids, laid out the builder's way), each after what it needs, what unlocks the making of later costs first. Each step lists its parts with how many the user holds, how many the factory makes over the time given, how many are still to make, and how (a machine once unlocked, the craft bench before that, or mining). Also names what cannot be reached.",
      inputSchema: {
        save: saveArg,
        target,
        minutes: z.number().optional().describe('Minutes of play the factory makes parts for; default 60.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, target: asked, minutes }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const path = unlockPath(loaded.save, ctx.catalog, world, targetOf(ctx, asked));
        const parts = partsOf(path, loaded.save, ctx.catalog, world, minutes ?? 60);
        const name = (c: string): string => ctx.catalog.displayName(c);
        const howText = (h: How): string =>
          h.kind === 'machine'
            ? `${name(h.recipe)} in a ${name(h.machine)}`
            : h.kind === 'craft bench'
              ? `${name(h.recipe)} at the craft bench`
              : h.kind === 'mined'
                ? 'mined'
                : 'nothing unlocked makes it';
        const steps = path.steps.map((s, i) => ({
          step: s.displayName,
          schematic: s.schematic,
          kind: s.kind,
          tier: s.tier,
          why: s.why,
          parts: (parts[i]?.parts ?? []).map((p) => ({
            item: name(p.item),
            className: p.item,
            needed: p.needed,
            held: p.held,
            madePerMin: Math.round(p.madePerMin * 100) / 100,
            stillToMake: Math.ceil(p.stillToMake),
            how: howText(p.how),
          })),
        }));
        const toward =
          path.target.kind === 'phase' ? `phase ${String(path.target.phase)}` : name(path.target.item);
        const summary =
          steps.length === 0
            ? `Nothing left to unlock for ${toward}.`
            : `${String(steps.length)} steps to ${toward}: ${steps.map((s) => s.step).join(', ')}.`;
        return ok(
          `${summary}${path.blocked.length > 0 ? ` Cannot reach: ${path.blocked.join(' ')}` : ''}`,
          { target: path.target, steps, blocked: path.blocked },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'plan_next_step',
    {
      title: 'Plan next step',
      description:
        "Plans the build for the next step of the unlock path (or the target phase's delivery when nothing is left to unlock): what the step still needs made beyond what the user holds and makes in the time given, and for each resource it comes from, a site at the nearest free node or group of nodes: an outpost (the miner on its node, a floor with a walkway, walls and a roof as unlocked) with the lines making those parts beside it, each into its own storage container, powered by biomass burners fed from a fuel box. Lines are scaled to what one miner and its belt carry, using the best miner and the fastest belt unlocked; before splitters are unlocked they are single machines fed straight. A standing site with ore to spare grows instead when it gives at least what a new site would: new lines south of it on its intake, its miner turned up, burners added to its bank when its grid falls short. Standing outposts gain the floor, walls or roof they lack once unlocked, unless changed by hand or something stands in the way. Everything the user built, by hand or not, counts. Parts nothing unlocked can make are listed for the craft bench. Nothing is written; returns the plan with pictures and a layout id for build.",
      inputSchema: {
        save: saveArg,
        target,
        minutes: z.number().optional().describe('Minutes of play to finish the step in; default 60.'),
        reach: z.number().optional().describe('Metres from the HUB to look for nodes; default 300.'),
        group: z.number().optional().describe('Metres within which nodes share an outpost; default 40.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, target: asked, minutes, reach, group }) => {
      try {
        const { ref, bytes, save: raw } = await ctx.saves.snapshot(resolveSave(ctx, save));
        const world = ctx.world.forBuild(ref.buildVersion);
        const unlocks = unlocksOf(raw, ctx.catalog);
        const plan = planNextStep(raw, ctx.catalog, world, unlocks, {
          target: targetOf(ctx, asked),
          minutes,
          reachMetres: reach,
          groupMetres: group,
        });
        const name = (c: string): string => ctx.catalog.displayName(c);
        const summary = {
          step: plan.step?.displayName ?? null,
          parts: plan.parts.map((p) => ({
            item: name(p.item),
            needed: p.needed,
            held: p.held,
            madePerMin: Math.round(p.madePerMin * 100) / 100,
            stillToMake: Math.ceil(p.stillToMake),
          })),
          craft: plan.craft.map((c) => ({ item: name(c.item), amount: c.amount })),
          sites: plan.sites.map((s) => ({
            site: s.ref,
            resource: name(s.resource),
            extends: s.extends,
            nodes: s.nodes.map((n) => n.slice(n.lastIndexOf('.') + 1)),
            lines: s.lines.map((l) => ({
              item: name(l.item),
              perMinute: Math.round(l.ratePerMin * 100) / 100,
              into: l.container,
            })),
            burners: s.burners,
            fuelPerHour: s.fuelPerHour.map((f) => ({ item: name(f.item), amount: Math.round(f.amount) })),
            gainsLater: s.gainsLater,
            notes: s.notes,
          })),
          outposts: plan.outposts.map((o) => ({ ...o, node: o.node.slice(o.node.lastIndexOf('.') + 1) })),
          notes: plan.notes,
          refusals: plan.refusals,
        };
        const r = plan.request;
        if (r === null) {
          const why = plan.notes[0] ?? 'Nothing to build for this step.';
          return ok(`${plan.step === null ? '' : `Next: ${plan.step.displayName}. `}${why}`, summary, ref);
        }
        const layout = planPlacements(
          { save: raw, catalog: ctx.catalog, world, unlocks },
          r.placements,
          undefined,
          {
            rows: r.rows,
            banks: r.banks,
            links: r.links,
            structures: r.structures,
            power: r.power,
            clocks: r.clocks,
          },
        );
        const id = ctx.layouts.add(layout, ref, bytes);
        return layoutAnswer(ctx, id, layout, raw, world, ref, summary);
      } catch (error) {
        return fail(error);
      }
    },
  );
}
