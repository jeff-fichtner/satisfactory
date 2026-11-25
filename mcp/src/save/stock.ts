import type { Catalog } from '../gamedata/catalog.js';
import type { RawSave } from './parse.js';
import { arrayValues, inventoryOf } from './props.js';
import { classOf } from './parse.js';

/** What the player holds of one item, by where it is. */
export interface StockEntry {
  item: string;
  displayName: string;
  containers: number;
  inventory: number;
  depot: number;
  total: number;
}

interface DepotEntry {
  properties?: { ItemClass?: { value?: { pathName?: string } }; Amount?: { value?: number } };
}

/** Items in storage (every building with a storage inventory), player inventories and the depot. */
export function readStock(save: RawSave, catalog: Catalog): StockEntry[] {
  const entries = new Map<string, StockEntry>();
  const add = (item: string, where: 'containers' | 'inventory' | 'depot', amount: number): void => {
    let entry = entries.get(item);
    if (entry === undefined) {
      entry = {
        item,
        displayName: catalog.displayName(item),
        containers: 0,
        inventory: 0,
        depot: 0,
        total: 0,
      };
      entries.set(item, entry);
    }
    entry[where] += amount;
    entry.total += amount;
  };

  for (const object of save.objects) {
    if (!('mStorageInventory' in object.properties)) continue;
    for (const { item, amount } of inventoryOf(save, object, 'mStorageInventory'))
      add(item, 'containers', amount);
  }
  for (const player of save.byClass('Char_Player_C')) {
    for (const { item, amount } of inventoryOf(save, player, 'mInventory')) add(item, 'inventory', amount);
  }
  for (const depot of save.byClass('FGCentralStorageSubsystem')) {
    for (const entry of arrayValues(depot, 'mStoredItems') as DepotEntry[]) {
      const path = entry.properties?.ItemClass?.value?.pathName;
      const amount = entry.properties?.Amount?.value ?? 0;
      if (path !== undefined && amount > 0) add(classOf(path), 'depot', amount);
    }
  }
  return [...entries.values()].sort((a, b) => b.total - a.total);
}
