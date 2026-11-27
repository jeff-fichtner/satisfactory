import type { Catalog, Recipe } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { World } from '../world/world.js';
import type { LinkRequest } from './connect.js';
import { footprint } from './geometry.js';
import type { FloorPoint, FloorRequest, PlacementRequest, Point } from './layout.js';
import { rowShape, type RowRequest } from './rows.js';
import type { Unlocks } from './unlocks.js';

/**
 * Production math from the game's own recipes: a target item and rate, expanded through one
 * recipe per item (its standard recipe unless told otherwise, and only unlocked ones) down to
 * raw resources. Each item is made by a line of identical machines at equal clock speed:
 * n = ceil(rate / rate per machine), each running at rate / n.
 */

export interface GoalRequest {
  item: string;
  ratePerMin: number;
  /** Item → recipe to use for it, by class or display name. */
  recipes?: Record<string, string> | undefined;
  /** Items always mined, never made: what resource nodes yield (the game also turns one ore into another). */
  resources?: ReadonlySet<string> | undefined;
}

export interface Stage {
  item: string;
  recipe: { className: string; displayName: string };
  machine: string;
  machines: number;
  /** 1 is 100%. */
  clockSpeed: number;
  /** What the stage makes of its item, per minute. */
  perMinute: number;
  /** What the whole stage consumes, per minute. */
  inputs: ItemAmount[];
  /** Other products the recipe makes, per minute, which the plan does not use. */
  byproducts: ItemAmount[];
}

export interface ProductionPlan {
  /** From the target down to the stages nearest the raw resources. */
  stages: Stage[];
  raw: ItemAmount[];
  refusals: string[];
}

function find<T extends { className: string; displayName: string }>(
  list: Iterable<T>,
  name: string,
): T | undefined {
  const wanted = name.toLowerCase();
  return [...list].find(
    (x) => x.className.toLowerCase() === wanted || x.displayName.toLowerCase() === wanted,
  );
}

export function planProduction(catalog: Catalog, unlocks: Unlocks, goal: GoalRequest): ProductionPlan {
  const refusals: string[] = [];
  const target = find(catalog.items.values(), goal.item);
  if (target === undefined)
    return { stages: [], raw: [], refusals: [`"${goal.item}" is not an item in the game data.`] };
  if (!(goal.ratePerMin > 0))
    return {
      stages: [],
      raw: [],
      refusals: [`the rate is ${String(goal.ratePerMin)} a minute; give one above 0.`],
    };

  const overrides = new Map<string, Recipe>();
  for (const [itemName, recipeName] of Object.entries(goal.recipes ?? {})) {
    const item = find(catalog.items.values(), itemName);
    const recipe = find(catalog.recipes.values(), recipeName);
    if (item === undefined) refusals.push(`"${itemName}" is not an item in the game data.`);
    else if (recipe === undefined) refusals.push(`"${recipeName}" is not a recipe in the game data.`);
    else if (!recipe.products.some((p) => p.item === item.className))
      refusals.push(`${recipe.displayName} does not make ${item.displayName}.`);
    else if (!unlocks.recipe(recipe.className))
      refusals.push(`${recipe.displayName} is not unlocked in this save.`);
    else overrides.set(item.className, recipe);
  }

  /** The recipe for an item, or undefined when it is raw (no unlocked recipe makes it in a machine). */
  const recipeFor = (item: string): Recipe | undefined => {
    if (goal.resources?.has(item) === true) return undefined;
    const chosen = overrides.get(item);
    if (chosen !== undefined) return chosen;
    const candidates = catalog
      .recipesProducing(item)
      .filter((r) => r.machines.length > 0 && unlocks.recipe(r.className))
      .sort(
        (a, b) => Number(a.isAlternate) - Number(b.isAlternate) || a.className.localeCompare(b.className),
      );
    return candidates[0];
  };

  // Order items so every item comes after all the items that consume it.
  const order: string[] = [];
  const visiting = new Set<string>();
  const done = new Set<string>();
  const visit = (item: string): void => {
    if (done.has(item)) return;
    if (visiting.has(item)) {
      refusals.push(
        `${catalog.displayName(item)} is made from itself through its recipes; name another recipe.`,
      );
      return;
    }
    visiting.add(item);
    const recipe = recipeFor(item);
    for (const i of recipe?.ingredients ?? []) visit(i.item);
    visiting.delete(item);
    done.add(item);
    order.push(item);
  };
  visit(target.className);
  order.reverse();

  const demand = new Map<string, number>([[target.className, goal.ratePerMin]]);
  const stages: Stage[] = [];
  const raw: ItemAmount[] = [];
  for (const item of order) {
    const wanted = demand.get(item) ?? 0;
    if (wanted <= 0) continue;
    const recipe = recipeFor(item);
    if (recipe === undefined) {
      raw.push({ item, amount: wanted });
      continue;
    }
    const machine = recipe.machines[0];
    if (machine === undefined) continue;
    const rates = perMinute(recipe);
    const each = rates.products.find((p) => p.item === item)?.amount ?? 0;
    const machines = Math.ceil(wanted / each - 1e-9);
    const clockSpeed = wanted / (machines * each);
    const scale = machines * clockSpeed;
    const inputs = rates.ingredients.map((i) => ({ item: i.item, amount: i.amount * scale }));
    for (const i of inputs) demand.set(i.item, (demand.get(i.item) ?? 0) + i.amount);
    stages.push({
      item,
      recipe: { className: recipe.className, displayName: recipe.displayName },
      machine,
      machines,
      clockSpeed,
      perMinute: wanted,
      inputs,
      byproducts: rates.products
        .filter((p) => p.item !== item)
        .map((p) => ({ item: p.item, amount: p.amount * scale })),
    });
  }
  return { stages, raw, refusals };
}

/** Where a raw resource feeds a line: the row and splitter that take it, and the splitter's input (metres from the location). */
export interface RawFeed {
  row: string;
  /** The building that takes it (a splitter, or a direct row's machine), and the port. */
  splitter: string;
  port: string;
  item: string;
  at: { x: number; y: number; z: number };
}

/** The rows, container and belts of a plan laid out as a tree of rows, and the floor under it. */
export interface GoalLayout {
  rows: RowRequest[];
  placements: PlacementRequest[];
  links: LinkRequest[];
  floor: FloorRequest | undefined;
  /** Where raw resources feed in, one for each ingredient a row takes straight from a resource. */
  rawFeeds: RawFeed[];
  /** The first raw feed's point, for lines of one resource. */
  feedAt: { x: number; y: number } | null;
  /** The target's rate laid out: the plan's, or less where direct rows cap it. */
  ratePerMin: number;
  /** The space the layout takes, walkways included: metres east and south of the location. */
  extent: { west: number; east: number; north: number; south: number };
  refusals: string[];
}

/** Metres between the rows feeding a row and the row itself, for the belts between them. */
const rowGap = 14;
/** Metres between a second ingredient's rows and the first's. */
const blockGap = 2;
/** How far in from the floor's north-west edge the line stands, past its walkways. */
const margin = { x: 6, y: 3 };
/** A walkway runs 0.5 m past a row's splitters and is 4 m wide; a splitter reaches 2 m. */
const laneReach = 2 + 0.5 + 4;

/** A stage of the tree: one row making one item for the row it feeds. */
interface TreeNode {
  item: string;
  recipe: string;
  machine: string;
  machines: number;
  clockSpeed: number;
  /** Machines at full speed the stage needs. */
  need: number;
  children: (TreeNode | { raw: string })[];
}

/** The plan as a tree from the target down, each branch with its own rows at its own rate. */
function treeOf(plan: ProductionPlan, catalog: Catalog, scale = 1): TreeNode | undefined {
  const stageOf = new Map(plan.stages.map((s) => [s.item, s]));
  const build = (item: string, rate: number): TreeNode | { raw: string } => {
    const stage = stageOf.get(item);
    const recipe = stage === undefined ? undefined : catalog.recipes.get(stage.recipe.className);
    if (stage === undefined || recipe === undefined) return { raw: item };
    const rates = perMinute(recipe);
    const each = rates.products.find((p) => p.item === item)?.amount ?? 0;
    const machines = Math.ceil(rate / each - 1e-9);
    const clockSpeed = rate / (machines * each);
    return {
      item,
      recipe: recipe.className,
      machine: stage.machine,
      machines,
      clockSpeed,
      need: rate / each,
      children: rates.ingredients.map((g) => build(g.item, g.amount * machines * clockSpeed)),
    };
  };
  const target = plan.stages[0];
  if (target === undefined) return undefined;
  const root = build(target.item, target.perMinute * scale);
  return 'raw' in root ? undefined : root;
}

/** A laid-out part of the tree, in metres in its own frame. */
interface Block {
  rows: { row: RowRequest; x: number; y: number }[];
  raw: RawFeed[];
  west: number;
  east: number;
  north: number;
  south: number;
  output: string;
  /** The y of its last row, which the row it feeds stands level with. */
  rowY: number;
  /** The y of its last row's output line. */
  outY: number;
}

function shift(block: Block, dx: number, dy: number): Block {
  return {
    rows: block.rows.map((r) => ({ ...r, x: r.x + dx, y: r.y + dy })),
    raw: block.raw.map((f) => ({ ...f, at: { ...f.at, x: f.at.x + dx, y: f.at.y + dy } })),
    west: block.west + dx,
    east: block.east + dx,
    north: block.north + dy,
    south: block.south + dy,
    output: block.output,
    rowY: block.rowY + dy,
    outY: block.outY + dy,
  };
}

/**
 * Lays out a plan as a tree of rows, the target's row last: the rows making a row's first
 * ingredient stand to its west, level with it, their output belt turning square into its first feed; the rows
 * making a second ingredient stand north of those, ending level with them, their belt rising
 * through a lift to the row's second feed. Each branch has its own rows, so every row feeds one
 * row. The target's output goes into a storage container east of its row; ingredients taken
 * straight from a resource are left open as raw feeds. On a floor, it all stands on one slab.
 */
export function layOutGoal(
  plan: ProductionPlan,
  catalog: Catalog,
  world: World,
  location: Point,
  options: {
    floor: boolean;
    mark: number;
    /** Put before every name the layout gives, to keep two layouts in one plan apart. */ prefix?: string;
    /** One machine per stage, fed straight with no splitters or mergers, for before they are unlocked; the rate is capped to what one machine a stage makes. */
    direct?: boolean;
  },
): GoalLayout {
  const empty = (refusals: string[]): GoalLayout => ({
    rows: [],
    placements: [],
    links: [],
    floor: undefined,
    rawFeeds: [],
    feedAt: null,
    ratePerMin: 0,
    extent: { west: 0, east: 0, north: 0, south: 0 },
    refusals,
  });
  let root = treeOf(plan, catalog);
  let scale = 1;
  if (root !== undefined && options.direct === true) {
    const most = (n: TreeNode): number =>
      Math.max(n.need, ...n.children.map((c) => ('raw' in c ? 0 : most(c))));
    if (most(root) > 1) {
      scale = 1 / most(root);
      root = treeOf(plan, catalog, scale);
    }
  }
  if (root === undefined) return empty(['the plan has no stages to lay out.']);

  const refusals: string[] = [];
  const used = new Map<string, number>();
  const refFor = (item: string): string => {
    const base = `${options.prefix ?? ''}${catalog.displayName(item)} line`;
    const n = (used.get(base) ?? 0) + 1;
    used.set(base, n);
    return n === 1 ? base : `${base} ${String(n)}`;
  };

  const layout = (node: TreeNode): Block | undefined => {
    const shape = rowShape(node.machine, node.recipe, catalog, world);
    if (typeof shape === 'string') {
      refusals.push(`${catalog.displayName(node.item)}: ${shape}`);
      return undefined;
    }
    const ref = refFor(node.item);
    const children = node.children.map((c) => ('raw' in c ? undefined : layout(c)));
    let first = children[0];
    let second = children[1];
    const span = (node.machines - 1) * shape.spacing;
    const north = Math.min(
      shape.splitterY - laneReach,
      shape.secondY === null ? Infinity : shape.secondY - 2,
    );
    const south = shape.mergerY + 2;
    if (second !== undefined) {
      // Both ingredients' rows end level, the second's just north of the first's.
      const east = Math.max(first?.east ?? -Infinity, second.east);
      if (first !== undefined) first = shift(first, east - first.east, 0);
      const ceiling = first?.north ?? north;
      second = shift(second, east - second.east, ceiling - blockGap - second.south);
    }
    const childEast = Math.max(first?.east ?? -Infinity, second?.east ?? -Infinity);
    const x = (Number.isFinite(childEast) ? childEast + rowGap : 0) - shape.box.minX;
    // A direct row has no feed line: its input stands 4 m past the output of the machine feeding it.
    const y =
      first === undefined
        ? 0
        : options.direct === true
          ? first.outY - (shape.inputs[0]?.y ?? 0) + 4
          : first.rowY;
    if (second !== undefined && shape.secondY !== null) {
      // Room for the belt from the lift to turn square into the second feed: 4 m across.
      const across = y + shape.secondY - second.outY;
      if (across > 0 && across < 4) second = shift(second, 0, across - 4);
    }

    const row: RowRequest = {
      ref,
      type: shape.machine.className,
      count: node.machines,
      recipe: node.recipe,
      at: { x: 0, y: 0 },
      mark: options.mark,
    };
    if (Math.abs(node.clockSpeed - 1) > 1e-9)
      row.clockPercent = Math.round(node.clockSpeed * 100 * 10000) / 10000;
    if (options.direct === true) {
      row.direct = true;
      row.walkway = 'none';
    }
    const feeds = [first?.output, second?.output];
    if (feeds.some((f) => f !== undefined)) row.feeds = feeds;
    const raw: RawFeed[] = [];
    node.children.forEach((c, i) => {
      if (!('raw' in c)) return;
      const input = shape.inputs[i];
      if (input === undefined) return;
      const secondFeed = i === 1 && shape.secondY !== null;
      raw.push(
        options.direct === true
          ? {
              row: ref,
              splitter: `${ref} 1`,
              port: input.name,
              item: c.raw,
              at: { x: x + input.x, y: y + input.y, z: input.z },
            }
          : {
              row: ref,
              splitter: secondFeed ? `${ref} 1 splitter 2` : `${ref} 1 splitter`,
              port: 'Input1',
              item: c.raw,
              at: {
                x: x + input.x - 1,
                y: y + (secondFeed ? (shape.secondY ?? 0) : shape.splitterY),
                z: secondFeed ? input.z + shape.secondRise : shape.portHeight,
              },
            },
      );
    });
    const blocks = [first, second].filter((b): b is Block => b !== undefined);
    return {
      rows: [...blocks.flatMap((b) => b.rows), { row, x, y }],
      raw: [...blocks.flatMap((b) => b.raw), ...raw],
      west: Math.min(x + shape.box.minX, ...blocks.map((b) => b.west)),
      east: Math.max(x + span + shape.box.maxX, ...blocks.map((b) => b.east)),
      north: Math.min(y + north, ...blocks.map((b) => b.north)),
      south: Math.max(y + south, ...blocks.map((b) => b.south)),
      output: options.direct === true ? `${ref} 1` : `${ref} ${String(node.machines)} merger`,
      rowY: y,
      outY: y + (options.direct === true ? shape.output.y : shape.mergerY),
    };
  };

  const tree = layout(root);
  if (tree === undefined || refusals.length > 0) return empty(refusals);

  // The product goes into a storage container east of the target row's last merger, its input
  // facing west, clear of the row by a metre.
  const containerBox = world.buildable('Build_StorageContainerMk1_C');
  const containerHalf = containerBox === undefined ? 5.5 : -(footprint(containerBox)?.min.y ?? -550) / 100;
  const containerX = tree.east + 1 + containerHalf;
  const east = containerX + containerHalf;
  const ox = margin.x - tree.west;
  const oy = margin.y - tree.north;
  const at = (x: number, y: number): Point | FloorPoint => {
    if (options.floor) return { onFloor: 1, x: x + ox, y: y + oy };
    if ('near' in location) {
      const o = location.offset ?? { x: 0, y: 0 };
      return { near: location.near, offset: { x: o.x + x + ox, y: o.y + y + oy, z: o.z ?? 0 } };
    }
    return { x: location.x + x + ox, y: location.y + y + oy, z: location.z ?? 0 };
  };
  const rows = tree.rows.map(({ row, x, y }) => ({ ...row, at: at(x, y) }));
  const placements: PlacementRequest[] = [
    {
      ref: `${options.prefix ?? ''}output box`,
      type: 'Build_StorageContainerMk1_C',
      at: at(containerX, tree.outY + (options.direct === true ? 4 : 0)),
      yaw: 270,
    },
  ];
  const links: LinkRequest[] = [
    {
      from: tree.output,
      to: `${options.prefix ?? ''}output box`,
      fromPort: options.direct === true ? undefined : 'Output1',
      mark: options.mark,
    },
  ];
  const rawFeeds = tree.raw.map((f) => ({ ...f, at: { x: f.at.x + ox, y: f.at.y + oy, z: f.at.z } }));
  const floor: FloorRequest | undefined = options.floor
    ? {
        corner: location,
        size: { x: Math.ceil((east + ox + margin.x) / 8), y: Math.ceil((tree.south + oy + margin.y) / 8) },
      }
    : undefined;
  const firstFeed = rawFeeds[0];
  return {
    rows,
    placements,
    links,
    floor,
    rawFeeds,
    feedAt: firstFeed === undefined ? null : { x: firstFeed.at.x, y: firstFeed.at.y },
    ratePerMin: (plan.stages[0]?.perMinute ?? 0) * scale,
    extent: { west: margin.x, east: east + ox, north: margin.y, south: tree.south + oy },
    refusals: [],
  };
}

/**
 * A goal laid out as several identical lines side by side, north to south, each making an equal
 * share (when one belt cannot carry the whole goal's busiest flow). Each line's rows are named
 * `line 1: …`, `line 2: …`. On a floor the lines share one floor, each moved south in the floor's
 * own measure; off a floor each starts further south.
 */
export function layOutLines(
  share: ProductionPlan,
  catalog: Catalog,
  world: World,
  location: Point,
  options: { floor: boolean; mark: number; lines: number },
): {
  rows: RowRequest[];
  placements: PlacementRequest[];
  links: LinkRequest[];
  rawFeeds: RawFeed[];
  floor: FloorRequest | undefined;
  refusals: string[];
} {
  const trial = layOutGoal(share, catalog, world, location, { floor: options.floor, mark: options.mark });
  const cellsDeep = Math.ceil(trial.extent.south / 8);
  const shiftedStart = (k: number): Point => {
    const dy = options.floor ? 0 : k * cellsDeep * 8;
    return 'near' in location
      ? { ...location, offset: { ...(location.offset ?? { x: 0, y: 0 }), y: (location.offset?.y ?? 0) + dy } }
      : { ...location, y: location.y + dy };
  };
  const south = <T extends { at?: Point | FloorPoint | undefined }>(item: T, dy: number): T =>
    options.floor && item.at !== undefined && 'onFloor' in item.at
      ? { ...item, at: { ...item.at, y: item.at.y + dy } }
      : item;
  const laid = Array.from({ length: options.lines }, (_, k) => {
    const l = layOutGoal(share, catalog, world, shiftedStart(k), {
      floor: options.floor,
      mark: options.mark,
      ...(options.lines === 1 ? {} : { prefix: `line ${String(k + 1)}: ` }),
    });
    const dy = k * cellsDeep * 8;
    return {
      ...l,
      rows: l.rows.map((r) => south(r, dy)),
      placements: l.placements.map((p) => south(p, dy)),
      rawFeeds: l.rawFeeds.map((f) => ({ ...f, at: { ...f.at, y: f.at.y + dy } })),
    };
  });
  const first = laid[0];
  const last = laid[laid.length - 1];
  return {
    rows: laid.flatMap((l) => l.rows),
    placements: laid.flatMap((l) => l.placements),
    links: laid.flatMap((l) => l.links),
    rawFeeds: laid.flatMap((l) => l.rawFeeds),
    floor:
      first?.floor === undefined
        ? undefined
        : {
            ...first.floor,
            size: {
              x: Math.max(...laid.map((l) => l.floor?.size.x ?? 0)),
              y: (options.lines - 1) * cellsDeep + (last?.floor?.size.y ?? 0),
            },
          },
    refusals: laid.flatMap((l) => l.refusals),
  };
}
