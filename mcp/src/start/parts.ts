import type { Catalog, Recipe } from '../gamedata/catalog.js';
import { unlocksOf } from '../build/unlocks.js';
import { buildModel } from '../save/model.js';
import type { RawSave } from '../save/parse.js';
import { computeRates } from '../save/rates.js';
import { readStock } from '../save/stock.js';
import type { World } from '../world/world.js';
import { startingRecipes, type UnlockPath } from './path.js';

/**
 * The parts each step of an unlock path costs, against what the user holds and makes: held parts
 * (inventory, dimensional depot, storage containers) go to the nearest steps first; what the
 * factory makes over the time given counts next; the rest is still to make. How to make a part is
 * its standard recipe in a machine once the path has unlocked one (or the save has), the craft
 * bench before that, or mining for a resource.
 */

export type How =
  | { kind: 'machine'; recipe: string; machine: string }
  | { kind: 'craft bench'; recipe: string }
  | { kind: 'mined' }
  | { kind: 'none' };

export interface PartStatus {
  item: string;
  needed: number;
  held: number;
  madePerMin: number;
  stillToMake: number;
  how: How;
}

export interface StepParts {
  step: string;
  parts: PartStatus[];
}

const craftBench = 'BP_WorkBenchComponent_C';

/** The standard recipe for an item: not an alternate, made in a machine; the craft bench's when no machine makes it. */
function standardRecipe(catalog: Catalog, item: string): Recipe | undefined {
  const recipes = catalog.recipesProducing(item).filter((r) => !r.isAlternate);
  return (
    recipes.find((r) => r.machines.length > 0) ??
    recipes.find((r) => r.producedIn.some((p) => p.endsWith(craftBench)))
  );
}

/** What the user holds (inventory, depot and storage, by item class), makes a minute, and has unlocked. */
export interface Standing {
  held: Map<string, number>;
  made: Map<string, number>;
  unlocked: Set<string>;
}

export function standingOf(save: RawSave, catalog: Catalog, world: World): Standing {
  return {
    held: new Map(readStock(save, catalog).map((s) => [s.item, s.total])),
    made: new Map(
      computeRates(buildModel(save, catalog), catalog, world.nodeLookup).rates.map((r) => [
        r.item,
        r.producedPerMin,
      ]),
    ),
    unlocked: new Set([...unlocksOf(save, catalog).recipes, ...startingRecipes(catalog)]),
  };
}

export function howToMake(catalog: Catalog, unlocked: Set<string>, item: string): How {
  const recipe = standardRecipe(catalog, item);
  if (recipe === undefined) {
    return catalog.recipesProducing(item).length === 0 ? { kind: 'mined' } : { kind: 'none' };
  }
  const machine = recipe.machines[0];
  if (
    unlocked.has(recipe.className) &&
    machine !== undefined &&
    unlocked.has(catalog.buildings.get(machine)?.buildRecipe ?? '')
  ) {
    return { kind: 'machine', recipe: recipe.className, machine };
  }
  return recipe.producedIn.some((p) => p.endsWith(craftBench))
    ? { kind: 'craft bench', recipe: recipe.className }
    : { kind: 'none' };
}

export function partsOf(
  path: UnlockPath,
  save: RawSave,
  catalog: Catalog,
  world: World,
  minutes = 60,
): StepParts[] {
  const { held, made, unlocked } = standingOf(save, catalog, world);
  return path.steps.map((step) => {
    const parts = step.cost.map(({ item, amount }) => {
      const fromStock = Math.min(held.get(item) ?? 0, amount);
      held.set(item, (held.get(item) ?? 0) - fromStock);
      const perMinute = made.get(item) ?? 0;
      const stillToMake = Math.max(0, amount - fromStock - perMinute * minutes);
      const how = howToMake(catalog, unlocked, item);
      return { item, needed: amount, held: fromStock, madePerMin: perMinute, stillToMake, how };
    });
    for (const s of catalog.schematics.get(step.schematic)?.unlocksRecipes ?? []) unlocked.add(s);
    return { step: step.schematic, parts };
  });
}
