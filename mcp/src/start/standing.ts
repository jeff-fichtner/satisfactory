import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import type { Piece, Side } from '../build/floors.js';
import { boxAt, overlaps, placeBox, solidBoxes, type Box } from '../build/geometry.js';
import { existingBoxes } from '../build/layout.js';
import type { Quat, Vec3 } from '../build/props.js';
import { gridOf, gridPower, wiresOn } from '../build/power.js';
import type { Unlocks } from '../build/unlocks.js';
import { classOf, type RawSave } from '../save/parse.js';
import { float, refPath } from '../save/props.js';
import type { World } from '../world/world.js';
import type { Base, NodeChoice } from './nodes.js';
import { planOutpost } from './outposts.js';

/**
 * What already stands at a run's sites, read from the save. Each miner within reach of the base
 * is a standing site: the node it stands on, the ore it gives at its clock and the most it and
 * its belt could give, where new lines can join its intake (the last splitter on its belt, its
 * forward output free and the way south of it clear), how far its belts reach, and its grid: the
 * bank of burners fed by belt, what the grid supplies and draws, and its poles with a wire free.
 * Each miner's outpost gains what it lacks and is now unlocked (a floor, walls, a roof), unless
 * part of it was changed by hand or something stands where the new pieces would go.
 */

type Purity = 'impure' | 'normal' | 'pure';

interface Transformed {
  transform?: { translation: Vec3; rotation: Quat };
}

export interface StandingSite {
  resource: string;
  node: { id: string; purity: Purity; position: Vec3 };
  /** The miner's object name. */
  miner: string;
  minerClass: string;
  position: Vec3;
  /** The side its output faces. */
  side: Side;
  clockPercent: number;
  /** Ore a minute it gives at its clock, and the most it gives at 100% that its belt carries. */
  givesPerMin: number;
  mostPerMin: number;
  /** Where new lines join its intake, when they can. */
  intake: { splitter: string; position: Vec3 } | null;
  /** What its belts reach, and its burners and their fuel box (cm). */
  box: Box;
  /** Its burners standing in a bank fed by belt: how many, the last splitter of their supply line (its forward output free), the last burner's place. */
  bank: { className: string; count: number; lastSplitter: string; lastBurner: Vec3 } | null;
  suppliedMW: number;
  drawnMW: number;
  /** Poles on its grid with a wire free. */
  poles: { name: string; position: Vec3 }[];
}

export interface StandingOutpost {
  node: string;
  miner: string;
  /** What it gains now, in the order built: 'a floor', 'walls', 'a roof'. */
  gains: string[];
  structures: Piece[];
  /** Why it gains nothing, when something stops it. */
  note: string | null;
}

const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;
const splitterClass = 'Build_ConveyorAttachmentSplitter_C';
const containerClass = 'Build_StorageContainerMk1_C';
/** Burners further than this from the miner are not its site's. */
const bankReach = 15000;
const pieceKinds = [
  { className: 'Build_Foundation_8x4_01_C', gain: 'a floor' },
  { className: 'Build_Wall_8x4_01_C', gain: 'walls' },
  { className: 'Build_Foundation_8x1_01_C', gain: 'a roof' },
] as const;
const sideOfYaw: Record<number, Side> = { 0: 'east', 90: 'south', 180: 'west', 270: 'north' };
const facing: Record<Side, { x: number; y: number }> = {
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
  north: { x: 0, y: -1 },
};

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));
const partOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1);
const shortName = (name: string): string => name.slice(name.lastIndexOf('.') + 1);
const isConveyor = (className: string): boolean =>
  className.startsWith('Build_ConveyorBelt') || className.startsWith('Build_ConveyorLift');

function yawOf(q: Quat): number {
  return (Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z)) * 180) / Math.PI;
}

function classIn(save: RawSave, name: string): string | undefined {
  const object = save.byInstance(name);
  return object === undefined ? undefined : classOf(object.typePath);
}

function joined(save: RawSave, port: string): string | undefined {
  const component = save.byInstance(port);
  return component === undefined ? undefined : refPath(component, 'mConnectedComponent');
}

/** The port at the far end of the belts and lifts joined to a port, when any are. */
function across(save: RawSave, port: string): string | undefined {
  let at = joined(save, port);
  for (let hops = 0; at !== undefined && hops < 1000; hops++) {
    const className = classIn(save, ownerOf(at));
    if (className === undefined || !isConveyor(className)) return at;
    const other = partOf(at) === 'ConveyorAny0' ? 'ConveyorAny1' : 'ConveyorAny0';
    at = joined(save, `${ownerOf(at)}.${other}`);
  }
  return undefined;
}

function enclosing(boxes: Box[]): Box {
  return {
    min: {
      x: Math.min(...boxes.map((b) => b.min.x)),
      y: Math.min(...boxes.map((b) => b.min.y)),
      z: Math.min(...boxes.map((b) => b.min.z)),
    },
    max: {
      x: Math.max(...boxes.map((b) => b.max.x)),
      y: Math.max(...boxes.map((b) => b.max.y)),
      z: Math.max(...boxes.map((b) => b.max.z)),
    },
  };
}

interface StandingMiner {
  object: SaveObject;
  name: string;
  className: string;
  node: NodeChoice;
  position: Vec3;
  yaw: number;
  side: Side;
}

/** Miners within reach of the base on resource nodes, with the side each one's output faces. */
function standingMiners(
  save: RawSave,
  catalog: Catalog,
  world: World,
  base: Base,
  reachMetres: number,
): StandingMiner[] {
  return save.objects.flatMap((object): StandingMiner[] => {
    const className = classOf(object.typePath);
    const nodeId = refPath(object, 'mExtractableResource');
    const transform = (object as SaveObject & Transformed).transform;
    if (
      catalog.buildings.get(className)?.extractor == null ||
      nodeId === undefined ||
      transform === undefined
    )
      return [];
    const node = world.node(nodeId);
    if (node?.kind !== 'node' || node.position === null) return [];
    if (node.purity !== 'impure' && node.purity !== 'normal' && node.purity !== 'pure') return [];
    const distance = Math.hypot(node.position.x - base.position.x, node.position.y - base.position.y) / 100;
    if (distance > reachMetres) return [];
    const output = world
      .buildable(className)
      ?.components.find((c) => c.kind === 'port' && c.direction === 'out');
    if (output?.position == null) return [];
    const yaw = yawOf(transform.rotation);
    const outputYaw = (Math.atan2(output.position.y, output.position.x) * 180) / Math.PI;
    const turned = (((Math.round((yaw + outputYaw) / 90) * 90) % 360) + 360) % 360;
    return [
      {
        object,
        name: object.instanceName,
        className,
        node: {
          id: node.id,
          resource: node.resource,
          purity: node.purity,
          position: node.position,
          distance,
        },
        position: transform.translation,
        yaw,
        side: sideOfYaw[turned] ?? 'east',
      },
    ];
  });
}

export function standingSites(
  save: RawSave,
  catalog: Catalog,
  world: World,
  base: Base,
  reachMetres = 300,
): StandingSite[] {
  const buildings = existingBoxes(save, world).filter((e) => !e.piece);
  return standingMiners(save, catalog, world, base, reachMetres).map((m): StandingSite => {
    const extractor = catalog.buildings.get(m.className)?.extractor;
    const output = world
      .buildable(m.className)
      ?.components.find((c) => c.kind === 'port' && c.direction === 'out');
    const outputPort = `${m.name}.${output?.name ?? 'Output0'}`;
    const atFull =
      extractor == null
        ? 0
        : (extractor.itemsPerCycle / extractor.cycleSeconds) * 60 * purityFactor[m.node.purity];
    const firstBelt = joined(save, outputPort);
    const beltClass = firstBelt === undefined ? undefined : classIn(save, ownerOf(firstBelt));
    const beltRate =
      beltClass === undefined ? 0 : (catalog.buildings.get(beltClass)?.beltItemsPerMinute ?? 0);
    const clock = float(m.object, 'mCurrentPotential', 1);
    const mostPerMin = Math.min(atFull, beltRate);

    // Everything its belts reach.
    const region = new Set([m.name]);
    const queue = [m.name];
    for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
      const className = classIn(save, name);
      const ports = className === undefined ? [] : (world.buildable(className)?.components ?? []);
      for (const port of ports.filter((p) => p.kind === 'port' && p.direction === 'out')) {
        const far = across(save, `${name}.${port.name}`);
        if (far === undefined || region.has(ownerOf(far))) continue;
        region.add(ownerOf(far));
        queue.push(ownerOf(far));
      }
    }

    // Its grid, and the burners on it near the miner standing in a bank fed by belt.
    const grid = gridOf(save, m.name);
    const power = gridPower(save, grid, catalog);
    const fed = new Map<string, string>();
    for (const name of grid) {
      const className = classIn(save, name);
      const object = save.byInstance(name) as (SaveObject & Transformed) | undefined;
      if (className === undefined || object?.transform === undefined) continue;
      if ((catalog.buildings.get(className)?.powerProduction ?? 0) <= 0) continue;
      const t = object.transform.translation;
      if (Math.hypot(t.x - m.position.x, t.y - m.position.y) > bankReach) continue;
      const input = world
        .buildable(className)
        ?.components.find((c) => c.kind === 'port' && c.direction === 'in');
      const feeder = input === undefined ? undefined : across(save, `${name}.${input.name}`);
      if (feeder !== undefined && classIn(save, ownerOf(feeder)) === splitterClass)
        fed.set(ownerOf(feeder), name);
    }
    let bank: StandingSite['bank'] = null;
    const bankParts: string[] = [];
    const first = [...fed.keys()].find((s) => {
      const from = across(save, `${s}.Input1`);
      return from === undefined || !fed.has(ownerOf(from));
    });
    if (first !== undefined) {
      const chain = [first];
      for (let next = across(save, `${first}.Output1`); next !== undefined;) {
        const splitter = ownerOf(next);
        if (!fed.has(splitter) || partOf(next) !== 'Input1' || chain.includes(splitter)) break;
        chain.push(splitter);
        next = across(save, `${splitter}.Output1`);
      }
      const last = chain[chain.length - 1];
      const lastBurner = last === undefined ? undefined : fed.get(last);
      const burnerObject =
        lastBurner === undefined
          ? undefined
          : (save.byInstance(lastBurner) as (SaveObject & Transformed) | undefined);
      if (
        last !== undefined &&
        lastBurner !== undefined &&
        burnerObject?.transform !== undefined &&
        joined(save, `${last}.Output1`) === undefined &&
        chain.length === fed.size
      ) {
        bank = {
          className: classOf(burnerObject.typePath),
          count: chain.length,
          lastSplitter: last,
          lastBurner: burnerObject.transform.translation,
        };
      }
      bankParts.push(...chain, ...chain.flatMap((s) => fed.get(s) ?? []));
      const box = across(save, `${first}.Input1`);
      if (box !== undefined && classIn(save, ownerOf(box)) === containerClass) bankParts.push(ownerOf(box));
    }

    const boxes = [...region, ...bankParts].flatMap((name) => {
      const object = save.byInstance(name) as (SaveObject & Transformed) | undefined;
      const buildable = object === undefined ? undefined : world.buildable(classOf(object.typePath));
      const t = object?.transform;
      if (t === undefined || buildable === undefined) return [];
      return solidBoxes(buildable).map((b) => boxAt(t.translation, t.rotation, b));
    });
    const box = enclosing(boxes);

    // New lines join the last splitter of its intake, when its forward output is free and the
    // way south of it, past everything the site holds, is clear for the intake to run on.
    let intake: StandingSite['intake'] = null;
    let lastIntake: string | undefined;
    for (let at = across(save, outputPort); at !== undefined;) {
      if (classIn(save, ownerOf(at)) !== splitterClass || partOf(at) !== 'Input1') break;
      lastIntake = ownerOf(at);
      at = across(save, `${lastIntake}.Output1`);
    }
    const splitterObject =
      lastIntake === undefined
        ? undefined
        : (save.byInstance(lastIntake) as (SaveObject & Transformed) | undefined);
    if (
      lastIntake !== undefined &&
      splitterObject?.transform !== undefined &&
      joined(save, `${lastIntake}.Output1`) === undefined
    ) {
      const p = splitterObject.transform.translation;
      const way: Box = {
        min: { x: p.x - 150, y: p.y + 250, z: p.z - 100 },
        max: { x: p.x + 150, y: box.max.y + 800, z: p.z + 400 },
      };
      if (buildings.every((e) => e.name === lastIntake || !overlaps(way, e.box)))
        intake = { splitter: lastIntake, position: p };
    }

    const poles = [...grid].flatMap((name) => {
      const className = classIn(save, name);
      const object = save.byInstance(name) as (SaveObject & Transformed) | undefined;
      if (
        className === undefined ||
        !className.startsWith('Build_PowerPole') ||
        object?.transform === undefined
      )
        return [];
      const part = world.buildable(className)?.components.find((c) => c.kind === 'power');
      if (part === undefined) return [];
      const free = part.maxLinks === null || wiresOn(save, `${name}.${part.name}`) < part.maxLinks;
      return free ? [{ name, position: object.transform.translation }] : [];
    });

    return {
      resource: m.node.resource,
      node: { id: m.node.id, purity: m.node.purity, position: m.node.position },
      miner: m.name,
      minerClass: m.className,
      position: m.position,
      side: m.side,
      clockPercent: clock * 100,
      givesPerMin: Math.min(atFull * clock, mostPerMin),
      mostPerMin,
      intake,
      box,
      bank,
      suppliedMW: power.suppliedMW,
      drawnMW: power.drawnMW,
      poles,
    };
  });
}

export function standingOutposts(
  save: RawSave,
  catalog: Catalog,
  world: World,
  unlocks: Unlocks,
  base: Base,
  reachMetres = 300,
): StandingOutpost[] {
  const existing = existingBoxes(save, world);
  const pieces = new Map<string, Vec3[]>();
  for (const p of save.lightweight)
    pieces.set(p.className, [...(pieces.get(p.className) ?? []), p.transform.translation]);
  const present = (piece: Piece): boolean =>
    (pieces.get(piece.className) ?? []).some(
      (at) =>
        Math.abs(at.x - piece.position.x) < 50 &&
        Math.abs(at.y - piece.position.y) < 50 &&
        Math.abs(at.z - piece.position.z) < 50,
    );
  return standingMiners(save, catalog, world, base, reachMetres).map((m): StandingOutpost => {
    const outpost: StandingOutpost = {
      node: m.node.id,
      miner: m.name,
      gains: [],
      structures: [],
      note: null,
    };
    const square = Math.abs(((m.yaw % 90) + 90) % 90);
    if (Math.min(square, 90 - square) > 1) {
      outpost.note = `${shortName(m.name)} stands at an angle; its outpost is left as it is.`;
      return outpost;
    }
    const way = facing[m.side];
    const planned = planOutpost(
      {
        ref: 'outpost',
        group: { nodes: [m.node], resources: [m.node.resource] },
        resources: [m.node.resource],
        toward: { x: m.position.x + way.x * 100000, y: m.position.y + way.y * 100000, z: m.position.z },
        minerClass: m.className,
      },
      { catalog, world, unlocks },
    );
    const adding: Piece[] = [];
    const gains: string[] = [];
    for (const kind of pieceKinds) {
      const ofKind = planned.structures.filter((p) => p.className === kind.className);
      const there = ofKind.filter(present).length;
      if (ofKind.length === 0 || there === ofKind.length) continue;
      if (there > 0) {
        outpost.note = `part of the ${kind.gain.replace(/^an? /, '')} round ${shortName(m.name)} was changed by hand; its outpost is left as it is.`;
        return outpost;
      }
      adding.push(...ofKind);
      gains.push(kind.gain);
    }
    for (const piece of adding) {
      const buildable = world.buildable(piece.className);
      const boxes = (buildable?.clearance ?? []).map((b) => placeBox(piece.position, piece.yaw, b));
      const hit = existing.find((e) => boxes.some((b) => overlaps(b, e.box)));
      if (hit !== undefined) {
        outpost.note = `${catalog.displayName(hit.className)}${hit.piece ? '' : ` ${shortName(hit.name)}`} stands where the outpost round ${shortName(m.name)} would gain ${gains.join(' and ')}; it is left as it is.`;
        return outpost;
      }
    }
    outpost.gains = gains;
    outpost.structures = adding;
    return outpost;
  });
}
