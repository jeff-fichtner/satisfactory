import type { Catalog, Recipe } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { World } from '../world/world.js';
import type { LinkRequest } from './connect.js';
import { footprint } from './geometry.js';
import type { FloorPoint, FloorRequest, PlacementRequest, Point } from './layout.js';
import type { RowRequest } from './rows.js';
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

/** The rows, container and belts of a plan laid out as one line, and the floor under it. */
export interface GoalLayout {
  rows: RowRequest[];
  placements: PlacementRequest[];
  links: LinkRequest[];
  floor: FloorRequest | undefined;
  /** Where the first row's feed starts, for the raw input: metres from the location. */
  feedAt: { x: number; y: number } | null;
  refusals: string[];
}

/** Metres between one row's last machine and the next row's first, for the square belt between them. */
const rowGap = 14;
/** How far in from the floor's north-west edge the line starts: far enough south for the walkway along its splitters. */
const margin = { x: 6, y: 15 };

/**
 * Lays out a plan as rows side by side from west to east, the stage nearest the raw resources
 * first, each row's output belt curving north into the next row's feed, and the target's output
 * into a storage container. On a floor, the line stands on one slab sized to it.
 */
export function layOutGoal(
  plan: ProductionPlan,
  catalog: Catalog,
  world: World,
  location: Point,
  options: { floor: boolean; mark: number },
): GoalLayout {
  const refusals: string[] = [];
  const stages = [...plan.stages].reverse();
  for (const [i, s] of stages.entries()) {
    const recipe = catalog.recipes.get(s.recipe.className);
    if (recipe === undefined) continue;
    if (recipe.ingredients.length !== 1) {
      refusals.push(
        `the builder lays out lines whose machines take one ingredient; ${recipe.displayName} takes ${String(recipe.ingredients.length)}.`,
      );
    }
    const next = stages[i + 1];
    if (
      next !== undefined &&
      !catalog.recipes.get(next.recipe.className)?.ingredients.some((g) => g.item === s.item)
    ) {
      refusals.push(
        `the builder lays out one line, each stage feeding the next; ${s.recipe.displayName} does not feed ${next.recipe.displayName}.`,
      );
    }
  }
  if (stages.length === 0) refusals.push('the plan has no stages to lay out.');
  if (refusals.length > 0)
    return { rows: [], placements: [], links: [], floor: undefined, feedAt: null, refusals };

  const at = (x: number, y: number): Point | FloorPoint => {
    if (options.floor) return { onFloor: 1, x, y };
    if ('near' in location) {
      const o = location.offset ?? { x: 0, y: 0 };
      return { near: location.near, offset: { x: o.x + x, y: o.y + y, z: o.z ?? 0 } };
    }
    return { x: location.x + x, y: location.y + y, z: location.z ?? 0 };
  };

  const rows: RowRequest[] = [];
  let x = margin.x;
  let east = x;
  for (const [i, s] of stages.entries()) {
    const machine = world.buildable(s.machine);
    const box = machine === undefined ? undefined : footprint(machine);
    const spacing = box === undefined ? 6 : (Math.max(box.max.x - box.min.x, 400) + 100) / 100;
    const row: RowRequest = {
      ref: `${catalog.displayName(s.item)} line`,
      type: s.machine,
      count: s.machines,
      recipe: s.recipe.className,
      at: at(x, margin.y),
      mark: options.mark,
    };
    if (Math.abs(s.clockSpeed - 1) > 1e-9) row.clockPercent = Math.round(s.clockSpeed * 100 * 10000) / 10000;
    if (i > 0) row.feed = `${rows[i - 1]?.ref ?? ''} ${String(stages[i - 1]?.machines ?? 0)} merger`;
    rows.push(row);
    east = x + (s.machines - 1) * spacing;
    x = east + rowGap;
  }

  // The product goes into a storage container east of the last merger, its input facing west.
  const last = rows[rows.length - 1];
  const lastStage = stages[stages.length - 1];
  // Clear of the last machine's footprint by a metre; turned to face west, the container's long
  // side (and its clearance) runs east-west.
  const lastBox = lastStage === undefined ? undefined : world.buildable(lastStage.machine);
  const lastReach = lastBox === undefined ? 4 : (footprint(lastBox)?.max.x ?? 400) / 100;
  const containerBox = world.buildable('Build_StorageContainerMk1_C');
  const containerHalf = containerBox === undefined ? 5.5 : -(footprint(containerBox)?.min.y ?? -550) / 100;
  const containerX = east + lastReach + 1 + containerHalf;
  const placements: PlacementRequest[] = [
    { ref: 'output box', type: 'Build_StorageContainerMk1_C', at: at(containerX, margin.y + 7), yaw: 270 },
  ];
  const links: LinkRequest[] = [];
  if (last !== undefined && lastStage !== undefined) {
    links.push({
      from: `${last.ref} ${String(lastStage.machines)} merger`,
      to: 'output box',
      fromPort: 'Output1',
      mark: options.mark,
    });
  }
  const floor: FloorRequest | undefined = options.floor
    ? { corner: location, size: { x: Math.ceil((containerX + 7) / 8), y: Math.ceil((margin.y + 7 + 4) / 8) } }
    : undefined;
  return { rows, placements, links, floor, feedAt: { x: margin.x - 1, y: margin.y - 7 }, refusals };
}
