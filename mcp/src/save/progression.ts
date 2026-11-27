import type { Catalog, Schematic, SchematicType } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { World } from '../world/world.js';
import type { RawSave } from './parse.js';
import { refPath } from './props.js';
import { elevatorDeliveries, purchasedSchematics } from './unlocks.js';

/**
 * Where a run stands: its space elevator phase and what the next one needs against what is
 * delivered, the milestone tiers open, and every schematic unlocked; and what is still locked,
 * with its cost, what it unlocks and what must come first. The phase is the game phase manager's
 * current phase; each phase's cost and the last tier it opens come from the world data.
 */

export interface PhaseItem {
  item: string;
  required: number;
  delivered: number;
  remaining: number;
}

export interface Progression {
  /** The space elevator phase reached (0 before the first delivery). */
  phase: number;
  /** The last milestone tier open at this phase. */
  tiersOpen: number;
  /** The next phase and what it needs, or null when the last phase is delivered. */
  next: { phase: number; items: PhaseItem[] } | null;
  complete: boolean;
  /** Schematics unlocked, by class name: milestones (with the HUB upgrades), MAM research, alternate recipes. */
  unlocked: { milestones: string[]; research: string[]; alternates: string[] };
}

/** The kinds of schematic progression lists, and which group each falls in. */
const groups: Partial<Record<SchematicType, 'milestones' | 'research' | 'alternates'>> = {
  tutorial: 'milestones',
  milestone: 'milestones',
  mam: 'research',
  alternate: 'alternates',
};

export class ProgressionError extends Error {
  override name = 'ProgressionError';
}

/** The save's current phase, from its game phase manager. */
function currentPhase(save: RawSave, world: World): number {
  const manager = save.byClass('BP_GamePhaseManager_C')[0];
  const path = manager === undefined ? undefined : refPath(manager, 'mCurrentGamePhase');
  if (path === undefined) throw new ProgressionError('the save has no current game phase');
  const id = path.slice(path.lastIndexOf('.') + 1);
  const phase = world.phases.find((p) => p.id === id);
  if (phase === undefined) throw new ProgressionError(`the world data has no game phase ${id}`);
  return phase.phase;
}

/** The HUB upgrades (Tier 0) not yet done; milestone tiers beyond 0 open once they all are. */
function hubUpgradesLeft(catalog: Catalog, bought: Set<string>): string[] {
  return [...catalog.schematics.values()]
    .filter((s) => s.type === 'tutorial' && !bought.has(s.className))
    .map((s) => s.className);
}

export function progressionOf(save: RawSave, catalog: Catalog, world: World): Progression {
  const phase = currentPhase(save, world);
  const hubDone = hubUpgradesLeft(catalog, new Set(purchasedSchematics(save))).length === 0;
  const tiersOpen = hubDone ? (world.phase(phase)?.lastTier ?? 0) : 0;
  const following = world.phase(phase + 1);
  const delivered = new Map(elevatorDeliveries(save).map((d) => [d.item, d.amount]));
  const next =
    following === undefined || following.items.length === 0
      ? null
      : {
          phase: following.phase,
          items: following.items.map(({ item, amount }) => {
            const held = Math.min(delivered.get(item) ?? 0, amount);
            return { item, required: amount, delivered: held, remaining: amount - held };
          }),
        };
  const unlocked: Progression['unlocked'] = { milestones: [], research: [], alternates: [] };
  for (const name of purchasedSchematics(save)) {
    const type = catalog.schematics.get(name)?.type;
    const group = type === undefined ? undefined : groups[type];
    if (group !== undefined) unlocked[group].push(name);
  }
  return { phase, tiersOpen, next, complete: next === null, unlocked };
}

export interface LockedSchematic {
  className: string;
  displayName: string;
  type: SchematicType;
  tier: number;
  cost: ItemAmount[];
  /** Recipes and buildings it unlocks, by class name. */
  unlocks: { recipes: string[]; buildings: string[] };
  /** Schematics that must be unlocked first, by class name, and which of them still are not. */
  prerequisites: string[];
  missing: string[];
  /** Where it is unlocked: milestones at the HUB, research at the MAM, alternates from hard drives researched at the MAM. */
  via: 'HUB' | 'MAM' | 'hard drive';
  /**
   * Whether it can be unlocked now: nothing it needs is missing, and for a milestone its tier is
   * open, for research the MAM is unlocked. An alternate recipe is never: a hard drive offers it.
   */
  available: boolean;
}

/** Every milestone, MAM research and alternate recipe the save has not unlocked, of the given kinds. */
export function lockedSchematics(
  save: RawSave,
  catalog: Catalog,
  world: World,
  kinds: ('milestones' | 'research' | 'alternates')[] = ['milestones', 'research', 'alternates'],
): LockedSchematic[] {
  const { tiersOpen } = progressionOf(save, catalog, world);
  const bought = new Set(purchasedSchematics(save));
  const hubLeft = hubUpgradesLeft(catalog, bought);
  const buildingsBy = new Map<string, string>();
  for (const b of catalog.buildings.values())
    if (b.buildRecipe !== null) buildingsBy.set(b.buildRecipe, b.className);
  const wanted = (s: Schematic): boolean => {
    const group = groups[s.type];
    return group !== undefined && kinds.includes(group);
  };
  const mamRecipe = catalog.buildings.get('Build_Mam_C')?.buildRecipe;
  const mamOpen = [...bought].some(
    (b) => mamRecipe != null && catalog.schematics.get(b)?.unlocksRecipes.includes(mamRecipe),
  );
  return [...catalog.schematics.values()]
    .filter((s) => wanted(s) && !bought.has(s.className))
    .map((s) => {
      const afterHub = s.type === 'milestone' && s.tier > 0 ? hubLeft : [];
      const missing = [...s.dependencies.filter((d) => !bought.has(d)), ...afterHub];
      const group = groups[s.type];
      const via = group === 'milestones' ? 'HUB' : group === 'research' ? 'MAM' : 'hard drive';
      const open = via === 'HUB' ? s.tier <= tiersOpen : via === 'MAM' && mamOpen;
      return {
        className: s.className,
        displayName: s.displayName,
        type: s.type,
        tier: s.tier,
        cost: s.cost,
        unlocks: {
          recipes: s.unlocksRecipes.filter((r) => !buildingsBy.has(r)),
          buildings: s.unlocksRecipes.flatMap((r) => {
            const building = buildingsBy.get(r);
            return building === undefined ? [] : [building];
          }),
        },
        prerequisites: s.dependencies,
        missing,
        via,
        available: open && missing.length === 0,
      } satisfies LockedSchematic;
    })
    .sort(
      (a, b) =>
        Number(b.available) - Number(a.available) ||
        a.tier - b.tier ||
        a.displayName.localeCompare(b.displayName),
    );
}
