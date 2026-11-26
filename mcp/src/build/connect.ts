import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import { classOf, type RawSave } from '../save/parse.js';
import { refPath } from '../save/props.js';
import type { BuildablePart, World } from '../world/world.js';
import { beltBetween, facingOf, type BeltShape, type PortAt } from './belts.js';
import { add, rotate } from './geometry.js';
import { gridOf, gridPower, wireBetween, wiresOn, type WireShape } from './power.js';
import type { Quat, Vec3 } from './props.js';

/**
 * Belts and power for a layout: a belt for each link between an output port and an input port,
 * with the flow checked against the belt's speed; and a power pole beside each machine that
 * draws power, the poles strung together and to a power connection already in the save, with the
 * grid's supply checked against what it will draw.
 */

const levelPrefix = 'Persistent_Level:PersistentLevel.';
const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;

/** A belt from one building's output to another's input, by request name or object name. */
export interface LinkRequest {
  from: string;
  to: string;
  /** The port to use; default the first free output (from) or input (to). */
  fromPort?: string | undefined;
  toPort?: string | undefined;
  /** Belt mark, 1 to 6; default 1. */
  mark?: number | undefined;
}

/** Power for the layout's machines, strung from a building already in the save (a pole or generator). */
export interface PowerRequest {
  from: string;
}

/** A building of the layout, as connections see it. */
export interface Endpoint {
  ref: string;
  name: string;
  className: string;
  position: Vec3;
  rotation: Quat;
  parts: BuildablePart[];
  /** Items per minute it puts out, when known. */
  outputPerMinute?: number;
  /** MW it draws, for machines on power. */
  drawsMW: number;
}

export interface PlannedBelt {
  ref: string;
  className: string;
  name: string;
  shape: BeltShape;
  /** The output port it takes from and the input it feeds (object paths). */
  from: string;
  to: string;
}

export interface PlannedWire {
  name: string;
  source: string;
  target: string;
  shape: WireShape;
}

export interface PlannedPole {
  ref: string;
  name: string;
  className: string;
  position: Vec3;
}

export interface PowerReport {
  source: string;
  suppliedMW: number;
  drawnMW: number;
  addedMW: number;
  shortMW: number;
  /** Generators on the grid the game data does not list, so their output is not counted. */
  uncounted: string[];
}

export interface Connections {
  belts: PlannedBelt[];
  poles: PlannedPole[];
  wires: PlannedWire[];
  /** Joints to set: a port's object path → the port it joins. */
  joints: Map<string, string>;
  /** Wires to list: a power connection's object path → the wires it gains. */
  wiresOf: Map<string, string[]>;
  power: PowerReport | null;
  refusals: string[];
}

export interface ConnectContext {
  save: RawSave;
  catalog: Catalog;
  world: World;
  allocate: (className: string) => string;
  unlocked: (className: string) => boolean;
}

/** A port's world position and facing on a building at any stored rotation. */
function portAt(endpoint: Endpoint, part: BuildablePart): PortAt {
  const local = part.position ?? { x: 0, y: 0, z: 0 };
  const q = endpoint.rotation;
  const yaw = (Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z)) * 180) / Math.PI;
  return { position: add(endpoint.position, rotate(q, local)), facing: facingOf(yaw + (part.yaw ?? 0)) };
}

/** A building already in the save, as an endpoint. */
function existingEndpoint(save: RawSave, world: World, catalog: Catalog, id: string): Endpoint | undefined {
  const name = id.startsWith(levelPrefix) ? id : `${levelPrefix}${id}`;
  const object = save.byInstance(name) as
    (SaveObject & { transform?: { translation: Vec3; rotation: Quat } }) | undefined;
  const buildable = object === undefined ? undefined : world.buildable(classOf(object.typePath));
  if (object?.transform === undefined || buildable === undefined) return undefined;
  return {
    ref: id,
    name,
    className: buildable.className,
    position: object.transform.translation,
    rotation: object.transform.rotation,
    parts: buildable.components,
    drawsMW: catalog.buildings.get(buildable.className)?.powerConsumption ?? 0,
  };
}

export function planConnections(
  ctx: ConnectContext,
  planned: Endpoint[],
  links: LinkRequest[],
  power: PowerRequest | undefined,
): Connections {
  const { save, world, catalog } = ctx;
  const refusals: string[] = [];
  const belts: PlannedBelt[] = [];
  const joints = new Map<string, string>();
  const used = new Set<string>();
  const byRef = new Map(planned.map((e) => [e.ref, e]));
  const resolve = (id: string): Endpoint | undefined =>
    byRef.get(id) ?? existingEndpoint(save, world, catalog, id);
  const isPlanned = (e: Endpoint): boolean => byRef.get(e.ref) === e;

  const pickPort = (
    e: Endpoint,
    wanted: string | undefined,
    direction: 'in' | 'out',
  ): BuildablePart | string => {
    const ports = e.parts.filter((p) => p.kind === 'port' && p.position !== null);
    const free = (p: BuildablePart): boolean => {
      const path = `${e.name}.${p.name}`;
      if (used.has(path)) return false;
      if (isPlanned(e)) return true;
      const component = save.byInstance(path);
      return component === undefined || refPath(component, 'mConnectedComponent') === undefined;
    };
    if (wanted !== undefined) {
      const port = ports.find((p) => p.name.toLowerCase() === wanted.toLowerCase());
      if (port === undefined) return `${e.ref} has no port ${wanted}`;
      if (port.direction !== direction && port.direction !== 'any')
        return `${e.ref}'s port ${port.name} is not an ${direction === 'in' ? 'input' : 'output'}`;
      if (!free(port)) return `${e.ref}'s port ${port.name} is already joined`;
      return port;
    }
    const port = ports
      .filter((p) => p.direction === direction || p.direction === 'any')
      .sort((a, b) => a.name.localeCompare(b.name))
      .find(free);
    return port ?? `${e.ref} has no free ${direction === 'in' ? 'input' : 'output'}`;
  };

  for (const link of links) {
    const label = `belt ${link.from} → ${link.to}`;
    const from = resolve(link.from);
    const to = resolve(link.to);
    if (from === undefined || to === undefined) {
      refusals.push(
        `${label}: "${from === undefined ? link.from : link.to}" is not a building of the request or of the save.`,
      );
      continue;
    }
    const mark = link.mark ?? 1;
    const className = `Build_ConveyorBeltMk${String(mark)}_C`;
    const beltType = catalog.buildings.get(className);
    if (beltType === undefined) {
      refusals.push(`${label}: there is no belt mark ${String(mark)}.`);
      continue;
    }
    if (!ctx.unlocked(className)) {
      refusals.push(`${label}: ${beltType.displayName} is not unlocked in this save.`);
      continue;
    }
    if (world.buildable(className) === undefined) {
      refusals.push(`${label}: the world data has no parts for ${beltType.displayName}.`);
      continue;
    }
    const out = pickPort(from, link.fromPort, 'out');
    const into = pickPort(to, link.toPort, 'in');
    if (typeof out === 'string' || typeof into === 'string') {
      const reason = typeof out === 'string' ? out : typeof into === 'string' ? into : '';
      refusals.push(`${label}: ${reason}.`);
      continue;
    }
    const shape = beltBetween(portAt(from, out), portAt(to, into));
    if (typeof shape === 'string') {
      refusals.push(`${label}: ${shape}.`);
      continue;
    }
    const speed = beltType.beltItemsPerMinute ?? 0;
    if (from.outputPerMinute !== undefined && from.outputPerMinute > speed + 1e-9) {
      refusals.push(
        `${label}: ${String(Math.round(from.outputPerMinute * 100) / 100)} items a minute is more than a ${beltType.displayName} carries (${String(speed)}); use a faster belt or split the flow.`,
      );
    }
    const name = ctx.allocate(className);
    const fromPath = `${from.name}.${out.name}`;
    const toPath = `${to.name}.${into.name}`;
    used.add(fromPath);
    used.add(toPath);
    joints.set(fromPath, `${name}.ConveyorAny0`);
    joints.set(`${name}.ConveyorAny0`, fromPath);
    joints.set(`${name}.ConveyorAny1`, toPath);
    joints.set(toPath, `${name}.ConveyorAny1`);
    belts.push({ ref: label, className, name, shape, from: fromPath, to: toPath });
  }

  const wiring = power === undefined ? undefined : planPower(ctx, planned, power, resolve);
  if (wiring !== undefined) refusals.push(...wiring.refusals);
  return {
    belts,
    poles: wiring?.poles ?? [],
    wires: wiring?.wires ?? [],
    joints,
    wiresOf: wiring?.wiresOf ?? new Map<string, string[]>(),
    power: wiring?.report ?? null,
    refusals,
  };
}

const poleClass = 'Build_PowerPoleMk1_C';
const wireClass = 'Build_PowerLine_C';

/**
 * A pole beside each machine that draws power, 1.5 m out from the machine's power connection,
 * strung nearest first from the source, each pole also wired to its machine.
 */
function planPower(
  ctx: ConnectContext,
  planned: Endpoint[],
  request: PowerRequest,
  resolve: (id: string) => Endpoint | undefined,
): {
  poles: PlannedPole[];
  wires: PlannedWire[];
  wiresOf: Map<string, string[]>;
  report: PowerReport | null;
  refusals: string[];
} {
  const { save, world, catalog } = ctx;
  const refusals: string[] = [];
  const poles: PlannedPole[] = [];
  const wires: PlannedWire[] = [];
  const wiresOf = new Map<string, string[]>();
  const none = { poles, wires, wiresOf, report: null, refusals };
  const source = resolve(request.from);
  const sourcePart = source?.parts.find((p) => p.kind === 'power');
  if (source === undefined || sourcePart === undefined || planned.includes(source)) {
    refusals.push(`power: "${request.from}" is not a building in the save with a power connection.`);
    return none;
  }
  for (const className of [poleClass, wireClass]) {
    if (!ctx.unlocked(className))
      refusals.push(`power: ${catalog.displayName(className)} is not unlocked in this save.`);
  }
  const sourcePath = `${source.name}.${sourcePart.name}`;
  if (sourcePart.maxLinks !== null && wiresOn(save, sourcePath) >= sourcePart.maxLinks) {
    refusals.push(`power: ${request.from} already has all ${String(sourcePart.maxLinks)} of its wires.`);
  }
  const poleBuildable = world.buildable(poleClass);
  const polePart = poleBuildable?.components.find((p) => p.kind === 'power');
  if (poleBuildable === undefined || polePart?.position === null || polePart === undefined) {
    refusals.push('power: no parts data for the power pole.');
    return none;
  }

  const powered = planned.filter(
    (e) => e.drawsMW > 0 && e.parts.some((p) => p.kind === 'power' && p.position !== null),
  );
  const string = (sourceName: string, sourceAt: Vec3, targetName: string, targetAt: Vec3): void => {
    const shape = wireBetween(sourceAt, targetAt);
    if (typeof shape === 'string') {
      refusals.push(
        `power: from ${sourceName.slice(levelPrefix.length)} to ${targetName.slice(levelPrefix.length)}, ${shape}.`,
      );
      return;
    }
    const name = ctx.allocate(wireClass);
    wires.push({ name, source: sourceName, target: targetName, shape });
    for (const end of [sourceName, targetName]) wiresOf.set(end, [...(wiresOf.get(end) ?? []), name]);
  };

  const stops: {
    pole: PlannedPole;
    connection: string;
    at: Vec3;
    machine: Endpoint;
    machineConnection: string;
    machineAt: Vec3;
  }[] = [];
  for (const machine of powered) {
    const part = machine.parts.find((p) => p.kind === 'power' && p.position !== null);
    if (part === undefined) continue;
    const machineAt = portAt(machine, part).position;
    const out = { x: machineAt.x - machine.position.x, y: machineAt.y - machine.position.y };
    const reach = Math.hypot(out.x, out.y) || 1;
    const position = {
      x: machineAt.x + (out.x / reach) * 150,
      y: machineAt.y + (out.y / reach) * 150,
      z: machine.position.z,
    };
    const pole: PlannedPole = {
      ref: `pole for ${machine.ref}`,
      name: ctx.allocate(poleClass),
      className: poleClass,
      position,
    };
    poles.push(pole);
    stops.push({
      pole,
      connection: `${pole.name}.${polePart.name}`,
      at: add(position, polePart.position),
      machine,
      machineConnection: `${machine.name}.${part.name}`,
      machineAt,
    });
  }

  // String the poles nearest first, starting from the source.
  let lastName = sourcePath;
  let lastAt = portAt(source, sourcePart).position;
  const left = [...stops];
  while (left.length > 0) {
    left.sort(
      (a, b) =>
        Math.hypot(a.at.x - lastAt.x, a.at.y - lastAt.y) - Math.hypot(b.at.x - lastAt.x, b.at.y - lastAt.y),
    );
    const stop = left.shift();
    if (stop === undefined) break;
    string(lastName, lastAt, stop.connection, stop.at);
    string(stop.connection, stop.at, stop.machineConnection, stop.machineAt);
    lastName = stop.connection;
    lastAt = stop.at;
  }

  const grid = gridOf(save, source.name);
  const { suppliedMW, drawnMW, uncounted } = gridPower(save, grid, catalog);
  const addedMW = powered.reduce((sum, e) => sum + e.drawsMW, 0);
  const report: PowerReport = {
    source: request.from,
    suppliedMW,
    drawnMW,
    addedMW,
    shortMW: Math.max(0, drawnMW + addedMW - suppliedMW),
    uncounted: uncounted.map((n) => n.slice(levelPrefix.length)),
  };
  return { poles, wires, wiresOf, report, refusals };
}

/** Items per minute a planned building puts out: an extractor at its node's purity, or a recipe's products. */
export function outputPerMinute(
  catalog: Catalog,
  className: string,
  clockSpeed: number,
  recipe: string | undefined,
  purity: 'impure' | 'normal' | 'pure' | undefined,
): number | undefined {
  const type = catalog.buildings.get(className);
  if (type?.extractor !== null && type?.extractor !== undefined && purity !== undefined) {
    return (
      (type.extractor.itemsPerCycle / type.extractor.cycleSeconds) * 60 * clockSpeed * purityFactor[purity]
    );
  }
  const r = recipe === undefined ? undefined : catalog.recipes.get(recipe);
  if (r === undefined) return undefined;
  return Math.max(...perMinute(r).products.map((p) => p.amount)) * clockSpeed;
}
