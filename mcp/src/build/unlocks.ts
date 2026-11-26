import type { SatisfactorySave, SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from '../save/parse.js';
import { arrayValues, inventoryOf, refPath } from '../save/props.js';
import { purchasedSchematics } from '../save/unlocks.js';

/**
 * What a save has unlocked, what a build costs, and taking that cost from the player as the game
 * does when the player builds: from the player's inventory first, then the dimensional depot.
 */

export interface Unlocks {
  recipes: ReadonlySet<string>;
  /** A building is unlocked when the recipe that builds it is. */
  building: (className: string) => boolean;
  recipe: (className: string) => boolean;
}

/** Every recipe the save's purchased schematics unlock. */
export function unlocksOf(save: RawSave, catalog: Catalog): Unlocks {
  const recipes = new Set<string>();
  for (const name of purchasedSchematics(save)) {
    for (const recipe of catalog.schematics.get(name)?.unlocksRecipes ?? []) recipes.add(recipe);
  }
  return {
    recipes,
    building: (className) => {
      const recipe = catalog.buildings.get(className)?.buildRecipe;
      return recipe !== null && recipe !== undefined && recipes.has(recipe);
    },
    recipe: (className) => recipes.has(className),
  };
}

/** The total build cost of a list of buildings (one entry per building placed). */
export function costOf(classNames: string[], catalog: Catalog): ItemAmount[] {
  const totals = new Map<string, number>();
  for (const className of classNames) {
    for (const { item, amount } of catalog.buildings.get(className)?.buildCost ?? []) {
      totals.set(item, (totals.get(item) ?? 0) + amount);
    }
  }
  return [...totals].map(([item, amount]) => ({ item, amount }));
}

export interface Taken {
  item: string;
  amount: number;
  fromInventory: number;
  fromDepot: number;
}

export interface Shortfall {
  item: string;
  needed: number;
  held: number;
  short: number;
  /** Storage holding more of the item, which the player could fetch. */
  inStorage: { id: string; amount: number }[];
}

function playerOf(save: RawSave): SaveObject | undefined {
  return save.byClass('Char_Player_C')[0];
}

function depotAmounts(save: RawSave): Map<string, number> {
  const amounts = new Map<string, number>();
  for (const depot of save.byClass('FGCentralStorageSubsystem')) {
    for (const entry of arrayValues(depot, 'mStoredItems') as DepotEntry[]) {
      const path = entry.properties?.ItemClass?.value?.pathName;
      const amount = entry.properties?.Amount?.value ?? 0;
      if (path !== undefined && path !== '')
        amounts.set(classOf(path), (amounts.get(classOf(path)) ?? 0) + amount);
    }
  }
  return amounts;
}

interface DepotEntry {
  properties?: { ItemClass?: { value?: { pathName?: string } }; Amount?: { value?: number } };
}

/** How the cost would be taken from the player, and what is short. Nothing is changed. */
export function planTaking(save: RawSave, cost: ItemAmount[]): { taken: Taken[]; shortfalls: Shortfall[] } {
  const player = playerOf(save);
  const inventory = new Map(
    (player === undefined ? [] : inventoryOf(save, player, 'mInventory')).map((s) => [s.item, s.amount]),
  );
  const depot = depotAmounts(save);
  const taken: Taken[] = [];
  const shortfalls: Shortfall[] = [];
  for (const { item, amount } of cost) {
    const inInventory = inventory.get(item) ?? 0;
    const inDepot = depot.get(item) ?? 0;
    if (inInventory + inDepot < amount) {
      const inStorage = save.objects
        .filter((o) => 'mStorageInventory' in o.properties)
        .map((o) => ({
          id: o.instanceName,
          amount: inventoryOf(save, o, 'mStorageInventory').find((s) => s.item === item)?.amount ?? 0,
        }))
        .filter((s) => s.amount > 0)
        .sort((a, b) => b.amount - a.amount);
      shortfalls.push({
        item,
        needed: amount,
        held: inInventory + inDepot,
        short: amount - inInventory - inDepot,
        inStorage,
      });
      continue;
    }
    const fromInventory = Math.min(amount, inInventory);
    taken.push({ item, amount, fromInventory, fromDepot: amount - fromInventory });
  }
  return { taken, shortfalls };
}

interface Stack {
  properties: {
    Item: { value: { itemReference: { levelName: string; pathName: string } } };
    NumItems: { value: number };
  };
}

interface StoredEntry {
  properties: { ItemClass: { value: { pathName: string } }; Amount: { value: number } };
}

/** Takes planned amounts out of the player's inventory and depot in a parsed copy of the save. */
export function takeFromCopy(save: SatisfactorySave, taken: Taken[]): void {
  const objects = Object.values(save.levels).flatMap((l) => l.objects);
  const byName = new Map(objects.map((o) => [o.instanceName, o]));
  const player = objects.find((o) => classOf(o.typePath) === 'Char_Player_C');
  const inventoryPath = player === undefined ? undefined : refPath(player, 'mInventory');
  const inventory = inventoryPath === undefined ? undefined : byName.get(inventoryPath);
  const stacks = (inventory === undefined ? [] : arrayValues(inventory, 'mInventoryStacks')) as Stack[];
  const depot = objects.find((o) => classOf(o.typePath) === 'FGCentralStorageSubsystem');
  const stored =
    depot === undefined
      ? undefined
      : (depot.properties.mStoredItems as { values?: StoredEntry[] } | undefined);

  for (const { item, fromInventory, fromDepot } of taken) {
    let left = fromInventory;
    for (const stack of stacks) {
      if (left === 0) break;
      const ref = stack.properties.Item.value.itemReference;
      if (ref.pathName === '' || classOf(ref.pathName) !== item) continue;
      const take = Math.min(left, stack.properties.NumItems.value);
      stack.properties.NumItems.value -= take;
      left -= take;
      // An emptied slot is written as the game writes an empty one: no item, no count.
      if (stack.properties.NumItems.value === 0)
        stack.properties.Item.value.itemReference = { levelName: '', pathName: '' };
    }
    left += fromDepot;
    for (const entry of stored?.values ?? []) {
      if (left === 0) break;
      if (classOf(entry.properties.ItemClass.value.pathName) !== item) continue;
      const take = Math.min(left, entry.properties.Amount.value);
      entry.properties.Amount.value -= take;
      left -= take;
    }
    if (left > 0)
      throw new Error(
        `The copy holds ${String(left)} fewer ${item} than its base save; nothing was written.`,
      );
  }
}
