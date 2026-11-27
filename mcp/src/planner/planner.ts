import * as highsModule from 'highs';
import { perMinute, type Catalog, type Recipe } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { Unlocks } from '../build/unlocks.js';

/**
 * A production plan for one or more targets, as a linear program solved with HiGHS: how much of
 * each allowed machine recipe runs so every target is met, shared intermediates made once, raw
 * resources (what the world gives) bought in. The goal picks the recipes: fewest raw resources a
 * minute (the default), fewest machines, or least power; ties are broken toward fewer raw
 * resources. Each recipe's machines run at the same clock speed, the fewest machines that make its
 * share. Allowed recipes: every machine recipe in the game data, or only those a save has
 * unlocked; recipes named to use are the only ones allowed for what they make, and recipes named
 * to avoid are left out. A target nothing allowed can make names the item and what would unlock it.
 */

export interface PlanTarget {
  item: string;
  ratePerMin?: number | undefined;
  /** A quantity over a time window, planned as the equivalent rate. */
  quantity?: number | undefined;
  minutes?: number | undefined;
}

export interface PlanRequest {
  targets: PlanTarget[];
  goal?: 'raw' | 'machines' | 'power' | undefined;
  /** The recipes to choose from; every machine recipe when absent. */
  unlocks?: Unlocks | undefined;
  use?: string[] | undefined;
  avoid?: string[] | undefined;
}

export interface PlannedRecipe {
  recipe: string;
  machine: string;
  /** Machine-equivalents at 100%. */
  runs: number;
  machines: number;
  clockSpeed: number;
  powerMW: number;
}

export interface Plan {
  recipes: PlannedRecipe[];
  raw: ItemAmount[];
  /** What is made beyond what the targets and the chain take. */
  surplus: ItemAmount[];
  powerMW: number;
  /** Targets nothing allowed can make, with the schematics that unlock a recipe for them. */
  blocked: { item: string; unlockedBy: string[] }[];
}

const tolerance = 1e-7;

/** HiGHS as its ES module exports it: a loader whose solver takes a CPLEX LP model. */
const loadHighs = (
  highsModule as unknown as {
    default: () => Promise<{
      solve: (lp: string) => { Status: string; Columns: Record<string, { Primal?: number } | undefined> };
    }>;
  }
).default;

/** The rate a target asks for, a minute. */
function rateOf(target: PlanTarget): number {
  if (target.ratePerMin !== undefined) return target.ratePerMin;
  if (target.quantity !== undefined && target.minutes !== undefined && target.minutes > 0)
    return target.quantity / target.minutes;
  throw new Error(
    `target ${target.item}: give a rate a minute, or a quantity and the minutes to make it in.`,
  );
}

export async function planProductionLp(catalog: Catalog, request: PlanRequest): Promise<Plan> {
  const targets = new Map<string, number>();
  for (const t of request.targets) targets.set(t.item, (targets.get(t.item) ?? 0) + rateOf(t));
  const avoid = new Set(request.avoid ?? []);
  const use = (request.use ?? [])
    .map((r) => catalog.recipes.get(r))
    .filter((r): r is Recipe => r !== undefined);
  const forcedItems = new Set(use.flatMap((r) => r.products.map((p) => p.item)));
  const allowed = [...catalog.recipes.values()].filter((r) => {
    if (r.machines.length === 0 || avoid.has(r.className)) return false;
    if (r.products.some((p) => catalog.buildings.has(p.item))) return false;
    if (request.unlocks !== undefined) {
      const machine = r.machines[0];
      if (!request.unlocks.recipe(r.className) || machine === undefined || !request.unlocks.building(machine))
        return false;
    }
    if (r.products.some((p) => forcedItems.has(p.item)) && !use.some((u) => u.className === r.className))
      return false;
    return true;
  });

  // Targets nothing allowed can make from raw resources.
  const makeable = new Set([...catalog.items.values()].filter((i) => i.resource).map((i) => i.className));
  for (let grew = true; grew;) {
    grew = false;
    for (const r of allowed) {
      if (!r.ingredients.every((i) => makeable.has(i.item))) continue;
      for (const p of r.products)
        if (!makeable.has(p.item)) {
          makeable.add(p.item);
          grew = true;
        }
    }
  }
  const blocked = [...targets.keys()]
    .filter((item) => !makeable.has(item))
    .map((item) => {
      const recipes = new Set(catalog.recipesProducing(item).map((r) => r.className));
      return {
        item,
        unlockedBy: [...catalog.schematics.values()]
          .filter((s) => s.unlocksRecipes.some((r) => recipes.has(r)))
          .map((s) => s.className),
      };
    });
  const empty: Plan = { recipes: [], raw: [], surplus: [], powerMW: 0, blocked };
  if (blocked.length > 0) return empty;

  // The linear program: x_r machine-equivalents of each recipe, s_i of each raw resource bought.
  const usable = allowed.filter((r) => r.ingredients.every((i) => makeable.has(i.item)));
  const items = new Set<string>([...targets.keys()]);
  for (const r of usable) for (const a of [...r.ingredients, ...r.products]) items.add(a.item);
  const raw = [...items].filter((i) => catalog.items.get(i)?.resource === true);
  const x = (i: number): string => `x${String(i)}`;
  const s = (i: number): string => `s${String(i)}`;
  const rates = usable.map((r) => perMinute(r));
  const machinePower = usable.map((r) => catalog.buildings.get(r.machines[0] ?? '')?.powerConsumption ?? 0);
  const terms: string[] = [];
  const weight = request.goal ?? 'raw';
  usable.forEach((_, i) => {
    const w = weight === 'machines' ? 1 : weight === 'power' ? (machinePower[i] ?? 0) + 1e-3 : 0;
    if (w > 0) terms.push(`${String(w)} ${x(i)}`);
  });
  raw.forEach((_, i) => terms.push(`${weight === 'raw' ? '1' : '0.000001'} ${s(i)}`));
  const rows: string[] = [];
  [...items].forEach((item, k) => {
    const parts: string[] = [];
    usable.forEach((_, i) => {
      const made = rates[i]?.products.find((p) => p.item === item)?.amount ?? 0;
      const taken = rates[i]?.ingredients.find((p) => p.item === item)?.amount ?? 0;
      const net = made - taken;
      if (Math.abs(net) > 1e-12) parts.push(`${net >= 0 ? '+' : '-'} ${String(Math.abs(net))} ${x(i)}`);
    });
    const r = raw.indexOf(item);
    if (r >= 0) parts.push(`+ 1 ${s(r)}`);
    if (parts.length === 0) return;
    rows.push(` c${String(k)}: ${parts.join(' ')} >= ${String(targets.get(item) ?? 0)}`);
  });
  const lp = [
    'Minimize',
    ` obj: ${terms.length > 0 ? terms.join(' + ') : '0 x0'}`,
    'Subject To',
    ...rows,
    'Bounds',
    ...usable.map((_, i) => ` ${x(i)} >= 0`),
    ...raw.map((_, i) => ` ${s(i)} >= 0`),
    'End',
  ].join('\n');
  const highs = await loadHighs();
  const solution = highs.solve(lp);
  if (solution.Status !== 'Optimal') throw new Error(`the planner found no plan (${solution.Status}).`);
  const value = (name: string): number => {
    const v = solution.Columns[name]?.Primal ?? 0;
    return v > tolerance ? v : 0;
  };

  const recipes: PlannedRecipe[] = [];
  const net = new Map<string, number>();
  usable.forEach((r, i) => {
    const runs = value(x(i));
    if (runs <= 0) return;
    const machine = r.machines[0] ?? '';
    const type = catalog.buildings.get(machine);
    const machines = Math.ceil(runs - 1e-9);
    const clockSpeed = runs / machines;
    recipes.push({
      recipe: r.className,
      machine,
      runs,
      machines,
      clockSpeed,
      powerMW: machines * (type?.powerConsumption ?? 0) * clockSpeed ** (type?.powerConsumptionExponent ?? 1),
    });
    for (const p of rates[i]?.products ?? []) net.set(p.item, (net.get(p.item) ?? 0) + p.amount * runs);
    for (const p of rates[i]?.ingredients ?? []) net.set(p.item, (net.get(p.item) ?? 0) - p.amount * runs);
  });
  const rawUsed = raw
    .map((item, i) => ({ item, amount: value(s(i)) }))
    .filter((r) => r.amount > 0)
    .sort((a, b) => b.amount - a.amount);
  const surplus = [...net]
    .map(([item, amount]) => ({ item, amount: amount - (targets.get(item) ?? 0) }))
    .filter((a) => a.amount > 1e-6 && catalog.items.get(a.item)?.resource !== true)
    .sort((a, b) => b.amount - a.amount);
  return {
    recipes: recipes.sort((a, b) => b.runs - a.runs),
    raw: rawUsed,
    surplus,
    powerMW: recipes.reduce((sum, r) => sum + r.powerMW, 0),
    blocked: [],
  };
}
