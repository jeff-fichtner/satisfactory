import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { Piece } from '../build/floors.js';
import { layOutGoal, planProduction } from '../build/goal.js';
import {
  fuelPerMinute,
  type BankRequest,
  type ClockRequest,
  type LinkRequest,
  type PlacementRequest,
  type PowerRequest,
  type RowRequest,
} from '../build/layout.js';
import { footprint } from '../build/geometry.js';
import { bankSpacing } from '../build/rows.js';
import type { Unlocks } from '../build/unlocks.js';
import type { World } from '../world/world.js';
import type { Base, NodeGroup } from './nodes.js';
import { planOutpost, type OutpostPlan } from './outposts.js';
import type { StandingSite } from './standing.js';

/**
 * A site: an outpost for a node group, with the production that uses its resource beside it.
 * The production stands east of the outpost (south when the base lies mostly south), on the
 * outpost's floor height, each part's line a goal tree of rows ending in its own storage
 * container, the trees stacked north to south. The miner's belt enters an intake: a line of
 * splitters along the production's west edge, one level with each raw feed of the trees, each
 * feeding its row straight. A bank of biomass burners east of the trees, fed from one storage
 * container the user fills, powers the site, the outpost's miner included; the site's south side
 * stays open, so it grows south.
 *
 * A standing site with ore to spare grows that way: new lines south of everything it holds, its
 * intake running on from its last splitter, its miner turned up to what they use, and burners
 * added to the end of its bank when its grid falls short, strung to its grid from its nearest
 * pole with a wire free.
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
  /** A standing site to extend instead of building an outpost. */
  standing?: StandingSite | undefined;
}

export interface StarterLine {
  item: string;
  ratePerMin: number;
  rows: string[];
  container: string;
}

export interface SitePlan {
  ref: string;
  /** The standing miner whose site this extends, when it extends one. */
  extends: string | null;
  outpost: OutpostPlan;
  placements: PlacementRequest[];
  structures: Piece[];
  rows: RowRequest[];
  banks: BankRequest[];
  links: LinkRequest[];
  power: PowerRequest | null;
  /** Standing miners turned up. */
  clocks: ClockRequest[];
  lines: StarterLine[];
  burners: number;
  fuelPerHour: ItemAmount[];
  /** What the site leaves for later, and why. */
  notes: string[];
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
  const standing = request.standing;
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
  const outpost: OutpostPlan =
    standing === undefined
      ? planOutpost(
          {
            ref: `${request.ref} outpost`,
            group: request.group,
            resources: [request.resource],
            toward,
            minerClass: request.minerClass,
          },
          ctx,
        )
      : {
          ref: `${request.ref} outpost`,
          placements: [],
          structures: [],
          exits: [{ resource: request.resource, miner: shortName(standing.miner), side: standing.side }],
          floorTop: null,
          gainsLater: [],
          refusals: [],
        };
  const plan: SitePlan = {
    ref: request.ref,
    extends: standing === undefined ? null : shortName(standing.miner),
    outpost,
    placements: [...outpost.placements],
    structures: [...outpost.structures],
    rows: [],
    banks: [],
    links: [],
    power: null,
    clocks: [],
    lines: [],
    burners: 0,
    fuelPerHour: [],
    notes: [],
    refusals: [...outpost.refusals],
  };
  const minerRef = outpost.exits[0]?.miner;
  const node = request.group.nodes.find((n) => n.resource === request.resource);
  if (minerRef === undefined || node === undefined) return plan;
  if (standing !== undefined && standing.intake === null) {
    plan.refusals.push(`${request.ref}: new lines cannot join the intake of ${shortName(standing.miner)}.`);
    return plan;
  }

  // Where the production starts: past the outpost's floor (or its miner) on the exit side; a
  // standing site's new lines start south of everything it holds, on its intake's line.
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
  // The production stands at the floor's height, or at the base's ground when the base is near and higher.
  const baseNear = Math.hypot(request.base.position.x - centre.x, request.base.position.y - centre.y) < 10000;
  const floorTop = outpost.floorTop ?? node.position.z;
  const minerOut = south
    ? { x: m(node.position.x), y: m(node.position.y) + 8 }
    : { x: m(node.position.x) + 8, y: m(node.position.y) };
  let top: number;
  let intakeX: number;
  let y: number;
  if (standing?.intake != null) {
    top = m(standing.intake.position.z) - 1;
    intakeX = m(standing.intake.position.x);
    y = m(standing.box.max.y) + between;
  } else {
    top = m(baseNear ? Math.max(floorTop, request.base.position.z) : floorTop);
    intakeX = south ? minerOut.x : m(edge((p) => p.x, Math.max, node.position.x + 1300)) + intakeGap;
    y = south ? m(edge((p) => p.y, Math.max, node.position.y + 1300)) + intakeGap : minerOut.y + 4;
  }
  const y0 = y;
  const x0 = intakeX + treeGap;
  let east = x0;

  // Each part's line, stacked north to south.
  const resources = new Set(world.nodes.map((n) => n.resource));
  // Before splitters are unlocked, one miner feeds one line of single machines.
  const direct = standing === undefined && !unlocks.building(splitterClass);
  const feeds: { y: number; z: number; splitter: string; port: string }[] = [];
  const minerType = catalog.buildings.get(standing?.minerClass ?? request.minerClass);
  let drawMW = standing === undefined ? (minerType?.powerConsumption ?? 0) : 0;

  // One miner and one belt carry so much ore (a standing miner, what it has to spare): the lines
  // are scaled to it, and the miner turned to what they use.
  const extractor = minerType?.extractor;
  const purity = { impure: 0.5, normal: 1, pure: 2 }[node.purity];
  const minerRate =
    extractor === null || extractor === undefined
      ? 0
      : (extractor.itemsPerCycle / extractor.cycleSeconds) * 60 * purity;
  const beltRate =
    catalog.buildings.get(`Build_ConveyorBeltMk${String(request.mark)}_C`)?.beltItemsPerMinute ?? 0;
  const supply =
    standing === undefined
      ? Math.min(minerRate, beltRate)
      : Math.max(0, standing.mostPerMin - standing.givesPerMin);
  const oreFor = (item: string, rate: number): number =>
    planProduction(catalog, unlocks, { item, ratePerMin: rate, resources })
      .raw.filter((r) => r.item === request.resource)
      .reduce((s, r) => s + r.amount, 0);
  const wanted = request.parts.reduce((s, p) => s + oreFor(p.item, p.amount), 0);
  const scale = !direct && wanted > supply && wanted > 0 ? supply / wanted : 1;
  if (scale < 1) {
    const carry =
      standing === undefined
        ? `one miner and its belt carry ${String(Math.round(supply))} a minute`
        : `the miner on ${shortName(standing.node.id)} has ${String(Math.round(supply * 100) / 100)} a minute to spare`;
    plan.notes.push(
      `${catalog.displayName(request.resource)}: ${carry}, so the lines make ${String(Math.round(scale * 100))}% of what the step wants and it takes about ${String(Math.round((1 / scale) * 10) / 10)} times as long.`,
    );
  }
  for (const wantedPart of request.parts) {
    const part = { item: wantedPart.item, amount: wantedPart.amount * scale };
    if (direct && plan.lines.length > 0) {
      plan.notes.push(
        `${catalog.displayName(part.item)}: one miner feeds one line until splitters are unlocked (Logistics); make it at the craft bench until then.`,
      );
      continue;
    }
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
      { floor: false, mark: request.mark, prefix, direct },
    );
    if (trial.refusals.length > 0) {
      plan.refusals.push(...trial.refusals.map((r) => `${request.ref}: ${r}`));
      continue;
    }
    const origin = { x: x0 - trial.extent.west, y: y - trial.extent.north, z: top };
    const line = layOutGoal(production, catalog, world, origin, {
      floor: false,
      mark: request.mark,
      prefix,
      direct,
    });
    plan.rows.push(...line.rows);
    plan.placements.push(...line.placements);
    plan.links.push(...line.links);
    for (const f of line.rawFeeds)
      feeds.push({ y: origin.y + f.at.y, z: top + f.at.z, splitter: f.splitter, port: f.port });
    plan.lines.push({
      item: part.item,
      ratePerMin: line.ratePerMin,
      rows: line.rows.map((r) => r.ref),
      container: `${prefix}output box`,
    });
    for (const r of line.rows) {
      const type = catalog.buildings.get(r.type);
      const clock = (r.clockPercent ?? 100) / 100;
      drawMW += (type?.powerConsumption ?? 0) * r.count * clock ** (type?.powerConsumptionExponent ?? 1);
    }
    if (line.ratePerMin < part.amount - 1e-9)
      plan.notes.push(
        `${catalog.displayName(part.item)}: one machine a stage makes ${String(Math.round(line.ratePerMin * 100) / 100)} a minute of the ${String(Math.round(part.amount * 100) / 100)} wanted, until splitters are unlocked.`,
      );
    east = Math.max(east, origin.x + trial.extent.east);
    y += trial.extent.south - trial.extent.north + between;
  }
  if (plan.lines.length === 0) return plan;
  const used = plan.lines.reduce((s, l) => s + oreFor(l.item, l.ratePerMin), 0);
  const clockOf = (ore: number): number => Math.round((ore / minerRate) * 100 * 10000) / 10000;
  if (standing !== undefined) {
    const to = Math.min(100, clockOf(standing.givesPerMin + used));
    plan.clocks.push({ building: shortName(standing.miner), percent: to });
    const exponent = minerType?.powerConsumptionExponent ?? 1;
    drawMW +=
      (minerType?.powerConsumption ?? 0) *
      ((to / 100) ** exponent - (standing.clockPercent / 100) ** exponent);
  } else {
    const miner = plan.placements.find((p) => p.ref === minerRef);
    if (miner !== undefined && minerRate > 0 && used < minerRate - 1e-9) miner.clockPercent = clockOf(used);
  }

  // The intake: a splitter level with each raw feed, the miner's belt (or the standing intake's
  // last splitter) entering the first; a direct line's one feed takes the miner's belt itself.
  feeds.sort((a, b) => a.y - b.y);
  const onlyFeed = feeds[0];
  if (direct && onlyFeed !== undefined) {
    plan.links.push({ from: minerRef, to: onlyFeed.splitter, toPort: onlyFeed.port, mark: request.mark });
  }
  if (!direct)
    feeds.forEach((feed, i) => {
      const ref = `${request.ref} intake ${String(i + 1)}`;
      plan.placements.push({ ref, type: splitterClass, at: { x: intakeX, y: feed.y, z: top + 1 }, yaw: 90 });
      plan.links.push({
        from: ref,
        to: feed.splitter,
        fromPort: 'Output3',
        toPort: feed.port,
        mark: request.mark,
      });
      const before =
        i > 0
          ? { from: `${request.ref} intake ${String(i)}`, fromPort: 'Output1' }
          : standing?.intake != null
            ? { from: shortName(standing.intake.splitter), fromPort: 'Output1' }
            : { from: minerRef, fromPort: undefined };
      plan.links.push({ ...before, to: ref, toPort: 'Input1', mark: request.mark });
    });

  const burner = catalog.buildings.get(burnerClass);
  const burnerMW = burner?.powerProduction ?? 30;
  const bank = `${request.ref} power`;
  const fuelBox = `${request.ref} fuel box`;
  const machines = plan.rows.flatMap((r) =>
    Array.from({ length: r.count }, (_, i) => `${r.ref} ${String(i + 1)}`),
  );

  // A standing site: burners added to the end of its bank when its grid falls short, the new
  // buildings strung to its grid from its nearest pole with a wire free.
  if (standing !== undefined) {
    const shortMW = standing.drawnMW + drawMW - standing.suppliedMW;
    const extra = Math.max(0, Math.ceil(shortMW / burnerMW - 1e-9));
    const generators = Array.from({ length: extra }, (_, i) => `${bank} ${String(i + 1)}`);
    const lastBank = standing.bank;
    if (extra > 0) {
      const type = lastBank === null ? undefined : world.buildable(lastBank.className);
      const box = type === undefined ? undefined : footprint(type);
      if (lastBank === null || box === undefined) {
        plan.refusals.push(
          `${request.ref}: its grid falls short by ${String(Math.round(shortMW * 10) / 10)} MW and has no bank of burners fed by belt to add to.`,
        );
        return plan;
      }
      plan.banks.push({
        ref: bank,
        type: lastBank.className,
        count: extra,
        at: {
          x: m(lastBank.lastBurner.x) + bankSpacing(box),
          y: m(lastBank.lastBurner.y),
          z: m(lastBank.lastBurner.z),
        },
        feed: shortName(lastBank.lastSplitter),
      });
    }
    const first = plan.placements.find((p) => p.ref === machines[0])?.at;
    const near = first !== undefined && 'x' in first ? { x: first.x * 100, y: first.y * 100 } : centre;
    const distance = (p: { position: { x: number; y: number } }): number =>
      Math.hypot(p.position.x - near.x, p.position.y - near.y);
    const pole = [...standing.poles].sort((a, b) => distance(a) - distance(b))[0];
    if (pole === undefined) {
      plan.refusals.push(
        `${request.ref}: the grid of ${shortName(standing.miner)} has no pole with a wire free.`,
      );
      return plan;
    }
    plan.burners = extra;
    plan.fuelPerHour = fuelPerMinute(
      catalog,
      lastBank?.className ?? burnerClass,
      Math.round(standing.suppliedMW / burnerMW) + extra,
    ).map((f) => ({ item: f.item, amount: f.perMinute * 60 }));
    plan.power = { from: shortName(pole.name), addGenerators: false, only: [...machines, ...generators] };
    return plan;
  }

  // Power: enough burners for the site, fed from a fuel box the user fills.
  const burners = Math.max(1, Math.ceil(drawMW / burnerMW - 1e-9));
  if (direct) {
    // Without splitters each burner has its own fuel box, just north of its fuel input.
    for (let i = 0; i < burners; i++) {
      const at = { x: x0 + 4 + i * 10, y: y + 22, z: top };
      const box = i === 0 ? fuelBox : `${fuelBox} ${String(i + 1)}`;
      plan.placements.push(
        { ref: `${bank} ${String(i + 1)}`, type: burnerClass, at, yaw: 180 },
        { ref: box, type: containerClass, at: { ...at, y: at.y - 14 }, yaw: 0 },
      );
      plan.links.push({ from: box, to: `${bank} ${String(i + 1)}`, mark: request.mark });
    }
  } else {
    // East of the trees, so the site's south side stays open for it to grow.
    const at = { x: east + 18, y: y0 + 8, z: top };
    plan.banks.push({ ref: bank, type: burnerClass, count: burners, at, feed: fuelBox });
    plan.placements.push({
      ref: fuelBox,
      type: containerClass,
      at: { x: at.x - 10, y: at.y - 6, z: top },
      yaw: 270,
    });
  }
  plan.burners = burners;
  plan.fuelPerHour = fuelPerMinute(catalog, burnerClass, burners).map((f) => ({
    item: f.item,
    amount: f.perMinute * 60,
  }));
  const generators = Array.from({ length: burners }, (_, i) => `${bank} ${String(i + 1)}`);
  plan.power = { from: `${bank} 1`, addGenerators: false, only: [minerRef, ...machines, ...generators] };
  return plan;
}

const shortName = (name: string): string => name.slice(name.lastIndexOf('.') + 1);
