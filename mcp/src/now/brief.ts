import type { Catalog } from '../gamedata/catalog.js';
import type { RawSave } from '../save/parse.js';
import { progressionOf } from '../save/progression.js';
import type { SaveRef } from '../save/saves.js';
import { readStock } from '../save/stock.js';
import { partsOf, type PartStatus } from '../start/parts.js';
import { unlockPath } from '../start/path.js';
import type { World } from '../world/world.js';

/**
 * What to do now in a run, read from one save: the next step of the unlock path toward the next
 * space elevator phase, each of its parts with what is held and the one thing to do about the
 * rest; the steps after it; the phase's delivery; and the largest stocks held. A finite list: one
 * step in detail, the rest by name.
 */

export interface Task {
  item: string;
  needed: number;
  held: number;
  done: boolean;
  /** The one thing to do about what is not held, or that it is all held. */
  action: string;
  /** What making the rest takes, against what is held, when it is made by a recipe. */
  inputs: { item: string; amount: number; held: number }[];
}

export interface NowBrief {
  save: { name: string; session: string; time: Date };
  phase: number;
  tiersOpen: number;
  /** The step to work on, with a task per part, or null when nothing is left to unlock. */
  doNow: { step: string; kind: string; tier: number; unlocks: string[]; tasks: Task[] } | null;
  /** The steps after it, by name, in order. */
  comingUp: { step: string; kind: string; tier: number }[];
  /** The next phase's delivery, or null when the last phase is delivered. */
  delivery: { phase: number; items: { item: string; delivered: number; required: number }[] } | null;
  blocked: string[];
  /** The largest stocks held, most first. */
  stock: { item: string; total: number }[];
}

/** How many later steps and stocks the brief names. */
const comingUpCount = 5;
const stockCount = 12;

/** Minutes of the factory's output a part may wait for before the brief says to make it another way. */
const waitMinutes = 30;

export function actionFor(part: PartStatus, name: (className: string) => string): string {
  const short = part.needed - part.held;
  if (short <= 0) return `have all ${String(part.needed)}`;
  if (part.madePerMin > 0) {
    const minutes = Math.ceil(short / part.madePerMin);
    if (minutes <= waitMinutes) {
      return `your factory makes ${formatRate(part.madePerMin)}/min: ${String(short)} more in about ${String(minutes)} min`;
    }
  }
  const how = part.how;
  switch (how.kind) {
    case 'craft bench':
      return `craft ${String(short)} at the craft bench`;
    case 'machine':
      return part.madePerMin > 0
        ? `your factory makes ${formatRate(part.madePerMin)}/min (${String(Math.ceil(short / part.madePerMin))} min for ${String(short)}); a second ${name(how.machine)} on ${name(how.recipe)} halves that`
        : `make ${String(short)} in a ${name(how.machine)} (${name(how.recipe)})`;
    case 'mined':
      return `mine ${String(short)}`;
    case 'none':
      return `${String(short)} more; nothing unlocked makes it yet`;
  }
}

/** The ingredients of making the rest of a part by its recipe, against the stock held. */
export function inputsFor(
  part: PartStatus,
  catalog: Catalog,
  stock: Map<string, number>,
): { item: string; amount: number; held: number }[] {
  const short = part.needed - part.held;
  if (short <= 0 || (part.how.kind !== 'machine' && part.how.kind !== 'craft bench')) return [];
  const recipe = catalog.recipes.get(part.how.recipe);
  const made = recipe?.products.find((p) => p.item === part.item)?.amount;
  if (recipe === undefined || made === undefined || made <= 0) return [];
  const crafts = Math.ceil(short / made);
  return recipe.ingredients.map((i) => ({
    item: catalog.displayName(i.item),
    amount: i.amount * crafts,
    held: stock.get(i.item) ?? 0,
  }));
}

function formatRate(perMin: number): string {
  return perMin >= 10 ? String(Math.round(perMin)) : String(Math.round(perMin * 10) / 10);
}

export function nowBrief(save: RawSave, ref: SaveRef, catalog: Catalog, world: World): NowBrief {
  const name = (c: string): string => catalog.displayName(c);
  const progression = progressionOf(save, catalog, world);
  const path = unlockPath(save, catalog, world);
  const parts = partsOf(path, save, catalog, world);
  const stockList = readStock(save, catalog);
  const stock = new Map(stockList.map((s) => [s.item, s.total]));
  const [first, ...rest] = path.steps;
  const doNow =
    first === undefined
      ? null
      : {
          step: first.displayName,
          kind: first.kind,
          tier: first.tier,
          unlocks: first.why,
          tasks: (parts[0]?.parts ?? []).map((p) => ({
            item: name(p.item),
            needed: p.needed,
            held: p.held,
            done: p.held >= p.needed,
            action: actionFor(p, name),
            inputs: inputsFor(p, catalog, stock),
          })),
        };
  return {
    save: { name: ref.saveName, session: ref.session, time: ref.saveTime },
    phase: progression.phase,
    tiersOpen: progression.tiersOpen,
    doNow,
    comingUp: rest.slice(0, comingUpCount).map((s) => ({ step: s.displayName, kind: s.kind, tier: s.tier })),
    delivery:
      progression.next === null
        ? null
        : {
            phase: progression.next.phase,
            items: progression.next.items.map((i) => ({
              item: name(i.item),
              delivered: i.delivered,
              required: i.required,
            })),
          },
    blocked: path.blocked,
    stock: [...stockList]
      .sort((a, b) => b.total - a.total)
      .slice(0, stockCount)
      .map((s) => ({ item: s.displayName, total: s.total })),
  };
}
