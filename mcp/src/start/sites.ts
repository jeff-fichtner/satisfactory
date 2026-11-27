import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { Piece } from '../build/floors.js';
import { layOutGoal, planProduction } from '../build/goal.js';
import {
  fuelPerMinute,
  type BankRequest,
  type LinkRequest,
  type PlacementRequest,
  type PowerRequest,
  type RowRequest,
} from '../build/layout.js';
import type { Unlocks } from '../build/unlocks.js';
import type { World } from '../world/world.js';
import type { Base, NodeGroup } from './nodes.js';
import { planOutpost, type OutpostPlan } from './outposts.js';

/**
 * A site: an outpost for a node group, with the production that uses its resource beside it.
 * The production stands east of the outpost (south when the base lies mostly south), on the
 * outpost's floor height, each part's line a goal tree of rows ending in its own storage
 * container, the trees stacked north to south. The miner's belt enters an intake: a line of
 * splitters along the production's west edge, one level with each raw feed of the trees, each
 * feeding its row straight. A bank of biomass burners south of the trees, fed from one storage
 * container the user fills, powers the site, the outpost's miner included.
 */

export interface SiteRequest {
  ref: string;
  group: NodeGroup;
  resource: string;
  /** What the site makes, and how fast. */
  parts: ItemAmount[];
  base: Base;
  minerClass: string;
  mark: number;
}

export interface StarterLine {
  item: string;
  ratePerMin: number;
  rows: string[];
  container: string;
}

export interface SitePlan {
  ref: string;
  outpost: OutpostPlan;
  placements: PlacementRequest[];
  structures: Piece[];
  rows: RowRequest[];
  banks: BankRequest[];
  links: LinkRequest[];
  power: PowerRequest | null;
  lines: StarterLine[];
  burners: number;
  fuelPerHour: ItemAmount[];
  refusals: string[];
}

const burnerClass = 'Build_GeneratorBiomass_Automated_C';
const containerClass = 'Build_StorageContainerMk1_C';
const splitterClass = 'Build_ConveyorAttachmentSplitter_C';
/** Metres from the outpost's edge to the intake, from the intake to the trees, and between trees. */
const intakeGap = 6;
const treeGap = 6;
const between = 4;

export function planSite(
  request: SiteRequest,
  ctx: { catalog: Catalog; world: World; unlocks: Unlocks },
): SitePlan {
  const { catalog, world, unlocks } = ctx;
  const m = (cm: number): number => cm / 100;
  const centre = {
    x: request.group.nodes.reduce((s, n) => s + n.position.x, 0) / request.group.nodes.length,
    y: request.group.nodes.reduce((s, n) => s + n.position.y, 0) / request.group.nodes.length,
  };
  const dx = request.base.position.x - centre.x;
  const dy = request.base.position.y - centre.y;
  const south = Math.abs(dy) > Math.abs(dx) && dy > 0;
  const toward = south
    ? { x: centre.x, y: centre.y + 100000, z: 0 }
    : { x: centre.x + 100000, y: centre.y, z: 0 };
  const outpost = planOutpost(
    {
      ref: `${request.ref} outpost`,
      group: request.group,
      resources: [request.resource],
      toward,
      minerClass: request.minerClass,
    },
    ctx,
  );
  const plan: SitePlan = {
    ref: request.ref,
    outpost,
    placements: [...outpost.placements],
    structures: [...outpost.structures],
    rows: [],
    banks: [],
    links: [],
    power: null,
    lines: [],
    burners: 0,
    fuelPerHour: [],
    refusals: [...outpost.refusals],
  };
  const minerRef = outpost.exits[0]?.miner;
  const node = request.group.nodes.find((n) => n.resource === request.resource);
  if (minerRef === undefined || node === undefined) return plan;

  // Where the production starts: past the outpost's floor (or its miner) on the exit side.
  const floor = outpost.structures.filter(
    (p) => p.className.startsWith('Build_Foundation') && p.position.z < (outpost.floorTop ?? Infinity),
  );
  const edge = (
    pick: (p: { x: number; y: number }) => number,
    most: (...v: number[]) => number,
    fallback: number,
  ): number =>
    floor.length === 0
      ? fallback
      : most(...floor.map((p) => pick(p.position))) + Math.sign(most(1, -1)) * 400;
  const top = m(outpost.floorTop ?? node.position.z);
  const minerOut = south
    ? { x: m(node.position.x), y: m(node.position.y) + 8 }
    : { x: m(node.position.x) + 8, y: m(node.position.y) };
  const intakeX = south ? minerOut.x : m(edge((p) => p.x, Math.max, node.position.x + 1300)) + intakeGap;
  let y = south ? m(edge((p) => p.y, Math.max, node.position.y + 1300)) + intakeGap : minerOut.y + 4;
  const x0 = intakeX + treeGap;

  // Each part's line, stacked north to south.
  const resources = new Set(world.nodes.map((n) => n.resource));
  const feeds: { y: number; z: number; splitter: string }[] = [];
  let drawMW = catalog.buildings.get(request.minerClass)?.powerConsumption ?? 0;
  for (const part of request.parts) {
    const production = planProduction(catalog, unlocks, {
      item: part.item,
      ratePerMin: part.amount,
      resources,
    });
    if (production.refusals.length > 0) {
      plan.refusals.push(...production.refusals.map((r) => `${request.ref}: ${r}`));
      continue;
    }
    const foreign = production.raw.filter((r) => r.item !== request.resource);
    if (foreign.length > 0) {
      plan.refusals.push(
        `${request.ref}: ${catalog.displayName(part.item)} also needs ${foreign.map((f) => catalog.displayName(f.item)).join(', ')}, which this site does not mine.`,
      );
      continue;
    }
    const prefix = `${request.ref} ${catalog.displayName(part.item)}: `;
    const trial = layOutGoal(
      production,
      catalog,
      world,
      { x: 0, y: 0, z: top },
      { floor: false, mark: request.mark, prefix },
    );
    if (trial.refusals.length > 0) {
      plan.refusals.push(...trial.refusals.map((r) => `${request.ref}: ${r}`));
      continue;
    }
    const origin = { x: x0 - trial.extent.west, y: y - trial.extent.north, z: top };
    const line = layOutGoal(production, catalog, world, origin, { floor: false, mark: request.mark, prefix });
    plan.rows.push(...line.rows);
    plan.placements.push(...line.placements);
    plan.links.push(...line.links);
    for (const f of line.rawFeeds)
      feeds.push({ y: origin.y + f.at.y, z: top + f.at.z, splitter: f.splitter });
    plan.lines.push({
      item: part.item,
      ratePerMin: part.amount,
      rows: line.rows.map((r) => r.ref),
      container: `${prefix}output box`,
    });
    for (const s of production.stages) {
      const type = catalog.buildings.get(s.machine);
      drawMW +=
        (type?.powerConsumption ?? 0) * s.machines * s.clockSpeed ** (type?.powerConsumptionExponent ?? 1);
    }
    y += trial.extent.south - trial.extent.north + between;
  }
  if (plan.lines.length === 0) return plan;

  // The intake: a splitter level with each raw feed, the miner's belt entering the first.
  feeds.sort((a, b) => a.y - b.y);
  feeds.forEach((feed, i) => {
    const ref = `${request.ref} intake ${String(i + 1)}`;
    plan.placements.push({ ref, type: splitterClass, at: { x: intakeX, y: feed.y, z: top + 1 }, yaw: 90 });
    plan.links.push({
      from: ref,
      to: feed.splitter,
      fromPort: 'Output3',
      toPort: 'Input1',
      mark: request.mark,
    });
    if (i === 0) plan.links.push({ from: minerRef, to: ref, toPort: 'Input1', mark: request.mark });
    else
      plan.links.push({
        from: `${request.ref} intake ${String(i)}`,
        to: ref,
        fromPort: 'Output1',
        toPort: 'Input1',
        mark: request.mark,
      });
  });

  // Power: enough burners for the site, fed from a fuel box the user fills.
  const burner = catalog.buildings.get(burnerClass);
  const burners = Math.max(1, Math.ceil(drawMW / (burner?.powerProduction ?? 30) - 1e-9));
  const bank = `${request.ref} power`;
  const fuelBox = `${request.ref} fuel box`;
  plan.banks.push({
    ref: bank,
    type: burnerClass,
    count: burners,
    at: { x: x0 + 4, y: y + 10, z: top },
    feed: fuelBox,
  });
  plan.placements.push({ ref: fuelBox, type: containerClass, at: { x: x0 - 6, y: y + 4, z: top }, yaw: 270 });
  plan.burners = burners;
  plan.fuelPerHour = fuelPerMinute(catalog, burnerClass, burners).map((f) => ({
    item: f.item,
    amount: f.perMinute * 60,
  }));
  const machines = plan.rows.flatMap((r) =>
    Array.from({ length: r.count }, (_, i) => `${r.ref} ${String(i + 1)}`),
  );
  const generators = Array.from({ length: burners }, (_, i) => `${bank} ${String(i + 1)}`);
  plan.power = { from: `${bank} 1`, addGenerators: false, only: [minerRef, ...machines, ...generators] };
  return plan;
}
