import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { Piece } from '../build/floors.js';
import { planProduction } from '../build/goal.js';
import type {
  BankRequest,
  ClockRequest,
  LinkRequest,
  PlacementRequest,
  PowerRequest,
  RowRequest,
} from '../build/layout.js';
import type { Unlocks } from '../build/unlocks.js';
import type { RawSave } from '../save/parse.js';
import type { World } from '../world/world.js';
import { baseOf, freeNodes, groupNodes, type NodeChoice, type NodeGroup } from './nodes.js';
import { partsOf, type PartStatus } from './parts.js';
import { unlockPath, type Target, type UnlockStep } from './path.js';
import { planSite, type StarterLine } from './sites.js';
import { standingOutposts, standingSites, type StandingSite } from './standing.js';

/**
 * The next step of a run as one build: the unlock path's next step (or, when nothing is left to
 * unlock, the target phase's delivery), the parts it still needs made, and for each resource
 * those parts come from, a site making them at the rate that finishes in the time given: a
 * standing site with ore to spare grows when it gives at least what a new one would, otherwise a
 * new site stands at the nearest free node or group of nodes. Parts nothing unlocked can make yet
 * are listed for the craft bench. Standing outposts gain what they lack and is now unlocked.
 * Nothing is built until miners are unlocked. The plan starts from the save as it stands, what
 * the user built by hand included.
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
  /** The standing miner whose site this extends, when it extends one. */
  extends: string | null;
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
  /** Standing outposts that gain pieces, or why one cannot. */
  outposts: { node: string; miner: string; gains: string[]; note: string | null }[];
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
    clocks: ClockRequest[];
  } | null;
  notes: string[];
  refusals: string[];
}

const minerClass = 'Build_MinerMk1_C';

/** The best miner unlocked that the world data has parts for. */
function bestMiner(world: World, unlocks: Unlocks): string {
  return (
    ['Build_MinerMk3_C', 'Build_MinerMk2_C'].find(
      (c) => unlocks.building(c) && world.buildable(c) !== undefined,
    ) ?? minerClass
  );
}

/** The fastest belt mark unlocked whose belt and lift the world data has parts for. */
function bestBelt(world: World, unlocks: Unlocks): number {
  return (
    [6, 5, 4, 3, 2].find((n) =>
      [`Build_ConveyorBeltMk${String(n)}_C`, `Build_ConveyorLiftMk${String(n)}_C`].every(
        (c) => unlocks.building(c) && world.buildable(c) !== undefined,
      ),
    ) ?? 1
  );
}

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
    outposts: [],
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
    clocks: [],
  };
  const reach = options.reachMetres ?? 300;
  const standing = standingSites(save, catalog, world, base, reach);
  const miner = bestMiner(world, unlocks);
  const mark = bestBelt(world, unlocks);
  const spare = (s: StandingSite): number => s.mostPerMin - s.givesPerMin;
  for (const [resource, parts] of byResource) {
    const nodes = freeNodes(save, world, resource, base, reach);
    const groups = groupNodes(nodes, options.groupMetres ?? 40);
    const group = groups.find((g) => g.nodes.some((n) => n.id === nodes[0]?.id));
    // A standing site with ore to spare grows when it gives at least what a new site would.
    const wanted = parts.reduce((s, p) => s + oreFor(catalog, unlocks, resources, resource, p), 0);
    const grows = standing
      .filter((s) => s.resource === resource && s.intake !== null && spare(s) > 1e-6)
      .sort((a, b) => spare(b) - spare(a))[0];
    const fresh = group?.nodes.find((n) => n.resource === resource);
    const freshSupply = fresh === undefined ? 0 : minerSupply(catalog, miner, mark, fresh.purity);
    const extending =
      grows !== undefined && (fresh === undefined || spare(grows) >= Math.min(wanted, freshSupply) - 1e-9)
        ? grows
        : undefined;
    if (extending === undefined && group === undefined) {
      plan.notes.push(
        `${catalog.displayName(resource)}: no free node within ${String(reach)} m of the ${base.from === 'HUB' ? 'HUB' : 'player'}; give a longer reach to plan a site farther out.`,
      );
      continue;
    }
    const at = extending?.node;
    const siteGroup: NodeGroup =
      at === undefined || extending === undefined
        ? (group as NodeGroup)
        : {
            nodes: [
              {
                id: at.id,
                resource,
                purity: at.purity,
                position: at.position,
                distance: Math.hypot(at.position.x - base.position.x, at.position.y - base.position.y) / 100,
              },
            ],
            resources: [resource],
          };
    const ref = `${catalog.displayName(resource).toLowerCase()} site`;
    const site = planSite(
      { ref, group: siteGroup, resource, parts, base, minerClass: miner, mark, standing: extending },
      { catalog, world, unlocks },
    );
    plan.refusals.push(...site.refusals);
    plan.sites.push({
      ref,
      resource,
      extends: site.extends,
      nodes: siteGroup.nodes.map((n) => n.id),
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
    request.clocks.push(...site.clocks);
    if (site.power !== null) request.power.push(site.power);
  }

  // Standing outposts gain what they lack and is unlocked now.
  for (const outpost of standingOutposts(save, catalog, world, unlocks, base, reach)) {
    if (outpost.gains.length === 0 && outpost.note === null) continue;
    plan.outposts.push({
      node: outpost.node,
      miner: outpost.miner.slice(outpost.miner.lastIndexOf('.') + 1),
      gains: outpost.gains,
      note: outpost.note,
    });
    request.structures.push(...outpost.structures);
  }
  if (request.placements.length > 0 || request.structures.length > 0 || request.clocks.length > 0)
    plan.request = request;
  return plan;
}

/** Ore a minute a part at a rate takes of one resource. */
function oreFor(
  catalog: Catalog,
  unlocks: Unlocks,
  resources: Set<string>,
  resource: string,
  part: ItemAmount,
): number {
  return planProduction(catalog, unlocks, { item: part.item, ratePerMin: part.amount, resources })
    .raw.filter((r) => r.item === resource)
    .reduce((s, r) => s + r.amount, 0);
}

/** Ore a minute a new miner gives on a node of a purity, as far as its belt carries. */
function minerSupply(catalog: Catalog, miner: string, mark: number, purity: NodeChoice['purity']): number {
  const extractor = catalog.buildings.get(miner)?.extractor;
  const belt = catalog.buildings.get(`Build_ConveyorBeltMk${String(mark)}_C`)?.beltItemsPerMinute ?? 0;
  if (extractor === null || extractor === undefined) return 0;
  const factor = { impure: 0.5, normal: 1, pure: 2 }[purity];
  return Math.min((extractor.itemsPerCycle / extractor.cycleSeconds) * 60 * factor, belt);
}
