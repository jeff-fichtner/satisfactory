import type { Catalog, Recipe, Schematic } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { planProduction } from '../build/goal.js';
import { unlocksOf, type Unlocks } from '../build/unlocks.js';
import type { RawSave } from '../save/parse.js';
import { progressionOf } from '../save/progression.js';
import { purchasedSchematics } from '../save/unlocks.js';
import type { World } from '../world/world.js';

/**
 * The shortest unlock path from where a run stands to a target: the HUB upgrades, milestones and
 * phase deliveries that unlock every recipe and building the target's production needs, with
 * their prerequisites, and nothing else, in an order where each comes after what it needs and,
 * among those ready, the one that unlocks making most of what the rest cost comes first.
 *
 * A target's production is worked out with standard recipes that take and make no fluids (the
 * builder lays no pipes), in machines, from resources mined by miners, laid out the builder's way:
 * belts, splitters and mergers, lifts for second ingredients, storage, poles, burners and
 * foundations.
 */

export type Target = { kind: 'phase'; phase: number } | { kind: 'part'; item: string; ratePerMin: number };

export interface UnlockStep {
  /** The schematic's class name, or the game phase's id for a phase delivery. */
  schematic: string;
  displayName: string;
  kind: 'HUB upgrade' | 'milestone' | 'phase delivery';
  tier: number;
  /** The recipes and buildings it unlocks that the target needs, or what it comes before. */
  why: string[];
  cost: ItemAmount[];
}

export interface UnlockPath {
  target: Target;
  steps: UnlockStep[];
  /** What cannot be reached, and why. */
  blocked: string[];
}

/** Recipes the game gives every run at the start: those of its free Tier 0 schematics, such as Starting Blueprints. */
export function startingRecipes(catalog: Catalog): Set<string> {
  return new Set(
    [...catalog.schematics.values()]
      .filter((s) => s.type === 'custom' && s.tier === 0 && s.cost.length === 0)
      .flatMap((s) => s.unlocksRecipes),
  );
}

/** Buildings every production layout of the builder stands on, beside its machines. */
const layoutBuildings = [
  'Build_ConveyorBeltMk1_C',
  'Build_ConveyorAttachmentSplitter_C',
  'Build_ConveyorAttachmentMerger_C',
  'Build_StorageContainerMk1_C',
  'Build_PowerPoleMk1_C',
  'Build_GeneratorBiomass_Automated_C',
  'Build_Foundation_8x4_01_C',
];
const liftClass = 'Build_ConveyorLiftMk1_C';
const minerClass = 'Build_MinerMk1_C';

const isFluid = (catalog: Catalog, item: string): boolean => {
  const form = catalog.items.get(item)?.form;
  return form !== undefined && form !== 'solid';
};

/** Recipes the target may use: standard, made in a machine, taking and making no fluids. */
function plain(catalog: Catalog): Unlocks {
  const ok = (r: Recipe | undefined): boolean =>
    r !== undefined &&
    !r.isAlternate &&
    r.machines.length > 0 &&
    ![...r.ingredients, ...r.products].some((a) => isFluid(catalog, a.item));
  return {
    recipes: new Set([...catalog.recipes.values()].filter(ok).map((r) => r.className)),
    building: () => true,
    recipe: (className) => ok(catalog.recipes.get(className)),
  };
}

/** The items and rates a target asks for. */
function wanted(target: Target, world: World): ItemAmount[] | string {
  if (target.kind === 'part') return [{ item: target.item, amount: target.ratePerMin }];
  const phase = world.phase(target.phase);
  if (phase === undefined || phase.items.length === 0)
    return `phase ${String(target.phase)} has nothing to deliver`;
  return phase.items;
}

export function unlockPath(save: RawSave, catalog: Catalog, world: World, given?: Target): UnlockPath {
  const progress = progressionOf(save, catalog, world);
  const target: Target = given ?? { kind: 'phase', phase: progress.next?.phase ?? progress.phase + 1 };
  const blocked: string[] = [];
  const asked = wanted(target, world);
  if (typeof asked === 'string') return { target, steps: [], blocked: [asked] };

  // What the target's production needs: its recipes, its machines, miners for what it mines, and
  // the layout's own buildings.
  const recipes = new Set<string>();
  const buildings = new Set<string>(layoutBuildings);
  const resources = new Set(world.nodes.map((n) => n.resource));
  for (const { item, amount } of asked) {
    const plan = planProduction(catalog, plain(catalog), {
      item,
      ratePerMin: Math.max(amount, 1),
      resources,
    });
    blocked.push(...plan.refusals);
    for (const stage of plan.stages) {
      recipes.add(stage.recipe.className);
      buildings.add(stage.machine);
      const recipe = catalog.recipes.get(stage.recipe.className);
      if ((recipe?.ingredients.length ?? 0) > 1) buildings.add(liftClass);
    }
    for (const raw of plan.raw) {
      const made =
        !resources.has(raw.item) &&
        catalog.recipesProducing(raw.item).some((r) => r.machines.length > 0 && !r.isAlternate);
      if (isFluid(catalog, raw.item))
        blocked.push(`${catalog.displayName(raw.item)} is a fluid, and the builder lays no pipes.`);
      else if (made)
        blocked.push(
          `${catalog.displayName(raw.item)} is made only with fluids, and the builder lays no pipes.`,
        );
      else buildings.add(minerClass);
    }
    if (plan.stages.length === 0 && plan.raw.length === 0 && plan.refusals.length === 0)
      blocked.push(`nothing the builder can lay out makes ${catalog.displayName(item)}.`);
  }
  const needs = new Map<string, string>();
  for (const r of recipes) needs.set(r, catalog.displayName(r));
  for (const b of buildings) {
    const r = catalog.buildings.get(b)?.buildRecipe;
    if (r !== null && r !== undefined) needs.set(r, catalog.displayName(b));
  }

  // The schematic for each need not yet unlocked: a HUB upgrade or milestone over MAM research,
  // the lowest tier, then the cheapest. What the game gives every run at the start (free Tier 0
  // schematics, such as Starting Blueprints) counts as unlocked.
  const inSave = unlocksOf(save, catalog);
  const atStart = startingRecipes(catalog);
  const unlocked = { recipe: (r: string): boolean => inSave.recipe(r) || atStart.has(r) };
  const bought = new Set(purchasedSchematics(save));
  const kinds: Schematic['type'][] = ['tutorial', 'milestone', 'mam'];
  const total = (s: Schematic): number => s.cost.reduce((sum, c) => sum + c.amount, 0);
  const chosen = new Map<string, Set<string>>();
  for (const [recipe, label] of needs) {
    if (unlocked.recipe(recipe)) continue;
    const candidates = [...catalog.schematics.values()]
      .filter((s) => kinds.includes(s.type) && s.unlocksRecipes.includes(recipe))
      .sort(
        (a, b) => kinds.indexOf(a.type) - kinds.indexOf(b.type) || a.tier - b.tier || total(a) - total(b),
      );
    const pick = candidates[0];
    if (pick === undefined) {
      blocked.push(`nothing the HUB or the MAM unlocks gives ${label}.`);
      continue;
    }
    chosen.set(pick.className, (chosen.get(pick.className) ?? new Set()).add(label));
  }

  // Their prerequisites, and the HUB upgrades before any milestone beyond Tier 0.
  const queue = [...chosen.keys()];
  const before = (name: string, after: string): void => {
    if (bought.has(name)) return;
    if (!chosen.has(name)) queue.push(name);
    chosen.set(name, (chosen.get(name) ?? new Set()).add(`needed before ${catalog.displayName(after)}`));
  };
  while (queue.length > 0) {
    const name = queue.pop() ?? '';
    const s = catalog.schematics.get(name);
    if (s === undefined) continue;
    for (const d of s.dependencies) before(d, name);
    if (s.type === 'milestone' && s.tier > 0) {
      for (const hub of catalog.schematics.values()) if (hub.type === 'tutorial') before(hub.className, name);
    }
  }

  // Phase deliveries for milestones beyond the tiers open now.
  const steps: UnlockStep[] = [...chosen].map(([name, why]) => {
    const s = catalog.schematics.get(name);
    return {
      schematic: name,
      displayName: s?.displayName ?? name,
      kind: s?.type === 'tutorial' ? 'HUB upgrade' : 'milestone',
      tier: s?.tier ?? 0,
      why: [...why],
      cost: s?.cost ?? [],
    };
  });
  const highest = Math.max(0, ...steps.map((s) => s.tier));
  const openNow = world.phase(progress.phase)?.lastTier ?? 0;
  for (let phase = progress.phase + 1, open = openNow; open < highest; phase++) {
    const p = world.phase(phase);
    if (p === undefined) break;
    steps.push({
      schematic: p.id,
      displayName: `Space elevator phase ${String(phase)}`,
      kind: 'phase delivery',
      tier: open,
      why: [`opens tiers up to ${String(p.lastTier ?? open)}`],
      cost: p.items,
    });
    open = p.lastTier ?? open;
  }
  return { target, steps: order(steps, catalog), blocked };
}

/**
 * Each step after what it needs: its prerequisites, the HUB upgrades before milestones beyond
 * Tier 0, a phase delivery before the milestones of the tiers it opens; among those ready, first
 * one that unlocks what the builder lays every line with (nothing is made without it), then the
 * one unlocking the making of most of what the rest cost, then the lower tier, then the cheaper.
 */
function order(steps: UnlockStep[], catalog: Catalog): UnlockStep[] {
  const inPath = new Set(steps.map((s) => s.schematic));
  const needsFirst = (s: UnlockStep, placed: Set<string>): boolean => {
    if (s.kind === 'phase delivery') {
      // After every step in the tiers already open, and every earlier delivery.
      return steps.every(
        (o) =>
          o === s ||
          o.tier > s.tier ||
          (o.kind === 'phase delivery' && o.tier >= s.tier) ||
          placed.has(o.schematic),
      );
    }
    const schematic = catalog.schematics.get(s.schematic);
    const deps = (schematic?.dependencies ?? []).filter((d) => inPath.has(d));
    const hub =
      s.kind === 'milestone' && s.tier > 0
        ? steps.filter((o) => o.kind === 'HUB upgrade').map((o) => o.schematic)
        : [];
    const phases = steps
      .filter((o) => o.kind === 'phase delivery' && s.kind === 'milestone' && s.tier > o.tier)
      .map((o) => o.schematic);
    return [...deps, ...hub, ...phases].every((d) => placed.has(d));
  };
  const makes = (s: UnlockStep): Set<string> => {
    const schematic = catalog.schematics.get(s.schematic);
    return new Set(
      (schematic?.unlocksRecipes ?? []).flatMap((r) =>
        (catalog.recipes.get(r)?.products ?? []).map((p) => p.item),
      ),
    );
  };
  const layRecipes = new Set(
    [...layoutBuildings, liftClass, minerClass].flatMap((b) => {
      const r = catalog.buildings.get(b)?.buildRecipe;
      return r === null || r === undefined ? [] : [r];
    }),
  );
  const lays = (s: UnlockStep): boolean =>
    (catalog.schematics.get(s.schematic)?.unlocksRecipes ?? []).some((r) => layRecipes.has(r));
  const placed = new Set<string>();
  const ordered: UnlockStep[] = [];
  const left = [...steps];
  while (left.length > 0) {
    const ready = left.filter((s) => needsFirst(s, placed));
    const pool = ready.length > 0 ? ready : left;
    const score = (s: UnlockStep): number => {
      const items = makes(s);
      return left
        .filter((o) => o !== s)
        .flatMap((o) => o.cost)
        .filter((c) => items.has(c.item))
        .reduce((sum, c) => sum + c.amount, 0);
    };
    const total = (s: UnlockStep): number => s.cost.reduce((sum, c) => sum + c.amount, 0);
    const next = [...pool].sort(
      (a, b) =>
        Number(lays(b)) - Number(lays(a)) || score(b) - score(a) || a.tier - b.tier || total(a) - total(b),
    )[0];
    if (next === undefined) break;
    left.splice(left.indexOf(next), 1);
    placed.add(next.schematic);
    ordered.push(next);
  }
  return ordered;
}
