import { dirname } from 'node:path';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { beltSamples } from '../build/belts.js';
import { findBlueprint, listBlueprints, readBlueprint } from '../build/blueprints.js';
import { rateDifferences } from '../build/checks.js';
import { writeCopy } from '../build/copy.js';
import { boxAt, footprint, overlaps, placeBox, solidBoxes, type Box } from '../build/geometry.js';
import { layOutLines, planProduction } from '../build/goal.js';
import {
  bestGenerator,
  fuelPerMinute,
  isSupported,
  planPlacements,
  resolvePoint,
  type Layout,
} from '../build/layout.js';
import { previewSvg, renderPng } from '../build/preview.js';
import { stampOf } from '../build/stamp.js';
import { unlocksOf } from '../build/unlocks.js';
import { isCopyFileName } from '../save/copies.js';
import { classOf, parseSaveBytes, readSave, type RawSave } from '../save/parse.js';
import type { SaveRef } from '../save/saves.js';
import type { World } from '../world/world.js';
import type { ToolContext } from './context.js';
import { fail, ok, okWithImages } from './respond.js';
import { loadSave, resolveSave, saveArg } from './save-arg.js';

/** A planned layout with the save it was planned on, as read then. */
interface Planned {
  id: string;
  layout: Layout;
  ref: SaveRef;
  bytes: ArrayBuffer;
}

/** Layouts planned in this session, by id, until the server stops. Planning again gives a new id. */
export class LayoutStore {
  private readonly layouts = new Map<string, Planned>();
  private count = 0;

  add(layout: Layout, ref: SaveRef, bytes: ArrayBuffer): string {
    this.count++;
    const id = `layout-${String(this.count)}`;
    this.layouts.set(id, { id, layout, ref, bytes });
    return id;
  }

  get(id: string): Planned | undefined {
    return this.layouts.get(id);
  }
}

const round = (n: number, places = 2): number => Math.round(n * 10 ** places) / 10 ** places;
const metres = (p: { x: number; y: number; z: number }): { x: number; y: number; z: number } => ({
  x: round(p.x / 100),
  y: round(p.y / 100),
  z: round(p.z / 100),
});

const offset = z.object({
  x: z.number().describe('Metres east (negative: west).'),
  y: z.number().describe('Metres south (negative: north).'),
  z: z.number().optional().describe('Metres up.'),
});

const point = z
  .union([offset, z.object({ near: z.string(), offset: offset.optional() })])
  .describe(
    'World position in metres ({x, y, z}), or an offset from a known point: {near: "player" | a resource node id | a building id, offset}. Heights near the player start from the ground under them.',
  );

const floorPoint = z
  .object({ onFloor: z.number().int(), x: z.number(), y: z.number() })
  .describe(
    "A spot on the request's floor: the storey (from 1) and metres east and south of its north-west edge.",
  );

const floor = z
  .object({
    corner: point.describe("Any point in the slab's north-west cell; the slab runs east and south from it."),
    size: z
      .object({ x: z.number().int(), y: z.number().int() })
      .describe('Cells of 8 m east (x) and south (y).'),
    levels: z
      .number()
      .int()
      .optional()
      .describe('Storeys; default 1. Each is tall enough for what stands on the one below.'),
    thickness: z.number().optional().describe('Foundation thickness: 1, 2 or 4 m; default 4.'),
    top: z
      .number()
      .optional()
      .describe("The first floor's top in metres; default just above the corner point's ground."),
    walls: z.boolean().optional().describe('Walls round each storey; default when walls are unlocked.'),
    roof: z.boolean().optional().describe('A flat roof of 1 m foundations over the top storey; default no.'),
    openings: z
      .array(
        z.object({
          side: z.enum(['north', 'south', 'east', 'west']),
          cell: z.number().int(),
          level: z.number().int().optional(),
        }),
      )
      .optional()
      .describe(
        'Wall segments to leave out: a side, the cell along it from north or west (from 0), and a storey (default all).',
      ),
  })
  .describe('A slab of foundations on the world grid, in storeys, walled with what the save has unlocked.');

const link = z
  .object({
    from: z.string().describe("A building's ref in this request, or the object name of one in the save."),
    to: z.string(),
    fromPort: z.string().optional().describe('Default: its first free output.'),
    toPort: z.string().optional().describe('Default: its first free input.'),
    mark: z.number().int().optional().describe('Belt mark 1 to 6; default 1.'),
  })
  .describe('A belt from one building output to another input.');

const walkway = z
  .object({
    ref: z.string().optional(),
    from: point,
    to: point,
    width: z.number().optional().describe('Metres; default 4.'),
    raised: z
      .number()
      .optional()
      .describe('Metres above its ends its floor stands, on a deck of thin foundations; default 0.'),
  })
  .describe(
    "A walkway placed where you say (down the middle between rows, or raised above them), kept clear like a row's own; belts that would cross it go over it through lifts.",
  );

const power = z
  .object({ from: z.string().describe('The object name of a pole or generator in the save.') })
  .describe("Power for the machines: poles in each row's own line, strung to this building.");

const row = z
  .object({
    ref: z.string().describe('A name for the row; its buildings are named after it.'),
    type: z.string().describe('A machine class name or display name.'),
    count: z.number().int(),
    recipe: z.string().describe('A recipe with one ingredient and one product.'),
    clockPercent: z.number().optional(),
    at: z.union([floorPoint, point]).describe('Where the westmost machine stands; the row runs east.'),
    feed: z.string().optional().describe('What feeds the row: a building ref or object name.'),
    output: z.string().optional().describe("Where the row's output goes: a building ref or object name."),
    mark: z.number().int().optional().describe('Belt mark for the row; default 1.'),
    walkway: z
      .enum(['front', 'back', 'none'])
      .optional()
      .describe(
        'Which side keeps a 4 m walkway clear: its feed (front, the default), its output (back), or none.',
      ),
  })
  .describe(
    'A row of machines facing north, fed by one belt running past them with a splitter at each input, outputs joined on one belt through mergers.',
  );

const placement = z.object({
  ref: z.string().optional().describe('A name for this building within the request.'),
  type: z.string().describe('A building class name or display name, e.g. "Smelter".'),
  node: z.string().optional().describe('For an extractor: the resource node it stands on.'),
  at: z
    .union([floorPoint, point])
    .optional()
    .describe('Where it stands; not needed for an extractor on a node.'),
  yaw: z.number().optional().describe('Degrees: 0, 90, 180 or 270. 0 faces the game default.'),
  recipe: z.string().optional().describe('A recipe class name or display name.'),
  clockPercent: z.number().optional().describe('1 to 100; default 100.'),
});

/** Boxes of buildings already in the save within reach of the layout, for the preview. */
function nearbyBoxes(save: RawSave, world: World, layout: Layout): Box[] {
  const all = [
    ...layout.buildings.flatMap((b) => b.boxes),
    ...layout.pieces.map((p) => ({ min: p.position, max: p.position })),
  ];
  if (all.length === 0) return [];
  const reach = 2000;
  const area: Box = {
    min: {
      x: Math.min(...all.map((b) => b.min.x)) - reach,
      y: Math.min(...all.map((b) => b.min.y)) - reach,
      z: Math.min(...all.map((b) => b.min.z)) - reach,
    },
    max: {
      x: Math.max(...all.map((b) => b.max.x)) + reach,
      y: Math.max(...all.map((b) => b.max.y)) + reach,
      z: Math.max(...all.map((b) => b.max.z)) + reach,
    },
  };
  const boxes: Box[] = [];
  for (const object of save.objects) {
    const transform = (
      object as {
        transform?: { translation: Box['min']; rotation: { x: number; y: number; z: number; w: number } };
      }
    ).transform;
    const buildable = transform === undefined ? undefined : world.buildable(classOf(object.typePath));
    if (transform === undefined || buildable === undefined) continue;
    for (const box of solidBoxes(buildable)) {
      const placed = boxAt(transform.translation, transform.rotation, box);
      if (overlaps(placed, area, 0)) boxes.push(placed);
    }
  }
  return boxes;
}

function describeLayout(id: string, layout: Layout): Record<string, unknown> {
  return {
    layout: id,
    buildable: layout.refusals.length === 0 && layout.shortfalls.length === 0,
    buildings: layout.buildings.map((b) => ({
      ref: b.ref,
      type: b.displayName,
      className: b.className,
      name: b.name.slice(b.name.lastIndexOf('.') + 1),
      position: metres(b.position),
      yaw: b.yaw,
      recipe: b.recipe?.displayName,
      clockPercent: round(b.clockSpeed * 100),
      heightFrom: b.heightFrom,
    })),
    belts: layout.belts.map((b) => ({
      ref: b.ref,
      from: b.from.slice(b.from.lastIndexOf('.', b.from.lastIndexOf('.') - 1) + 1),
      to: b.to.slice(b.to.lastIndexOf('.', b.to.lastIndexOf('.') - 1) + 1),
      length: round(b.shape.length / 100),
      straight: b.shape.straight,
    })),
    lifts: layout.lifts.length,
    walkways: layout.walkways.map((w) => ({
      ref: w.ref,
      from: { x: round(w.box.min.x / 100), y: round(w.box.min.y / 100) },
      to: { x: round(w.box.max.x / 100), y: round(w.box.max.y / 100) },
    })),
    poles: layout.poles.length,
    wires: layout.wires.length,
    power:
      layout.power === null
        ? null
        : {
            ...layout.power,
            suppliedMW: round(layout.power.suppliedMW),
            drawnMW: round(layout.power.drawnMW),
            addedMW: round(layout.power.addedMW),
            shortMW: round(layout.power.shortMW),
          },
    addedGenerators: layout.addedGenerators,
    powerNote: layout.powerNote,
    floors: layout.floors.map((f) => ({ level: f.level, top: round(f.top / 100) })),
    floorHeightFrom: layout.floorHeightFrom,
    groundNote: layout.groundNote,
    counts: layout.counts,
    powerMW: round(layout.powerMW),
    cost: layout.cost,
    taken: layout.taken,
    shortfalls: layout.shortfalls.map((s) => ({ ...s, inStorage: s.inStorage.slice(0, 5) })),
    refusals: layout.refusals,
  };
}

/** The answer for a planned layout: its summary, its data with any extra, and top and side views. */
export function layoutAnswer(
  ctx: ToolContext,
  id: string,
  layout: Layout,
  raw: RawSave,
  world: World,
  ref: SaveRef,
  extra: Record<string, unknown>,
): ReturnType<typeof okWithImages> {
  const views = previewSvg({
    buildings: layout.buildings.map((b) => ({
      ref: b.ref,
      boxes: b.boxes,
      position: b.position,
      yaw: b.yaw,
      ports: b.buildable.components
        .filter((c) => c.kind === 'port' && c.position !== null)
        .map((c) => ({ position: c.position ?? { x: 0, y: 0, z: 0 }, direction: c.direction })),
    })),
    existing: nearbyBoxes(raw, world, layout),
    belts: layout.belts.map((b) => ({
      points: beltSamples(b.shape, 8),
      curved: !b.shape.straight && b.shape.points.length === 2,
    })),
    walkways: layout.walkways.map((w) => w.box),
    structures: layout.pieces.flatMap((p) =>
      (world.buildable(p.className)?.clearance ?? []).map((b) => placeBox(p.position, p.yaw, b)),
    ),
  });
  const blocked = [
    ...layout.refusals,
    ...layout.shortfalls.map((s) => `short ${String(s.short)} ${ctx.catalog.displayName(s.item)}`),
  ];
  const summary =
    blocked.length === 0
      ? `Layout ${id}: ${String(layout.buildings.length)} buildings and ${String(layout.pieces.length)} floor pieces, ${String(round(layout.powerMW))} MW, ready to build.`
      : `Layout ${id} cannot be built: ${blocked.join('; ')}.`;
  return okWithImages(summary, { ...extra, ...describeLayout(id, layout) }, ref, [
    renderPng(views.top),
    renderPng(views.side),
  ]);
}

export function registerBuildTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'buildable_types',
    {
      title: 'Buildable types',
      description:
        'Every building type the builder can place, each marked unlocked or locked in the save, with its footprint in metres and its build cost.',
      inputSchema: { save: saveArg },
      annotations: { readOnlyHint: true },
    },
    async ({ save }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const unlocks = unlocksOf(loaded.save, ctx.catalog);
        const types = [...ctx.catalog.buildings.values()]
          .filter((b) => isSupported(b, world))
          .map((b) => {
            const buildable = world.buildable(b.className);
            const box = buildable === undefined ? undefined : footprint(buildable);
            return {
              className: b.className,
              type: b.displayName,
              unlocked: unlocks.building(b.className),
              footprint:
                box === undefined
                  ? null
                  : {
                      width: round((box.max.x - box.min.x) / 100),
                      depth: round((box.max.y - box.min.y) / 100),
                      height: round((box.max.z - box.min.z) / 100),
                    },
              buildCost: b.buildCost,
            };
          })
          .sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || a.type.localeCompare(b.type));
        const unlocked = types.filter((t) => t.unlocked).length;
        return ok(
          `${String(types.length)} types the builder can place; ${String(unlocked)} unlocked in this save.`,
          { types },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'plan_placements',
    {
      title: 'Plan placements',
      description:
        "Plans buildings at chosen spots without writing anything: each building's place, recipe and clock speed, checked against what the save has unlocked, what is already built and what the player holds. Returns a layout id, every building, power drawn, build cost, shortfalls and refusals, and a top view and a side view. Build it with `build`; to change it, plan again.",
      inputSchema: {
        save: saveArg,
        placements: z.array(placement).max(200),
        floor: floor.optional(),
        links: z.array(link).max(400).optional(),
        rows: z.array(row).max(20).optional(),
        power: power.optional(),
        walkways: z.array(walkway).max(20).optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, placements, floor: floorRequest, links, rows, power: powerRequest, walkways }) => {
      try {
        if (placements.length === 0 && floorRequest === undefined && (rows ?? []).length === 0) {
          throw new Error('Give at least one placement, row or floor.');
        }
        const { ref, bytes, save: raw } = await ctx.saves.snapshot(resolveSave(ctx, save));
        const world = ctx.world.forBuild(ref.buildVersion);
        const layout = planPlacements({ save: raw, catalog: ctx.catalog, world }, placements, floorRequest, {
          links,
          rows,
          power: powerRequest,
          walkways,
        });
        const id = ctx.layouts.add(layout, ref, bytes);
        return layoutAnswer(ctx, id, layout, raw, world, ref, {});
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'plan_goal',
    {
      title: 'Plan goal',
      description:
        "Works out the machines for an item at a rate with the game's own recipes (one recipe per item: its standard recipe unless named, only unlocked ones; equal clock speeds in each line), and lays them out as a tree of rows: each row's first ingredient made by rows to its west, a second ingredient by rows just north of those rising to its overhead feed, each branch with its own rows, into a storage container, on one floor by default. Nothing is written; returns the production math, the raw inputs and where each feeds in, and a layout id with pictures, as plan_placements does.",
      inputSchema: {
        save: saveArg,
        item: z.string().describe('The item to make: class or display name.'),
        ratePerMin: z.number().describe('Items a minute.'),
        location: point.describe(
          "Where the line starts: its floor's north-west corner, or its first machine without a floor.",
        ),
        floor: z.boolean().optional().describe('Stand the line on one floor; default yes.'),
        recipes: z.record(z.string(), z.string()).optional().describe('Item → recipe to use for it.'),
        mark: z.number().int().optional().describe('Belt mark for the line; default the fastest unlocked.'),
        power: power.optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, item, ratePerMin, location, floor: onFloor, recipes, mark, power: powerRequest }) => {
      try {
        const { ref, bytes, save: raw } = await ctx.saves.snapshot(resolveSave(ctx, save));
        const world = ctx.world.forBuild(ref.buildVersion);
        const unlocks = unlocksOf(raw, ctx.catalog);
        const plan = planProduction(ctx.catalog, unlocks, {
          item,
          ratePerMin,
          recipes,
          resources: new Set(world.nodes.map((n) => n.resource)),
        });
        const math = {
          stages: plan.stages.map((s) => ({
            item: ctx.catalog.displayName(s.item),
            recipe: s.recipe.displayName,
            machine: ctx.catalog.displayName(s.machine),
            machines: s.machines,
            clockPercent: round(s.clockSpeed * 100, 4),
            perMinute: round(s.perMinute, 4),
            inputs: s.inputs.map((i) => ({
              item: ctx.catalog.displayName(i.item),
              perMinute: round(i.amount, 4),
            })),
          })),
          raw: plan.raw.map((r) => ({
            item: ctx.catalog.displayName(r.item),
            perMinute: round(r.amount, 4),
          })),
        };
        if (plan.refusals.length > 0) throw new Error(`The plan cannot be made: ${plan.refusals.join('; ')}`);
        // The fastest belt unlocked (with its lift), and as many parallel lines as one belt needs:
        // each line makes an equal share, the lines side by side north to south on one floor.
        const beltMark =
          mark ??
          [6, 5, 4, 3, 2].find((n) =>
            [`Build_ConveyorBeltMk${String(n)}_C`, `Build_ConveyorLiftMk${String(n)}_C`].every(
              (c) => unlocks.building(c) && world.buildable(c) !== undefined,
            ),
          ) ??
          1;
        const carries =
          ctx.catalog.buildings.get(`Build_ConveyorBeltMk${String(beltMark)}_C`)?.beltItemsPerMinute ??
          Infinity;
        const busiest = Math.max(
          ...plan.stages.flatMap((st) => [st.perMinute, ...st.inputs.map((i) => i.amount)]),
        );
        const lines = Math.max(1, Math.ceil(busiest / carries - 1e-9));
        const share =
          lines === 1
            ? plan
            : planProduction(ctx.catalog, unlocks, {
                item,
                ratePerMin: ratePerMin / lines,
                recipes,
                resources: new Set(world.nodes.map((n) => n.resource)),
              });
        const line = layOutLines(share, ctx.catalog, world, location, {
          floor: onFloor ?? true,
          mark: beltMark,
          lines,
        });
        if (line.refusals.length > 0) {
          return ok(
            `Machines worked out, but ${line.refusals.join('; ')}`,
            { math, refusals: line.refusals },
            ref,
          );
        }
        const layout = planPlacements(
          { save: raw, catalog: ctx.catalog, world, unlocks },
          line.placements,
          line.floor,
          {
            rows: line.rows,
            links: line.links,
            power: powerRequest,
          },
        );
        const id = ctx.layouts.add(layout, ref, bytes);
        return layoutAnswer(ctx, id, layout, raw, world, ref, {
          math,
          beltMark,
          lines,
          ...(lines > 1
            ? {
                linesNote: `a Mk.${String(beltMark)} belt carries ${String(carries)} a minute and the busiest belt would carry ${String(round(busiest, 2))}, so the goal is ${String(lines)} lines side by side, each making ${String(round(ratePerMin / lines, 4))} a minute`,
              }
            : {}),
          feeds: line.rawFeeds.map((f) => ({
            item: ctx.catalog.displayName(f.item),
            row: f.row,
            splitter: f.splitter,
            at: f.at,
          })),
          feedsNote:
            'metres east and south of the location (and up); each raw input feeds its splitter there',
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'plan_power_plant',
    {
      title: 'Plan power plant',
      description:
        'Plans a power plant for a stated load: a bank of the best generator the save has unlocked that the builder can feed by belt (coal generators need water by pipe, which it does not lay), sized ahead of time, the generators side by side with one supply belt running past them and a splitter at each, strung together and, when given, to a grid in the save. Nothing is written; returns the layout with pictures, as plan_placements does, and the fuel the bank burns.',
      inputSchema: {
        save: saveArg,
        loadMW: z.number().describe('The load the plant must carry, in MW.'),
        location: point.describe('Where the westmost generator stands; the bank runs east.'),
        feed: z.string().optional().describe('What supplies the fuel: a building ref or object name.'),
        power: z
          .object({ from: z.string() })
          .optional()
          .describe('A pole or generator in the save to string the plant to.'),
        mark: z.number().int().optional().describe('Belt mark for the supply belt; default 1.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, loadMW, location, feed, power: grid, mark }) => {
      try {
        if (!(loadMW > 0)) throw new Error(`The load is ${String(loadMW)} MW; give one above 0.`);
        const { ref, bytes, save: raw } = await ctx.saves.snapshot(resolveSave(ctx, save));
        const world = ctx.world.forBuild(ref.buildVersion);
        const unlocks = unlocksOf(raw, ctx.catalog);
        const type = bestGenerator(ctx.catalog, world, unlocks);
        const generator = type === undefined ? undefined : ctx.catalog.buildings.get(type);
        if (type === undefined || generator === undefined) {
          throw new Error('No generator the builder can feed by belt is unlocked in this save.');
        }
        const count = Math.ceil(loadMW / generator.powerProduction - 1e-9);
        const bank = { ref: 'power plant', type, count, at: location, feed, mark };
        const layout = planPlacements({ save: raw, catalog: ctx.catalog, world, unlocks }, [], undefined, {
          banks: [bank],
          power: { from: grid?.from ?? 'power plant 1', addGenerators: false },
        });
        const id = ctx.layouts.add(layout, ref, bytes);
        const speed =
          ctx.catalog.buildings.get(`Build_ConveyorBeltMk${String(mark ?? 1)}_C`)?.beltItemsPerMinute ?? 0;
        return layoutAnswer(ctx, id, layout, raw, world, ref, {
          plant: {
            type: generator.displayName,
            count,
            MW: count * generator.powerProduction,
            fuelPerMinute: fuelPerMinute(ctx.catalog, type, count).map((f) => ({
              item: ctx.catalog.displayName(f.item),
              perMinute: round(f.perMinute, 4),
              fitsOneBelt: f.perMinute <= speed,
            })),
          },
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'list_blueprints',
    {
      title: 'List blueprints',
      description:
        "The user's blueprints: the game's blueprint folder, one place per session, and the repo's library (library, wip, imported). Each by key (place/name); stamp one with plan_stamp by its name or key.",
      inputSchema: {
        match: z.string().optional().describe('Only keys containing this text (any case).'),
      },
      annotations: { readOnlyHint: true },
    },
    ({ match }) => {
      try {
        const wanted = match?.toLowerCase();
        const keys = listBlueprints(ctx.config.blueprintDir, ctx.config.repoBlueprints)
          .map((b) => b.key)
          .filter((k) => wanted === undefined || k.toLowerCase().includes(wanted))
          .sort((a, b) => a.localeCompare(b));
        return ok(`${String(keys.length)} blueprints${match === undefined ? '' : ` matching "${match}"`}.`, {
          count: keys.length,
          blueprints: keys.slice(0, 500),
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'plan_stamp',
    {
      title: 'Plan stamp',
      description:
        "Plans one of the user's blueprints placed into a copy, without writing anything. The blueprint's centre goes to the point given, moved onto the world grid so its foundations sit on the grid's cells, turned by quarter turns. Its machines keep their recipes and clock speeds, its belts, lifts and wires their shapes and joins, its foundations and walls their places; nothing is added round it (no slabs, walkways or power to a grid). A type the builder cannot make refuses the plan by name; leave it out to stamp the rest. Checked against what the save has unlocked, what is already built and what the player holds. Returns a layout id for build, with pictures.",
      inputSchema: {
        save: saveArg,
        blueprint: z
          .string()
          .describe("The blueprint's name, or place/name when the name is in several places."),
        at: point,
        yaw: z
          .union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)])
          .optional()
          .describe('Quarter turns, degrees clockwise seen from above; default 0.'),
        leaveOut: z
          .array(z.string())
          .max(50)
          .optional()
          .describe(
            'Types to leave out (class or display names), such as signs or beams the builder cannot make.',
          ),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, blueprint, at, yaw, leaveOut }) => {
      try {
        const file = findBlueprint(ctx.config.blueprintDir, ctx.config.repoBlueprints, blueprint);
        const bp = readBlueprint(file);
        const { ref, bytes, save: raw } = await ctx.saves.snapshot(resolveSave(ctx, save));
        const world = ctx.world.forBuild(ref.buildVersion);
        const origin = resolvePoint(at, raw, world);
        if (typeof origin === 'string') throw new Error(origin);
        const plan = stampOf(bp, ctx.catalog, { at: origin.position, yaw: yaw ?? 0, leaveOut });
        const layout = planPlacements(
          { save: raw, catalog: ctx.catalog, world },
          plan.placements,
          undefined,
          {
            structures: plan.structures,
            given: plan.given,
            slabs: false,
          },
        );
        layout.refusals.unshift(...plan.refusals);
        const id = ctx.layouts.add(layout, ref, bytes);
        return layoutAnswer(ctx, id, layout, raw, world, ref, {
          blueprint: file.key,
          description: bp.config.description,
          origin: metres(plan.origin),
          heightFrom: origin.heightFrom,
          leftOut: plan.leftOut.map((l) => ({ type: ctx.catalog.displayName(l.className), count: l.count })),
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'build',
    {
      title: 'Build',
      description:
        "Writes a planned layout into a new copy of the save it was planned on, beside the user's saves in the same session, read back and checked before it appears in the load menu. The user's own saves are never changed. Returns the copy's name, the save it was built on, every object added and the cost taken.",
      inputSchema: { layout: z.string().describe('A layout id from plan_placements.') },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
    },
    ({ layout: id }) => {
      try {
        const planned = ctx.layouts.get(id);
        if (planned === undefined) throw new Error(`No layout "${id}" in this session; plan it again.`);
        const { layout, ref, bytes } = planned;
        const blocked = [
          ...layout.refusals,
          ...layout.shortfalls.map((s) => `short ${String(s.short)} ${ctx.catalog.displayName(s.item)}`),
        ];
        if (blocked.length > 0) throw new Error(`Layout ${id} cannot be built: ${blocked.join('; ')}.`);

        const folder = dirname(ref.path);
        const { saves } = ctx.saves.list();
        const copy = writeCopy({
          baseBytes: bytes,
          folder,
          session: ref.session,
          baseSaveName: ref.saveName,
          baseSaveTime: ref.saveTime,
          saveNamesInFolder: saves.filter((s) => dirname(s.path) === folder).map((s) => s.saveName),
          apply: (copySave) => layout.apply(copySave),
        });
        const world = ctx.world.forBuild(ref.buildVersion);
        const differences = rateDifferences(
          parseSaveBytes(ref.path, bytes.slice(0)),
          readSave(copy.path),
          layout,
          ctx.catalog,
          world.nodeLookup,
        );
        const ratesMatch = differences.produced.length === 0 && differences.consumed.length === 0;
        const newer = ctx.saves
          .list(ref.session)
          .saves.find((s) => !isCopyFileName(s.fileName) && s.saveTime.getTime() > ref.saveTime.getTime());
        const objects = copy.objects.map((o) => ({
          type: ctx.catalog.displayName(o.className),
          name: o.name.slice(o.name.lastIndexOf('.') + 1),
          position: metres(o.position),
        }));
        const lookAt = layout.buildings
          .map((b) => `${b.ref} at (${String(metres(b.position).x)}, ${String(metres(b.position).y)}) m`)
          .join(', ');
        const summary = [
          `Built "${copy.saveName}" (${copy.fileName}) on "${ref.saveName}" from ${ref.saveTime.toISOString()}: ${String(objects.length)} buildings and ${String(layout.pieces.length)} floor pieces.`,
          `Load "${copy.saveName}" from the ${ref.session} load menu and look for ${lookAt}.`,
          ratesMatch
            ? ''
            : `The copy's production differs from the plan: ${[
                ...differences.produced,
                ...differences.consumed,
              ]
                .map(
                  (d) =>
                    `${ctx.catalog.displayName(d.item)} ${String(round(d.foundPerMin))}/min, planned ${String(round(d.plannedPerMin))}`,
                )
                .join('; ')}.`,
          layout.power !== null && layout.power.shortMW > 0
            ? `The grid falls ${String(round(layout.power.shortMW))} MW short of what it will draw.`
            : '',
          newer === undefined
            ? ''
            : `A newer save exists ("${newer.saveName}", ${newer.saveTime.toISOString()}); loading the copy loses what was done since "${ref.saveName}".`,
        ]
          .filter((line) => line !== '')
          .join('\n');
        return ok(
          summary,
          {
            copy: { fileName: copy.fileName, saveName: copy.saveName, folder: copy.folder },
            base: { saveName: ref.saveName, saveTime: ref.saveTime.toISOString() },
            newerSave:
              newer === undefined
                ? null
                : { saveName: newer.saveName, saveTime: newer.saveTime.toISOString() },
            objects,
            pieces: copy.lightweight,
            costTaken: layout.taken,
            checks: {
              readBack: 'every added object read back as written',
              rates: ratesMatch ? 'match the plan' : differences,
              power: layout.power,
            },
          },
          ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
