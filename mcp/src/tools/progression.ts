import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { Catalog } from '../gamedata/catalog.js';
import { gameInfo, type GameInfo, type RecipeLine } from '../gamedata/info.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { lockedSchematics, progressionOf } from '../save/progression.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const kinds = ['milestones', 'research', 'alternates'] as const;

/** Item amounts with the game's names beside the class names. */
const named = (
  catalog: Catalog,
  amounts: ItemAmount[],
): { item: string; className: string; amount: number }[] =>
  amounts.map((a) => ({
    item: catalog.displayName(a.item),
    className: a.item,
    amount: Math.round(a.amount * 100) / 100,
  }));

const names = (catalog: Catalog, classNames: string[]): string[] =>
  classNames.map((c) => catalog.displayName(c));

function recipeLine(catalog: Catalog, r: RecipeLine): Record<string, unknown> {
  return {
    recipe: r.displayName,
    className: r.className,
    perMinute: { in: named(catalog, r.ingredients), out: named(catalog, r.products) },
    machines: names(catalog, r.machines),
    alternate: r.alternate,
  };
}

function describe(catalog: Catalog, info: GameInfo): Record<string, unknown> {
  const head = { kind: info.kind, name: info.displayName, className: info.className };
  switch (info.kind) {
    case 'item':
      return {
        ...head,
        form: info.form,
        sinkPoints: info.sinkPoints,
        energyMJ: info.energyMJ,
        madeBy: info.madeBy.map((r) => recipeLine(catalog, r)),
        usedIn: info.usedIn.map((r) => recipeLine(catalog, r)),
        unlockedBy: names(catalog, info.unlockedBy),
      };
    case 'building':
      return {
        ...head,
        powerMW: info.powerMW,
        buildCost: named(catalog, info.buildCost),
        runs: info.runs.map((r) => recipeLine(catalog, r)),
        unlockedBy: names(catalog, info.unlockedBy),
      };
    case 'recipe':
      return { ...head, ...recipeLine(catalog, info.recipe), unlockedBy: names(catalog, info.unlockedBy) };
    case 'schematic':
      return {
        ...head,
        type: info.type,
        tier: info.tier,
        cost: named(catalog, info.cost),
        unlocks: {
          buildings: names(catalog, info.unlocks.buildings),
          recipes: names(catalog, info.unlocks.recipes),
        },
        prerequisites: names(catalog, info.prerequisites),
      };
  }
}

export function registerProgressionTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'progression',
    {
      title: 'Progression',
      description:
        "Where a save's run stands: its space elevator phase, what the next phase needs against what is delivered, the milestone tiers open (none beyond Tier 0 until every HUB upgrade is done), and the milestones, MAM research and alternate recipes unlocked.",
      inputSchema: { save: saveArg },
      annotations: { readOnlyHint: true },
    },
    async ({ save }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const p = progressionOf(loaded.save, ctx.catalog, world);
        const next =
          p.next === null
            ? null
            : {
                phase: p.next.phase,
                items: p.next.items.map((i) => ({
                  ...i,
                  item: ctx.catalog.displayName(i.item),
                  className: i.item,
                })),
              };
        const needs =
          next === null
            ? 'every phase is delivered'
            : `phase ${String(next.phase)} needs ${next.items.map((i) => `${String(i.remaining)} more ${i.item}`).join(', ')}`;
        return ok(
          `Space elevator phase ${String(p.phase)}; milestone tiers open up to ${String(p.tiersOpen)}; ${needs}. Unlocked: ${String(p.unlocked.milestones.length)} milestones and HUB upgrades, ${String(p.unlocked.research.length)} MAM research, ${String(p.unlocked.alternates.length)} alternate recipes.`,
          {
            phase: p.phase,
            tiersOpen: p.tiersOpen,
            next,
            complete: p.complete,
            unlocked: {
              milestones: names(ctx.catalog, p.unlocked.milestones),
              research: names(ctx.catalog, p.unlocked.research),
              alternates: names(ctx.catalog, p.unlocked.alternates),
            },
          },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'what_to_unlock',
    {
      title: 'What to unlock',
      description:
        'Milestones, MAM research and alternate recipes a save has not unlocked, those it can unlock now first (tier open, nothing missing), each with its cost, the buildings and recipes it unlocks, and what must come first. Alternate recipes come from hard drives, at random.',
      inputSchema: {
        save: saveArg,
        type: z
          .enum(kinds)
          .optional()
          .describe('Only milestones (with the HUB upgrades), MAM research or alternate recipes.'),
        limit: z.number().int().optional().describe('How many to list; default 40.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, type, limit }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const locked = lockedSchematics(
          loaded.save,
          ctx.catalog,
          world,
          type === undefined ? [...kinds] : [type],
        );
        const now = locked.filter((l) => l.available);
        const shown = locked.slice(0, limit ?? 40).map((l) => ({
          name: l.displayName,
          className: l.className,
          type: l.type,
          tier: l.tier,
          available: l.available,
          cost: named(ctx.catalog, l.cost),
          unlocks: {
            buildings: names(ctx.catalog, l.unlocks.buildings),
            recipes: names(ctx.catalog, l.unlocks.recipes),
          },
          prerequisites: names(ctx.catalog, l.prerequisites),
          missing: names(ctx.catalog, l.missing),
          via: l.via,
        }));
        return ok(
          `${String(locked.length)} locked, ${String(now.length)} can be unlocked now${
            now.length > 0
              ? `: ${now
                  .slice(0, 8)
                  .map((l) => l.displayName)
                  .join(', ')}${now.length > 8 ? ', …' : ''}`
              : ''
          }.`,
          { locked: shown, total: locked.length, availableNow: now.length },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'game_info',
    {
      title: 'Game info',
      description:
        'What the game data says about an item, building, recipe or milestone by class name or display name, whether or not any save has reached it: how an item is made and what uses it, what a building costs and runs, what a recipe takes and makes per minute, what a milestone costs and unlocks, and what unlocks each. Needs no save.',
      inputSchema: { name: z.string().describe('A class name or display name.') },
      annotations: { readOnlyHint: true },
    },
    ({ name }) => {
      const found = gameInfo(ctx.catalog, name);
      if (found.length === 0)
        return fail(new Error(`"${name}" is not an item, building, recipe or milestone in the game data.`));
      return ok(
        `${String(found.length)} match${found.length === 1 ? '' : 'es'} for "${name}": ${found.map((f) => `${f.displayName} (${f.kind})`).join(', ')}.`,
        {
          matches: found.map((f) => describe(ctx.catalog, f)),
        },
      );
    },
  );
}
