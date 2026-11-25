import type { RawSave } from './parse.js';
import { classOf } from './parse.js';
import { arrayValues, inventoryOf } from './props.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';

/** Class names of every schematic the save has purchased (milestones, research, alternates, shop). */
export function purchasedSchematics(save: RawSave): string[] {
  const manager = save.byClass('BP_SchematicManager_C')[0];
  if (manager === undefined) return [];
  return (arrayValues(manager, 'mPurchasedSchematics') as { pathName?: string }[])
    .map((ref) => ref.pathName)
    .filter((path): path is string => path !== undefined && path !== '')
    .map(classOf);
}

/** Parts held in the space elevator toward its current phase. */
export function elevatorDeliveries(save: RawSave): ItemAmount[] {
  const elevator = save.byClass('Build_SpaceElevator_C')[0];
  return elevator === undefined ? [] : inventoryOf(save, elevator, 'mInputInventory');
}
