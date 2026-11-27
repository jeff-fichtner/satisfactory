import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { BlueprintError, listBlueprints, readBlueprint, type BlueprintFile } from '../build/blueprints.js';
import { blueprintCopies, canBuild } from '../blueprints/copies.js';
import { indexBlueprints, inRepo, searchBlueprints } from '../blueprints/index.js';
import { blueprintDetails, rankBlueprints } from '../blueprints/scores.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

/** Where a blueprint is, and where it is missing: the repo's library, or every game session. */
function whereabouts(locations: string[]): { inRepo: boolean; sessions: string[]; missing: string | null } {
  const repo = locations.some(inRepo);
  const sessions = locations.filter((l) => !inRepo(l)).map((l) => l.slice(0, l.indexOf('/')));
  return {
    inRepo: repo,
    sessions,
    missing: !repo ? 'not in the repo' : sessions.length === 0 ? 'in no game session' : null,
  };
}

export function registerBlueprintTools(server: McpServer, ctx: ToolContext): void {
  const name = (c: string): string => ctx.catalog.displayName(c);
  const amounts = (list: ItemAmount[]) => list.map((i) => ({ item: name(i.item), amount: i.amount }));
  const itemOf = (asked: string): string => {
    const wanted = asked.toLowerCase();
    const item = [...ctx.catalog.items.values()].find(
      (i) => i.className.toLowerCase() === wanted || i.displayName.toLowerCase() === wanted,
    );
    if (item === undefined) throw new Error(`"${asked}" is not an item in the game data.`);
    return item.className;
  };
  /** Every copy of a blueprint by name, or the one place named. */
  const copiesOf = (key: string): BlueprintFile[] => {
    const wanted = key.toLowerCase().replace(/\.sbp$/, '');
    const all = listBlueprints(ctx.config.blueprintDir, ctx.config.repoBlueprints);
    const exact = all.filter((b) => b.key.toLowerCase() === wanted);
    const named = exact.length > 0 ? exact : all.filter((b) => b.name.toLowerCase() === wanted);
    if (named.length === 0)
      throw new BlueprintError(
        `No blueprint named "${key}" in the game's blueprint folder or the repo's library.`,
      );
    return named;
  };

  server.registerTool(
    'search_blueprints',
    {
      title: 'Search blueprints',
      description:
        "Searches the user's blueprints (the game's blueprint folder, by session, and the repo's library) by a word in the name or description, or by an item their machines make. Each match with its description, every place it is and where it is missing, whether its copies are the same, and what it makes; ranked by a score when asked: output per foundation, least capacity left unused, or least build cost per output.",
      inputSchema: {
        text: z.string().optional(),
        produces: z.string().optional().describe('An item, by class or display name.'),
        sortBy: z.enum(['outputPerFoundation', 'unusedCapacity', 'costPerOutput']).optional(),
        limit: z.number().int().min(1).max(200).optional().describe('How many; default 25.'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ text, produces, sortBy, limit }) => {
      try {
        const index = indexBlueprints(ctx.config.blueprintDir, ctx.config.repoBlueprints, ctx.catalog);
        let matches = searchBlueprints(index, {
          text,
          produces: produces === undefined ? undefined : itemOf(produces),
        });
        const scores = new Map<string, ReturnType<typeof blueprintDetails>>();
        if (sortBy !== undefined) {
          const details = matches.flatMap((m) => {
            const file = copiesOf(m.locations[0] ?? m.key)[0];
            try {
              return file === undefined || !m.complete
                ? []
                : [blueprintDetails(readBlueprint(file), ctx.catalog)];
            } catch {
              return [];
            }
          });
          for (const d of details) scores.set(d.key.toLowerCase(), d);
          const order = rankBlueprints(details, sortBy).map((d) => d.key.toLowerCase());
          matches = [...matches].sort(
            (a, b) =>
              (order.indexOf(a.key.toLowerCase()) + 1 || Infinity) -
              (order.indexOf(b.key.toLowerCase()) + 1 || Infinity),
          );
        }
        const shown = matches.slice(0, limit ?? 25).map((m) => ({
          blueprint: m.key,
          description: m.description,
          locations: m.locations,
          ...whereabouts(m.locations),
          identical: m.identical,
          complete: m.complete,
          makes: m.produces.map(name),
          ...(scores.has(m.key.toLowerCase()) ? { scores: scores.get(m.key.toLowerCase())?.scores } : {}),
        }));
        return ok(`${String(matches.length)} of ${String(index.length)} blueprints match.`, {
          count: matches.length,
          blueprints: shown,
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'blueprint_details',
    {
      title: 'Blueprint details',
      description:
        "What one of the user's blueprints holds: description, designer size, the span of its objects, buildings by type, the recipe each production building runs, what it makes and takes a minute at its machines' clock speeds, its build cost, its three scores, every place it is and where it is missing, and, when copies in several places differ, how.",
      inputSchema: {
        blueprint: z.string().describe('Its name, or place/name for one copy.'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ blueprint }) => {
      try {
        const files = copiesOf(blueprint);
        const first = files[0];
        if (first === undefined) throw new BlueprintError(`No blueprint named "${blueprint}".`);
        const d = blueprintDetails(readBlueprint(first), ctx.catalog);
        const copies = files.length > 1 ? blueprintCopies(files, ctx.catalog) : null;
        const locations = files.map((f) => f.key);
        return ok(`${d.key}: ${String(d.buildings.reduce((s, b) => s + b.count, 0))} objects.`, {
          blueprint: d.key,
          description: d.description,
          designerSize: d.designerSize,
          footprint: d.footprint,
          buildings: d.buildings.map((b) => ({ type: name(b.className), count: b.count })),
          recipes: d.recipes.map((r) => ({
            recipe: name(r.recipe),
            machine: name(r.machine),
            count: r.count,
          })),
          inputsPerMin: amounts(d.inputsPerMin),
          outputsPerMin: amounts(d.outputsPerMin),
          buildCost: amounts(d.buildCost),
          scores: {
            ...d.scores,
            outputPerFoundation: amounts(d.scores.outputPerFoundation),
          },
          locations,
          ...whereabouts(locations),
          ...(copies === null
            ? {}
            : { copies: { identical: copies.identical, differences: copies.differences } }),
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'can_build_blueprint',
    {
      title: 'Can build blueprint',
      description:
        "Whether a save can build one of the user's blueprints now: its build cost against what the player can build from (the inventory and the dimensional depot), item by item, with anything short and by how much.",
      inputSchema: {
        save: saveArg,
        blueprint: z.string().describe('Its name, or place/name for one copy.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, blueprint }) => {
      try {
        const first = copiesOf(blueprint)[0];
        if (first === undefined) throw new BlueprintError(`No blueprint named "${blueprint}".`);
        const cost = blueprintDetails(readBlueprint(first), ctx.catalog).buildCost;
        const loaded = await loadSave(ctx, save);
        const checks = canBuild(cost, loaded.save, ctx.catalog).map((c) => ({ ...c, item: name(c.item) }));
        const short = checks.filter((c) => c.short > 0);
        return ok(
          short.length === 0
            ? `${first.name} can be built from the inventory and depot.`
            : `${first.name} is short of ${short.map((c) => `${String(c.short)} ${c.item}`).join(', ')}.`,
          { blueprint: first.key, buildable: short.length === 0, items: checks },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
