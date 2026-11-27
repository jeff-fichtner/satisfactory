import { readFileSync } from 'node:fs';
import { readBlueprint, type BlueprintFile } from '../build/blueprints.js';
import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { RawSave } from '../save/parse.js';
import { readStock } from '../save/stock.js';
import { blueprintDetails } from './scores.js';

/**
 * Copies of a blueprint in several places: identical, or how they differ in buildings, recipes and
 * build cost. And whether a save can build one now: its build cost against what the player can
 * build from (the inventory and the dimensional depot), item by item.
 */

export interface BlueprintCopies {
  key: string;
  identical: boolean;
  /** Each difference, in words: which place has what. */
  differences: string[];
}

export interface CostCheck {
  item: string;
  needed: number;
  have: number;
  short: number;
}

export function blueprintCopies(files: BlueprintFile[], catalog: Catalog): BlueprintCopies {
  const first = files[0];
  if (first === undefined) return { key: '', identical: true, differences: [] };
  const bytes = readFileSync(first.path);
  const identical = files.every((f) => readFileSync(f.path).equals(bytes));
  if (identical) return { key: first.name, identical, differences: [] };
  const details = files.map((f) => ({ location: f.key, d: blueprintDetails(readBlueprint(f), catalog) }));
  const differences: string[] = [];
  const name = (c: string): string => catalog.displayName(c);
  const compare = (label: string, of: (d: (typeof details)[number]['d']) => Map<string, number>): void => {
    const maps = details.map((x) => ({ location: x.location, m: of(x.d) }));
    const keys = new Set(maps.flatMap((x) => [...x.m.keys()]));
    for (const k of [...keys].sort((a, b) => a.localeCompare(b))) {
      const values = maps.map((x) => x.m.get(k) ?? 0);
      if (values.every((v) => v === values[0])) continue;
      differences.push(
        `${label} ${name(k)}: ${maps.map((x, i) => `${x.location} ${String(values[i])}`).join(', ')}`,
      );
    }
  };
  compare('buildings', (d) => new Map(d.buildings.map((b) => [b.className, b.count])));
  compare('recipe', (d) => new Map(d.recipes.map((r) => [r.recipe, r.count])));
  compare('cost', (d) => new Map(d.buildCost.map((c) => [c.item, c.amount])));
  if (differences.length === 0)
    differences.push('the same buildings, recipes and cost, laid out differently');
  return { key: first.name, identical, differences };
}

/** A build cost against the player's inventory and dimensional depot. */
export function canBuild(cost: ItemAmount[], save: RawSave, catalog: Catalog): CostCheck[] {
  const stock = new Map(readStock(save, catalog).map((s) => [s.item, s.inventory + s.depot]));
  return cost.map((c) => {
    const have = stock.get(c.item) ?? 0;
    return { item: c.item, needed: c.amount, have, short: Math.max(0, c.amount - have) };
  });
}
