import { perMinute, type Catalog, type Recipe, type SchematicType } from './catalog.js';
import type { ItemAmount } from './ue-strings.js';

/**
 * What the game data says about anything by name, whether or not a save has reached it: how an
 * item is made and what uses it, what a building costs and runs, what a recipe takes and makes,
 * what a schematic costs and unlocks, and in each case what unlocks it.
 */

export interface RecipeLine {
  className: string;
  displayName: string;
  /** Per minute at 100% in one machine. */
  ingredients: ItemAmount[];
  products: ItemAmount[];
  machines: string[];
  alternate: boolean;
}

interface Named {
  className: string;
  displayName: string;
}

export type GameInfo =
  | (Named & {
      kind: 'item';
      form: string;
      sinkPoints: number | null;
      energyMJ: number;
      madeBy: RecipeLine[];
      usedIn: RecipeLine[];
      unlockedBy: string[];
    })
  | (Named & {
      kind: 'building';
      powerMW: number;
      buildCost: ItemAmount[];
      runs: RecipeLine[];
      unlockedBy: string[];
    })
  | (Named & { kind: 'recipe'; recipe: RecipeLine; unlockedBy: string[] })
  | (Named & {
      kind: 'schematic';
      type: SchematicType;
      tier: number;
      cost: ItemAmount[];
      unlocks: { recipes: string[]; buildings: string[] };
      prerequisites: string[];
    });

/** Names compare without case or the game's odd spaces. */
const oddSpaces = new RegExp(`[${String.fromCodePoint(0xa0, 0x202f, 0x2009)}]`, 'g');
const normal = (s: string): string => s.replace(oddSpaces, ' ').trim().toLowerCase();

function line(recipe: Recipe): RecipeLine {
  const rates = perMinute(recipe);
  return {
    className: recipe.className,
    displayName: recipe.displayName,
    ingredients: rates.ingredients,
    products: rates.products,
    machines: recipe.machines,
    alternate: recipe.isAlternate,
  };
}

/** Everything in the game data with this class name or display name: an item and a recipe can share one. */
export function gameInfo(catalog: Catalog, name: string): GameInfo[] {
  const wanted = normal(name);
  const matches = (n: Named): boolean => normal(n.className) === wanted || normal(n.displayName) === wanted;
  const unlocking = (recipe: string): string[] =>
    [...catalog.schematics.values()].filter((s) => s.unlocksRecipes.includes(recipe)).map((s) => s.className);
  const recipes = [...catalog.recipes.values()];
  const buildRecipes = new Map(
    [...catalog.buildings.values()].flatMap((b) =>
      b.buildRecipe === null ? [] : [[b.buildRecipe, b.className] as const],
    ),
  );
  const found: GameInfo[] = [];
  for (const item of catalog.items.values()) {
    if (!matches(item)) continue;
    const madeBy = recipes.filter(
      (r) => r.products.some((p) => p.item === item.className) && r.machines.length > 0,
    );
    found.push({
      kind: 'item',
      className: item.className,
      displayName: item.displayName,
      form: item.form,
      sinkPoints: item.sinkPoints,
      energyMJ: item.energyValue,
      madeBy: madeBy.map(line),
      usedIn: recipes
        .filter((r) => r.ingredients.some((g) => g.item === item.className) && r.machines.length > 0)
        .map(line),
      unlockedBy: [...new Set(madeBy.flatMap((r) => unlocking(r.className)))],
    });
  }
  for (const building of catalog.buildings.values()) {
    if (!matches(building)) continue;
    found.push({
      kind: 'building',
      className: building.className,
      displayName: building.displayName,
      powerMW: building.powerConsumption > 0 ? building.powerConsumption : -building.powerProduction,
      buildCost: building.buildCost,
      runs: recipes.filter((r) => r.machines.includes(building.className)).map(line),
      unlockedBy: building.buildRecipe === null ? [] : unlocking(building.buildRecipe),
    });
  }
  for (const recipe of recipes) {
    if (!matches(recipe) || buildRecipes.has(recipe.className)) continue;
    found.push({
      kind: 'recipe',
      className: recipe.className,
      displayName: recipe.displayName,
      recipe: line(recipe),
      unlockedBy: unlocking(recipe.className),
    });
  }
  for (const schematic of catalog.schematics.values()) {
    if (!matches(schematic)) continue;
    found.push({
      kind: 'schematic',
      className: schematic.className,
      displayName: schematic.displayName,
      type: schematic.type,
      tier: schematic.tier,
      cost: schematic.cost,
      unlocks: {
        recipes: schematic.unlocksRecipes.filter((r) => !buildRecipes.has(r)),
        buildings: schematic.unlocksRecipes.flatMap((r) => {
          const building = buildRecipes.get(r);
          return building === undefined ? [] : [building];
        }),
      },
      prerequisites: schematic.dependencies,
    });
  }
  return found;
}
