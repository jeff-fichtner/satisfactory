import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { partsOf, type How } from '../start/parts.js';
import { unlockPath, type Target } from '../start/path.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const target = z
  .union([
    z.object({ phase: z.number().int().describe('A space elevator phase.') }),
    z.object({ item: z.string().describe('A part: class or display name.'), ratePerMin: z.number() }),
  ])
  .optional()
  .describe('What to work toward; default the next space elevator phase.');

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
        let goal: Target | undefined;
        if (asked !== undefined && 'phase' in asked) goal = { kind: 'phase', phase: asked.phase };
        if (asked !== undefined && 'item' in asked) {
          const wanted = asked.item.toLowerCase();
          const item = [...ctx.catalog.items.values()].find(
            (i) => i.className.toLowerCase() === wanted || i.displayName.toLowerCase() === wanted,
          );
          if (item === undefined) throw new Error(`"${asked.item}" is not an item in the game data.`);
          goal = { kind: 'part', item: item.className, ratePerMin: asked.ratePerMin };
        }
        const path = unlockPath(loaded.save, ctx.catalog, world, goal);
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
}
