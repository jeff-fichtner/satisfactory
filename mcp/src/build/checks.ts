import type { Catalog } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import type { RawSave } from '../save/parse.js';
import { buildModel } from '../save/model.js';
import { computeRates, type NodeLookup } from '../save/rates.js';
import type { Layout } from './layout.js';

/**
 * The checks run on a written copy with the advisor's own readers: what the copy produces and
 * consumes beyond its base save, item by item, against what the layout planned.
 */

const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;

export interface RateDifference {
  item: string;
  plannedPerMin: number;
  /** What the copy makes (or uses) of the item beyond what the base save does. */
  foundPerMin: number;
}

/** Per-minute production and consumption the layout's machines plan, by item. */
export function plannedRates(
  layout: Layout,
  catalog: Catalog,
): { produced: Map<string, number>; consumed: Map<string, number> } {
  const produced = new Map<string, number>();
  const consumed = new Map<string, number>();
  const add = (map: Map<string, number>, item: string, amount: number): void => {
    map.set(item, (map.get(item) ?? 0) + amount);
  };
  for (const b of layout.buildings) {
    const type = catalog.buildings.get(b.className);
    if (type?.extractor !== null && type?.extractor !== undefined && b.node !== undefined) {
      const resource = layout.nodeResources.get(b.node.id);
      if (resource !== undefined) {
        add(
          produced,
          resource,
          (type.extractor.itemsPerCycle / type.extractor.cycleSeconds) *
            60 *
            b.clockSpeed *
            purityFactor[b.node.purity],
        );
      }
      continue;
    }
    const recipe = b.recipe === undefined ? undefined : catalog.recipes.get(b.recipe.className);
    if (recipe === undefined) continue;
    const rates = perMinute(recipe);
    for (const p of rates.products) add(produced, p.item, p.amount * b.clockSpeed);
    for (const i of rates.ingredients) add(consumed, i.item, i.amount * b.clockSpeed);
  }
  // Buildings already in the save turned up or down add the difference.
  for (const c of layout.clocks) {
    const change = (c.toPercent - c.fromPercent) / 100;
    const extractor = catalog.buildings.get(c.className)?.extractor;
    if (extractor !== null && extractor !== undefined && c.node !== undefined) {
      add(
        produced,
        c.node.resource,
        (extractor.itemsPerCycle / extractor.cycleSeconds) * 60 * change * purityFactor[c.node.purity],
      );
    }
  }
  return { produced, consumed };
}

/**
 * Items whose production or consumption in the copy, beyond the base save, differs from the plan
 * by more than 0.1%.
 */
export function rateDifferences(
  base: RawSave,
  copy: RawSave,
  layout: Layout,
  catalog: Catalog,
  nodes: NodeLookup | undefined,
): { produced: RateDifference[]; consumed: RateDifference[] } {
  const rates = (save: RawSave): Map<string, { produced: number; consumed: number }> =>
    new Map(
      computeRates(buildModel(save, catalog), catalog, nodes).rates.map((r) => [
        r.item,
        { produced: r.producedPerMin, consumed: r.consumedPerMin },
      ]),
    );
  const before = rates(base);
  const after = rates(copy);
  const planned = plannedRates(layout, catalog);
  const differences = (which: 'produced' | 'consumed', plan: Map<string, number>): RateDifference[] => {
    const items = new Set([
      ...plan.keys(),
      ...[...after.keys()].filter((i) => (after.get(i)?.[which] ?? 0) !== (before.get(i)?.[which] ?? 0)),
    ]);
    return [...items]
      .map((item) => ({
        item,
        plannedPerMin: plan.get(item) ?? 0,
        foundPerMin: (after.get(item)?.[which] ?? 0) - (before.get(item)?.[which] ?? 0),
      }))
      .filter(
        (d) => Math.abs(d.foundPerMin - d.plannedPerMin) > Math.max(1e-6, Math.abs(d.plannedPerMin) * 0.001),
      );
  };
  return {
    produced: differences('produced', planned.produced),
    consumed: differences('consumed', planned.consumed),
  };
}
