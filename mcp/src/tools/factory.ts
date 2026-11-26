import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { compareSaves } from '../save/compare.js';
import { buildModel, type Building } from '../save/model.js';
import { computeRates } from '../save/rates.js';
import { readStock } from '../save/stock.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const round = (n: number, places = 2): number => Math.round(n * 10 ** places) / 10 ** places;

/** Production buildings grouped by type, recipe, clock speed and somersloops. */
function groupBuildings(buildings: Building[]): Record<string, unknown>[] {
  const groups = new Map<string, Record<string, unknown> & { count: number; idle: number }>();
  for (const b of buildings) {
    const key = [b.className, b.recipe ?? b.fuel ?? '', round(b.clockSpeed, 4), b.amplification].join('|');
    let group = groups.get(key);
    if (group === undefined) {
      group = {
        type: b.displayName,
        className: b.className,
        kind: b.kind,
        recipe: b.recipe,
        fuel: b.fuel,
        clockPercent: round(b.clockSpeed * 100),
        amplification: b.amplification,
        count: 0,
        idle: 0,
      };
      groups.set(key, group);
    }
    group.count++;
    if (b.idle) group.idle++;
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

export function registerFactoryTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'whats_built',
    {
      title: "What's built",
      description:
        'Counts of everything placed in a save, and its production, extraction and power buildings grouped by recipe, clock speed and somersloops. Give `type` (a building class or display name) to list each building of that type with its position.',
      inputSchema: {
        save: saveArg,
        type: z.string().optional().describe('A building class name or display name to list individually.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, type }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const model = buildModel(loaded.save, ctx.catalog);
        const wanted = type?.toLowerCase();
        if (wanted !== undefined) {
          const matches = model.buildings.filter(
            (b) => b.className.toLowerCase() === wanted || b.displayName.toLowerCase() === wanted,
          );
          return ok(
            `${matches.length} buildings of type "${type ?? ''}".`,
            { buildings: matches },
            loaded.ref,
          );
        }
        const placed = model.counts.reduce((n, c) => n + c.count, 0);
        return ok(
          `${placed} things placed in ${model.counts.length} types; ${model.buildings.length} production, extraction and power buildings; ${model.unknown.length} types not in the game data.`,
          { production: groupBuildings(model.buildings), counts: model.counts, unknown: model.unknown },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'production_rates',
    {
      title: 'Production rates',
      description:
        "Nominal per-minute production and consumption of every item in a save (recipes at their clock speeds, somersloops on outputs, generators at full power, extractors at their node's purity), shortfalls first. Extractors are counted when world data exists for the save's game build; otherwise they are listed as not counted.",
      inputSchema: {
        save: saveArg,
        item: z.string().optional().describe('Only this item (class or display name).'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, item }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const build = loaded.ref.buildVersion;
        const world = ctx.world.has(build) ? ctx.world.forBuild(build) : undefined;
        const withoutWorld = `none for this save's game build ${String(build)} (builds on hand: ${
          ctx.world.builds().join(', ') || 'none'
        })`;
        const result = computeRates(
          buildModel(loaded.save, ctx.catalog),
          ctx.catalog,
          world?.nodeLookup,
          withoutWorld,
        );
        const wanted = item?.toLowerCase();
        const rates = result.rates
          .filter(
            (r) =>
              wanted === undefined ||
              r.item.toLowerCase() === wanted ||
              r.displayName.toLowerCase() === wanted,
          )
          .map((r) => ({
            ...r,
            producedPerMin: round(r.producedPerMin),
            consumedPerMin: round(r.consumedPerMin),
            net: round(r.net),
          }));
        const shortfalls = rates.filter((r) => r.status === 'shortfall');
        return ok(
          `${rates.length} items; ${shortfalls.length} short (${shortfalls
            .slice(0, 5)
            .map((r) => `${r.displayName} ${r.net}/min`)
            .join(', ')}). ${result.extractorsWithoutRate.length} extractors not counted. World data: ${
            world === undefined ? withoutWorld : `game build ${String(build)}`
          }.`,
          {
            rates,
            extractorsWithoutRate: result.extractorsWithoutRate,
            notCounted: result.notCounted,
            worldData:
              world === undefined ? { missing: withoutWorld } : { build, gameVersion: world.gameVersion },
          },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'stock',
    {
      title: 'Stock',
      description:
        'What the player holds: items in storage containers, the player inventory and the dimensional depot, separately and in total.',
      inputSchema: {
        save: saveArg,
        item: z.string().optional().describe('Only this item (class or display name).'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, item }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const wanted = item?.toLowerCase();
        const stock = readStock(loaded.save, ctx.catalog).filter(
          (s) =>
            wanted === undefined || s.item.toLowerCase() === wanted || s.displayName.toLowerCase() === wanted,
        );
        return ok(`${stock.length} items held.`, { stock }, loaded.ref);
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'compare_saves',
    {
      title: 'Compare saves',
      description:
        'What changed from one save to a later one: types built and removed, new production buildings with positions, changed recipes or clock speeds, new unlocks, and stock and space elevator delivery changes.',
      inputSchema: {
        from: z.string().describe('The earlier save (save name or file name).'),
        to: z.string().describe('The later save (save name or file name).'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ from, to }) => {
      try {
        const earlier = await ctx.saves.load(ctx.saves.find(from));
        const later = await ctx.saves.load(ctx.saves.find(to));
        const diff = compareSaves(earlier.save, later.save, ctx.catalog);
        return ok(
          `From "${earlier.ref.saveName}" to "${later.ref.saveName}": ${diff.built.length} types built more, ${diff.removed.length} fewer, ${diff.changed.length} buildings changed, ${diff.unlocked.length} new unlocks.`,
          { from: earlier.ref.saveName, to: later.ref.saveName, ...diff },
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
