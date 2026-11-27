import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { Piece } from '../build/floors.js';
import { planProduction } from '../build/goal.js';
import type {
  BankRequest,
  LinkRequest,
  PlacementRequest,
  PowerRequest,
  RowRequest,
} from '../build/layout.js';
import type { Unlocks } from '../build/unlocks.js';
import type { RawSave } from '../save/parse.js';
import type { World } from '../world/world.js';
import { baseOf, freeNodes, groupNodes } from './nodes.js';
import { partsOf, type PartStatus } from './parts.js';
import { unlockPath, type Target, type UnlockStep } from './path.js';
import { planSite, type StarterLine } from './sites.js';

/**
 * The next step of a run as one build: the unlock path's next step (or, when nothing is left to
 * unlock, the target phase's delivery), the parts it still needs made, and for each resource
 * those parts come from, a site at the nearest free node or group of nodes making them at the
 * rate that finishes in the time given. Parts nothing unlocked can make yet are listed for the
 * craft bench. Nothing is built until miners are unlocked.
 */

export interface StepOptions {
  target?: Target | undefined;
  /** Minutes of play to finish the step in; default 60. */
  minutes?: number | undefined;
  /** How far from the base (metres) to look for nodes; default 300. */
  reachMetres?: number | undefined;
  /** How close (metres) nodes must lie to share an outpost; default 40. */
  groupMetres?: number | undefined;
}

export interface SiteSummary {
  ref: string;
  resource: string;
  nodes: string[];
  lines: StarterLine[];
  burners: number;
  fuelPerHour: ItemAmount[];
  gainsLater: string[];
  notes: string[];
}

export interface BootstrapPlan {
  target: Target;
  step: UnlockStep | null;
  parts: PartStatus[];
  sites: SiteSummary[];
  /** Parts to make at the craft bench, and how many. */
  craft: ItemAmount[];
  /** The build for the builder to plan, or null when there is nothing to build yet. */
  request: {
    placements: PlacementRequest[];
    structures: Piece[];
    rows: RowRequest[];
    banks: BankRequest[];
    links: LinkRequest[];
    power: PowerRequest[];
  } | null;
  notes: string[];
  refusals: string[];
}

const minerClass = 'Build_MinerMk1_C';

export function planNextStep(
  save: RawSave,
  catalog: Catalog,
  world: World,
  unlocks: Unlocks,
  options: StepOptions = {},
): BootstrapPlan {
  const minutes = options.minutes ?? 60;
  const path = unlockPath(save, catalog, world, options.target);
  const plan: BootstrapPlan = {
    target: path.target,
    step: null,
    parts: [],
    sites: [],
    craft: [],
    request: null,
    notes: [],
    refusals: [...path.blocked],
  };

  // The next step, or the target phase's own delivery once nothing is left to unlock.
  let step = path.steps[0];
  if (step === undefined && path.target.kind === 'phase') {
    const phase = world.phase(path.target.phase);
    if (phase !== undefined && phase.items.length > 0) {
      step = {
        schematic: phase.id,
        displayName: `Space elevator phase ${String(phase.phase)}`,
        kind: 'phase delivery',
        tier: 0,
        why: ['the target'],
        cost: phase.items,
      };
    }
  }
  if (step === undefined) {
    plan.notes.push('Nothing is left to unlock or deliver for the target.');
    return plan;
  }
  plan.step = step;
  plan.parts = partsOf({ ...path, steps: [step] }, save, catalog, world, minutes)[0]?.parts ?? [];

  const toMake = plan.parts.filter((p) => p.stillToMake > 0);
  plan.craft = toMake
    .filter((p) => p.how.kind === 'craft bench')
    .map((p) => ({ item: p.item, amount: Math.ceil(p.stillToMake) }));
  if (!unlocks.building(minerClass)) {
    plan.notes.push(
      `Nothing to build until ${catalog.displayName(minerClass)} is unlocked: make this step's parts at the craft bench.`,
    );
    return plan;
  }

  // Group what machines can make by the one resource each comes from.
  const resources = new Set(world.nodes.map((n) => n.resource));
  const byResource = new Map<string, ItemAmount[]>();
  for (const part of toMake.filter((p) => p.how.kind === 'machine')) {
    const rate = part.stillToMake / minutes;
    const production = planProduction(catalog, unlocks, { item: part.item, ratePerMin: rate, resources });
    const raws = [...new Set(production.raw.map((r) => r.item))];
    const raw = raws[0];
    if (production.refusals.length > 0 || raw === undefined || raws.length > 1) {
      plan.notes.push(
        `${catalog.displayName(part.item)}: comes from ${raws.map((r) => catalog.displayName(r)).join(' and ') || 'nothing a miner gives'}; make it at the craft bench for now.`,
      );
      plan.craft.push({ item: part.item, amount: Math.ceil(part.stillToMake) });
      continue;
    }
    byResource.set(raw, [...(byResource.get(raw) ?? []), { item: part.item, amount: rate }]);
  }

  const base = baseOf(save);
  if (base === undefined) {
    plan.refusals.push('the save has no HUB and no player to measure from.');
    return plan;
  }
  const request: NonNullable<BootstrapPlan['request']> = {
    placements: [],
    structures: [],
    rows: [],
    banks: [],
    links: [],
    power: [],
  };
  for (const [resource, parts] of byResource) {
    const nodes = freeNodes(save, world, resource, base, options.reachMetres ?? 300);
    const groups = groupNodes(nodes, options.groupMetres ?? 40);
    const group = groups.find((g) => g.nodes.some((n) => n.id === nodes[0]?.id));
    if (group === undefined) {
      plan.notes.push(
        `${catalog.displayName(resource)}: no free node within ${String(options.reachMetres ?? 300)} m of the ${base.from === 'HUB' ? 'HUB' : 'player'}; give a longer reach to plan a site farther out.`,
      );
      continue;
    }
    const ref = `${catalog.displayName(resource).toLowerCase()} site`;
    const site = planSite(
      { ref, group, resource, parts, base, minerClass, mark: 1 },
      { catalog, world, unlocks },
    );
    plan.refusals.push(...site.refusals);
    plan.sites.push({
      ref,
      resource,
      nodes: group.nodes.map((n) => n.id),
      lines: site.lines,
      burners: site.burners,
      fuelPerHour: site.fuelPerHour,
      gainsLater: site.outpost.gainsLater,
      notes: site.notes,
    });
    request.placements.push(...site.placements);
    request.structures.push(...site.structures);
    request.rows.push(...site.rows);
    request.banks.push(...site.banks);
    request.links.push(...site.links);
    if (site.power !== null) request.power.push(site.power);
  }
  if (request.placements.length > 0) plan.request = request;
  return plan;
}
