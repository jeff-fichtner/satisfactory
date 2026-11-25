import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { buildModel, type Building, type Position } from './model.js';
import type { RawSave } from './parse.js';
import { readStock } from './stock.js';
import { elevatorDeliveries, purchasedSchematics } from './unlocks.js';

export interface TypeChange {
  className: string;
  displayName: string;
  count: number;
}

export interface BuildingChange {
  id: string;
  className: string;
  displayName: string;
  position: Position;
  from: { recipe?: string; clockSpeed: number; amplification: number };
  to: { recipe?: string; clockSpeed: number; amplification: number };
}

export interface AmountChange {
  item: string;
  displayName: string;
  from: number;
  to: number;
  delta: number;
}

export interface SaveDiff {
  /** Types with more placed in the later save, and how many more. */
  built: TypeChange[];
  /** Types with fewer placed in the later save, and how many fewer. */
  removed: TypeChange[];
  /** Production buildings new in the later save, with where they are. */
  newBuildings: { id: string; className: string; displayName: string; position: Position }[];
  /** Production buildings present in both whose recipe, clock speed or amplification changed. */
  changed: BuildingChange[];
  unlocked: { className: string; displayName: string }[];
  stockDelta: AmountChange[];
  deliveriesDelta: AmountChange[];
}

function settings(b: Building): BuildingChange['from'] {
  const s: BuildingChange['from'] = { clockSpeed: b.clockSpeed, amplification: b.amplification };
  if (b.recipe !== undefined) s.recipe = b.recipe;
  return s;
}

function amountDeltas(from: ItemAmount[], to: ItemAmount[], catalog: Catalog): AmountChange[] {
  const before = new Map(from.map((a) => [a.item, a.amount]));
  const after = new Map(to.map((a) => [a.item, a.amount]));
  return [...new Set([...before.keys(), ...after.keys()])]
    .map((item) => {
      const f = before.get(item) ?? 0;
      const t = after.get(item) ?? 0;
      return { item, displayName: catalog.displayName(item), from: f, to: t, delta: t - f };
    })
    .filter((c) => c.delta !== 0)
    .sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));
}

/** What changed from one save to a later one of the same session. */
export function compareSaves(from: RawSave, to: RawSave, catalog: Catalog): SaveDiff {
  const a = buildModel(from, catalog);
  const b = buildModel(to, catalog);

  const countsBefore = new Map(a.counts.map((c) => [c.className, c.count]));
  const countsAfter = new Map(b.counts.map((c) => [c.className, c.count]));
  const built: TypeChange[] = [];
  const removed: TypeChange[] = [];
  for (const className of new Set([...countsBefore.keys(), ...countsAfter.keys()])) {
    const delta = (countsAfter.get(className) ?? 0) - (countsBefore.get(className) ?? 0);
    const change = { className, displayName: catalog.displayName(className), count: Math.abs(delta) };
    if (delta > 0) built.push(change);
    else if (delta < 0) removed.push(change);
  }
  built.sort((x, y) => y.count - x.count);
  removed.sort((x, y) => y.count - x.count);

  const before = new Map(a.buildings.map((x) => [x.id, x]));
  const newBuildings: SaveDiff['newBuildings'] = [];
  const changed: BuildingChange[] = [];
  for (const later of b.buildings) {
    const earlier = before.get(later.id);
    if (earlier === undefined) {
      newBuildings.push({
        id: later.id,
        className: later.className,
        displayName: later.displayName,
        position: later.position,
      });
    } else if (
      earlier.recipe !== later.recipe ||
      earlier.clockSpeed !== later.clockSpeed ||
      earlier.amplification !== later.amplification
    ) {
      changed.push({
        id: later.id,
        className: later.className,
        displayName: later.displayName,
        position: later.position,
        from: settings(earlier),
        to: settings(later),
      });
    }
  }

  const had = new Set(purchasedSchematics(from));
  const unlocked = purchasedSchematics(to)
    .filter((s) => !had.has(s))
    .map((className) => ({ className, displayName: catalog.displayName(className) }));

  const stock = (save: RawSave): ItemAmount[] =>
    readStock(save, catalog).map((s) => ({ item: s.item, amount: s.total }));

  return {
    built,
    removed,
    newBuildings,
    changed,
    unlocked,
    stockDelta: amountDeltas(stock(from), stock(to), catalog),
    deliveriesDelta: amountDeltas(elevatorDeliveries(from), elevatorDeliveries(to), catalog),
  };
}
