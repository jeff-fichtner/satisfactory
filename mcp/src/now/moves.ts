import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { howToMake, type Standing } from '../start/parts.js';

/**
 * What to do next toward a list of wanted parts, as things the player can act on: carry what is held, set up
 * a part nobody makes yet, or add a machine where the factory is slow. Each names its supplies with what is
 * held of them.
 */

export interface Supply {
  item: string;
  needed: number;
  held: number;
}

export type Move =
  /** All that is wanted of it is held. */
  | { kind: 'bring'; item: string; amount: number }
  /** Nothing makes it yet: build the machine, then feed it. */
  | { kind: 'automate'; item: string; machine: string; build: Supply[]; feed: Supply[] }
  /** Made too slowly: one more machine. */
  | { kind: 'speed up'; item: string; perMin: number; minutes: number; machine: string; build: Supply[] }
  | { kind: 'craft'; item: string; amount: number; feed: Supply[] }
  | { kind: 'mine'; item: string; amount: number }
  | { kind: 'unlock'; item: string };

/** Minutes the factory may take over a part before one more machine is worth building. */
const slowMinutes = 60;

const order: Move['kind'][] = ['bring', 'automate', 'craft', 'mine', 'unlock', 'speed up'];

/** The moves toward the wanted parts (item classes, with what is still owed), the one to do first in front. */
export function nextMoves(wants: ItemAmount[], { held, made, unlocked }: Standing, catalog: Catalog): Move[] {
  const supplies = (parts: ItemAmount[], times = 1): Supply[] =>
    parts.map((p) => ({ item: p.item, needed: Math.ceil(p.amount * times), held: held.get(p.item) ?? 0 }));
  const buildCost = (machine: string): Supply[] => supplies(catalog.buildings.get(machine)?.buildCost ?? []);

  /** The first part down the chain of `item` that is short and that nothing makes; null when all of it is. */
  const setUp = (item: string, amount: number, above: string[]): Move | null => {
    const short = amount - (held.get(item) ?? 0);
    if (short <= 0 || (made.get(item) ?? 0) > 0 || above.includes(item)) return null;
    const how = howToMake(catalog, unlocked, item);
    if (how.kind === 'mined') return { kind: 'mine', item, amount: Math.ceil(short) };
    if (how.kind === 'none') return { kind: 'unlock', item };
    const recipe = catalog.recipes.get(how.recipe);
    const perCraft = recipe?.products.find((p) => p.item === item)?.amount;
    if (recipe === undefined || perCraft === undefined)
      throw new Error(`${how.recipe} does not make ${item}`);
    const crafts = Math.ceil(short / perCraft);
    for (const i of recipe.ingredients) {
      const first = setUp(i.item, i.amount * crafts, [...above, item]);
      if (first !== null) return first;
    }
    const feed = supplies(recipe.ingredients, crafts);
    return how.kind === 'craft bench'
      ? { kind: 'craft', item, amount: Math.ceil(short), feed }
      : { kind: 'automate', item, machine: how.machine, build: buildCost(how.machine), feed };
  };

  const moves: Move[] = [];
  for (const { item, amount } of wants) {
    const short = amount - (held.get(item) ?? 0);
    const perMin = made.get(item) ?? 0;
    if (amount <= 0) continue;
    if (short <= 0) {
      moves.push({ kind: 'bring', item, amount });
      continue;
    }
    const start = setUp(item, amount, []);
    if (start !== null) {
      moves.push(start);
      continue;
    }
    const how = howToMake(catalog, unlocked, item);
    const minutes = Math.ceil(short / perMin);
    if (how.kind === 'machine' && minutes > slowMinutes) {
      moves.push({
        kind: 'speed up',
        item,
        perMin,
        minutes,
        machine: how.machine,
        build: buildCost(how.machine),
      });
    }
  }
  const slowness = (m: Move): number => (m.kind === 'speed up' ? -m.minutes : 0);
  return moves
    .filter((m, i) => moves.findIndex((o) => o.kind === m.kind && o.item === m.item) === i)
    .sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || slowness(a) - slowness(b));
}
