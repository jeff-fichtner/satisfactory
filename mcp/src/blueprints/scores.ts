import type { Blueprint, SaveEntity } from '@etothepii/satisfactory-file-parser';
import { perMinute, type Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf } from '../save/parse.js';
import { float, refClass } from '../save/props.js';

/**
 * What a blueprint holds: its buildings by type, the recipe each production building runs, what it
 * makes and takes a minute at its machines' clock speeds (net of what it makes for itself), its
 * build cost, and three scores to rank blueprints that make the same thing by: output a minute per
 * foundation of its designer floor, the share of its machines' capacity left unused by clocking
 * them down, and items of build cost per item a minute of output.
 */

export interface BlueprintScores {
  outputPerFoundation: ItemAmount[];
  unusedCapacityShare: number;
  /** Null when it makes nothing. */
  buildCostPerOutput: number | null;
}

export interface BlueprintDetails {
  key: string;
  description: string;
  /** Designer floor in foundations (8 m) across, deep and high. */
  designerSize: { x: number; y: number; z: number };
  /** Metres its objects span. */
  footprint: { x: number; y: number; z: number };
  buildings: { className: string; count: number }[];
  recipes: { recipe: string; machine: string; count: number }[];
  inputsPerMin: ItemAmount[];
  outputsPerMin: ItemAmount[];
  buildCost: ItemAmount[];
  scores: BlueprintScores;
}

export function blueprintDetails(blueprint: Blueprint, catalog: Catalog): BlueprintDetails {
  const entities = blueprint.objects.filter(
    (o): o is SaveEntity => 'transform' in o && classOf(o.typePath).startsWith('Build_'),
  );
  const counts = new Map<string, number>();
  const recipes = new Map<string, { recipe: string; machine: string; count: number }>();
  const net = new Map<string, number>();
  const clocks: number[] = [];
  for (const e of entities) {
    const className = classOf(e.typePath);
    counts.set(className, (counts.get(className) ?? 0) + 1);
    const recipeClass = refClass(e, 'mCurrentRecipe');
    const recipe = recipeClass === undefined ? undefined : catalog.recipes.get(recipeClass);
    if (
      recipe === undefined ||
      !catalog.buildings.get(className)?.category.startsWith('BuildableManufacturer')
    )
      continue;
    const clock = float(e, 'mCurrentPotential', 1);
    clocks.push(clock);
    const key = `${recipe.className} ${className}`;
    const entry = recipes.get(key) ?? { recipe: recipe.className, machine: className, count: 0 };
    entry.count++;
    recipes.set(key, entry);
    const rates = perMinute(recipe);
    for (const p of rates.products) net.set(p.item, (net.get(p.item) ?? 0) + p.amount * clock);
    for (const i of rates.ingredients) net.set(i.item, (net.get(i.item) ?? 0) - i.amount * clock);
  }
  const round = (n: number): number => Math.round(n * 1e6) / 1e6;
  const outputsPerMin = [...net]
    .filter(([, v]) => v > 1e-9)
    .map(([item, v]) => ({ item, amount: round(v) }))
    .sort((a, b) => b.amount - a.amount);
  const inputsPerMin = [...net]
    .filter(([, v]) => v < -1e-9)
    .map(([item, v]) => ({ item, amount: round(-v) }))
    .sort((a, b) => b.amount - a.amount);
  const buildCost = blueprint.header.itemCosts.map(([ref, amount]) => ({
    item: classOf(ref.pathName),
    amount,
  }));
  const size = blueprint.header.designerDimension ?? { x: 0, y: 0, z: 0 };
  const foundations = size.x * size.y;
  const positions = entities.map((e) => e.transform.translation);
  const span = (pick: (p: { x: number; y: number; z: number }) => number): number =>
    positions.length === 0
      ? 0
      : round((Math.max(...positions.map(pick)) - Math.min(...positions.map(pick))) / 100);
  const totalOutput = outputsPerMin.reduce((s, o) => s + o.amount, 0);
  return {
    key: blueprint.name,
    description: blueprint.config.description,
    designerSize: { x: size.x, y: size.y, z: size.z },
    footprint: { x: span((p) => p.x), y: span((p) => p.y), z: span((p) => p.z) },
    buildings: [...counts]
      .map(([className, count]) => ({ className, count }))
      .sort((a, b) => b.count - a.count || a.className.localeCompare(b.className)),
    recipes: [...recipes.values()].sort((a, b) => b.count - a.count),
    inputsPerMin,
    outputsPerMin,
    buildCost,
    scores: {
      outputPerFoundation:
        foundations === 0
          ? []
          : outputsPerMin.map((o) => ({ item: o.item, amount: round(o.amount / foundations) })),
      unusedCapacityShare:
        clocks.length === 0 ? 0 : round(1 - clocks.reduce((s, c) => s + c, 0) / clocks.length),
      buildCostPerOutput:
        totalOutput > 0 ? round(buildCost.reduce((s, c) => s + c.amount, 0) / totalOutput) : null,
    },
  };
}

/** Blueprints ranked by a score: most output per foundation, least capacity left unused, or least cost per output. */
export function rankBlueprints(
  details: BlueprintDetails[],
  by: 'outputPerFoundation' | 'unusedCapacity' | 'costPerOutput',
): BlueprintDetails[] {
  const output = (d: BlueprintDetails): number =>
    d.scores.outputPerFoundation.reduce((s, o) => s + o.amount, 0);
  const cost = (d: BlueprintDetails): number => d.scores.buildCostPerOutput ?? Infinity;
  return [...details].sort((a, b) =>
    by === 'outputPerFoundation'
      ? output(b) - output(a)
      : by === 'unusedCapacity'
        ? a.scores.unusedCapacityShare - b.scores.unusedCapacityShare
        : cost(a) - cost(b),
  );
}
