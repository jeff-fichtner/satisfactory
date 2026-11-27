import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from './parse.js';

/**
 * Typed reads of saved properties. The game leaves out properties at their default value,
 * so each reader takes the default that an absent property means.
 */

interface PropertyValue {
  value?: unknown;
  values?: unknown[];
}

function property(object: SaveObject, name: string): PropertyValue | undefined {
  return (object.properties as Record<string, PropertyValue | undefined>)[name];
}

/** The path an object-reference property points to, or undefined when it is unset. */
export function refPath(object: SaveObject, name: string): string | undefined {
  const value = property(object, name)?.value as { pathName?: string } | undefined;
  const path = value?.pathName;
  return path === undefined || path === '' ? undefined : path;
}

/** The class name an object-reference property points to (e.g. a recipe or fuel class). */
export function refClass(object: SaveObject, name: string): string | undefined {
  const path = refPath(object, name);
  return path === undefined ? undefined : classOf(path);
}

export function float(object: SaveObject, name: string, absentMeans: number): number {
  const value = property(object, name)?.value;
  return typeof value === 'number' ? value : absentMeans;
}

/**
 * An on/off property. A save written by the game since property tags carry their type reads with
 * every such value false (the parser checks the tag's flags against 1 rather than for the bit); the
 * flags it keeps hold the value in bit 0x10.
 */
export function bool(object: SaveObject, name: string): boolean {
  const p = property(object, name) as (PropertyValue & { flags?: number }) | undefined;
  return p?.value === true || ((p?.flags ?? 0) & 0x10) !== 0;
}

export function arrayValues(object: SaveObject, name: string): unknown[] {
  return property(object, name)?.values ?? [];
}

interface InventoryStack {
  properties?: {
    Item?: { value?: { itemReference?: { pathName?: string } } };
    NumItems?: { value?: number };
  };
}

/** Item totals in the inventory component an object references, e.g. `mStorageInventory`. */
export function inventoryOf(save: RawSave, object: SaveObject, propertyName: string): ItemAmount[] {
  const path = refPath(object, propertyName);
  const inventory = path === undefined ? undefined : save.byInstance(path);
  if (inventory === undefined) return [];
  const totals = new Map<string, number>();
  for (const stack of arrayValues(inventory, 'mInventoryStacks') as InventoryStack[]) {
    const itemPath = stack.properties?.Item?.value?.itemReference?.pathName;
    const count = stack.properties?.NumItems?.value ?? 0;
    if (itemPath === undefined || itemPath === '' || count <= 0) continue;
    const item = classOf(itemPath);
    totals.set(item, (totals.get(item) ?? 0) + count);
  }
  return [...totals].map(([item, amount]) => ({ item, amount }));
}
