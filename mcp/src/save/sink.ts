import type { Vec3 } from '../build/props.js';
import type { Catalog } from '../gamedata/catalog.js';
import type { World } from '../world/world.js';
import { crashSiteStates } from './crash-sites.js';
import type { RawSave } from './parse.js';
import { arrayValues, float } from './props.js';
import { readStock } from './stock.js';
import { purchasedSchematics } from './unlocks.js';

/**
 * The AWESOME Sink as a save stands: points (standard and DNA), the coupon level reached, coupons
 * ready to print and coupons held. What to sink: what the player holds, and the loot rolled at the
 * nearest unopened crash sites, each ranked by the points it would earn. The coupon shop: its
 * items with their prices in coupons, marked bought.
 */

export const couponItem = 'Desc_ResourceSinkCoupon_C';

export interface SinkStanding {
  points: number;
  dnaPoints: number;
  /** Coupons earned so far (the game's point level). */
  pointLevel: number;
  /** Coupons waiting to be printed at a sink, and coupons held. */
  coupons: { ready: number; held: number };
}

export interface SinkOption {
  item: string;
  amount: number;
  pointsEach: number;
  points: number;
  /** Where it is: what the player holds, or a crash site's rolled loot. */
  from: 'held' | { crashSite: string; distance: number };
}

export interface ShopItem {
  schematic: string;
  displayName: string;
  coupons: number;
  bought: boolean;
}

export function sinkStanding(save: RawSave, catalog: Catalog): SinkStanding {
  const sink = save.objects.find((o) => o.typePath.endsWith('FGResourceSinkSubsystem'));
  const totals = (sink === undefined ? [] : arrayValues(sink, 'mTotalPoints')).map(Number);
  const levels = (sink === undefined ? [] : arrayValues(sink, 'mCurrentPointLevels')).map(Number);
  const held = readStock(save, catalog).find((s) => s.item === couponItem)?.total ?? 0;
  return {
    points: totals[0] ?? 0,
    dnaPoints: totals[1] ?? 0,
    pointLevel: levels[0] ?? 0,
    coupons: { ready: sink === undefined ? 0 : float(sink, 'mNumResourceSinkCoupons', 0), held },
  };
}

/** What would earn the most points: held items and the rolled loot of the nearest unopened crash sites. */
export function sinkOptions(
  save: RawSave,
  catalog: Catalog,
  world: World,
  options: { from: Vec3; sites?: number | undefined; limit?: number | undefined },
): SinkOption[] {
  const option = (item: string, amount: number, from: SinkOption['from']): SinkOption[] => {
    const each = catalog.items.get(item)?.sinkPoints ?? null;
    return each === null || item === couponItem || amount <= 0
      ? []
      : [{ item, amount, pointsEach: each, points: each * amount, from }];
  };
  const held = readStock(save, catalog).flatMap((s) => option(s.item, s.total, 'held'));
  const loot = crashSiteStates(save, world, { from: options.from, limit: options.sites ?? 5 }).flatMap(
    (site) =>
      site.loot
        .flatMap((l) => (l.taken ? [] : (l.items ?? [])))
        .flatMap((i) => option(i.item, i.amount, { crashSite: site.id, distance: site.distance })),
  );
  return [...held, ...loot].sort((a, b) => b.points - a.points).slice(0, options.limit ?? 20);
}

/** The coupon shop: every item with its price in coupons, cheapest first, marked bought. */
export function couponShop(save: RawSave, catalog: Catalog): ShopItem[] {
  const bought = new Set(purchasedSchematics(save));
  return [...catalog.schematics.values()]
    .filter((s) => s.type === 'shop')
    .map((s) => ({
      schematic: s.className,
      displayName: s.displayName,
      coupons: s.cost.filter((c) => c.item === couponItem).reduce((sum, c) => sum + c.amount, 0),
      bought: bought.has(s.className),
    }))
    .sort((a, b) => a.coupons - b.coupons || a.displayName.localeCompare(b.displayName));
}
