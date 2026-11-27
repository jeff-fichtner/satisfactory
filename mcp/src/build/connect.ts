import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import { classOf, type RawSave } from '../save/parse.js';
import { refPath } from '../save/props.js';
import type { BuildablePart, World } from '../world/world.js';
import { beltBetween, facingOf, type BeltShape, type PortAt } from './belts.js';
import { liftBetween, liftFrom, overBetween, type LiftShape } from './lifts.js';
import { add, boxAt, footprint, rotate, type Box } from './geometry.js';
import { poleSlots, rowsOf, type PoleSlot, type PoweredMachine } from './poles.js';
import { gridOf, gridPower, wireBetween, wiresOn, type WireShape } from './power.js';
import type { Quat, Vec3 } from './props.js';
import { crossesLane } from './walkways.js';

/**
 * Belts and power for a layout: a belt for each link between an output port and an input port,
 * with the flow checked against the belt's speed; and power poles in the line of each row of
 * machines (see poles.ts), strung together and to a power connection already in the save, with
 * the grid's supply checked against what it will draw.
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

/** A port of a building, belt or lift of the request, by ref. */
export interface PortRef {
  ref: string;
  part: string;
}

/** Belts, lifts and wires given whole with the ports they join, as a blueprint holds them. */
export interface GivenConnections {
  belts: { ref: string; className: string; shape: BeltShape }[];
  lifts: { ref: string; className: string; shape: LiftShape }[];
  joins: { a: PortRef; b: PortRef }[];
  wires: { source: PortRef; target: PortRef }[];
}

/** Power for the layout's machines, strung from a pole or generator (in the save, or of the request). */
export interface PowerRequest {
  from: string;
  /**
   * When the grid falls short, add generators beside its existing ones; default yes. Once a
   * dedicated power plant exists, power comes from it instead.
   */
  addGenerators?: boolean | undefined;
  /** Only these buildings of the request (by ref) are strung to this source; default every one. */
  only?: string[] | undefined;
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
  /** MW it supplies, for generators. */
  suppliesMW?: number;
  /** The height taken as the ground beside it, when that is not its own (an extractor stands above its node). */
  groundZ?: number;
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

export interface PlannedLift {
  ref: string;
  className: string;
  name: string;
  shape: LiftShape;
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
  /** Generators on the grid that are counted, by object name. */
  generators: string[];
  suppliedMW: number;
  drawnMW: number;
  addedMW: number;
  shortMW: number;
  /** Generators on the grid the game data does not list, so their output is not counted. */
  uncounted: string[];
}

export interface Connections {
  belts: PlannedBelt[];
  lifts: PlannedLift[];
  poles: PlannedPole[];
  wires: PlannedWire[];
  /** Joints to set: a port's object path → the port it joins. */
  joints: Map<string, string>;
  /** Wires to list: a power connection's object path → the wires it gains. */
  wiresOf: Map<string, string[]>;
  /** The first grid strung to, and every one. */
  power: PowerReport | null;
  powers: PowerReport[];
  refusals: string[];
}

export interface ConnectContext {
  save: RawSave;
  catalog: Catalog;
  world: World;
  allocate: (className: string) => string;
  unlocked: (className: string) => boolean;
  /** The layout's walkways, which belts go over rather than across. */
  lanes?: { ref: string; box: Box }[];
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
  power: PowerRequest | PowerRequest[] | undefined,
  given?: GivenConnections,
): Connections {
  const { save, world, catalog } = ctx;
  const refusals: string[] = [];
  const belts: PlannedBelt[] = [];
  const lifts: PlannedLift[] = [];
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
    const start = portAt(from, out);
    const end = portAt(to, into);
    // A straight belt slopes up to the game's limit; otherwise ends 2 m or more apart in height
    // are joined through a lift.
    const belt = beltBetween(start, end);
    const slopesStraight = typeof belt !== 'string' && belt.straight;
    const lifted = !slopesStraight && Math.abs(end.position.z - start.position.z) >= liftFrom;
    const liftClass = `Build_ConveyorLiftMk${String(mark)}_C`;
    const liftType = catalog.buildings.get(liftClass);
    if (lifted) {
      const missing =
        liftType === undefined
          ? `there is no lift mark ${String(mark)}`
          : !ctx.unlocked(liftClass)
            ? `its ends are ${String(Math.round(Math.abs(end.position.z - start.position.z)) / 100)} m apart in height and ${liftType.displayName} is not unlocked in this save`
            : world.buildable(liftClass) === undefined
              ? `the world data has no parts for ${liftType.displayName}`
              : undefined;
      if (missing !== undefined) {
        refusals.push(`${label}: ${missing}.`);
        continue;
      }
    }
    const route = lifted ? liftBetween(start, end) : belt;
    if (typeof route === 'string') {
      refusals.push(`${label}: ${route}.`);
      continue;
    }
    // A belt that would cross a walkway at walking height goes over it, through two lifts.
    const shapes = 'lift' in route ? [route.into, route.out] : [route];
    const crossed = (ctx.lanes ?? []).filter((lane) => shapes.some((s) => crossesLane(s, lane.box)));
    const canLift =
      liftType !== undefined && ctx.unlocked(liftClass) && world.buildable(liftClass) !== undefined;
    if (crossed.length > 0 && canLift) {
      const over = overBetween(start, end, Math.max(...crossed.map((l) => l.box.max.z)) + 100);
      if (typeof over === 'string') {
        refusals.push(
          `${label}: it would cross the ${crossed[0]?.ref ?? 'walkway'} and cannot go over it: ${over}.`,
        );
        continue;
      }
      const fromPath = `${from.name}.${out.name}`;
      const toPath = `${to.name}.${into.name}`;
      used.add(fromPath);
      used.add(toPath);
      const names = {
        into: ctx.allocate(className),
        up: ctx.allocate(liftClass),
        across: ctx.allocate(className),
        down: ctx.allocate(liftClass),
        out: ctx.allocate(className),
      };
      const chain: [string, string][] = [
        [fromPath, `${names.into}.ConveyorAny0`],
        [`${names.into}.ConveyorAny1`, `${names.up}.ConveyorAny0`],
        [`${names.up}.ConveyorAny1`, `${names.across}.ConveyorAny0`],
        [`${names.across}.ConveyorAny1`, `${names.down}.ConveyorAny0`],
        [`${names.down}.ConveyorAny1`, `${names.out}.ConveyorAny0`],
        [`${names.out}.ConveyorAny1`, toPath],
      ];
      for (const [a, b] of chain) {
        joints.set(a, b);
        joints.set(b, a);
      }
      belts.push(
        {
          ref: `${label} (up)`,
          className,
          name: names.into,
          shape: over.into,
          from: fromPath,
          to: `${names.up}.ConveyorAny0`,
        },
        {
          ref: `${label} (over the ${crossed[0]?.ref ?? 'walkway'})`,
          className,
          name: names.across,
          shape: over.across,
          from: `${names.up}.ConveyorAny1`,
          to: `${names.down}.ConveyorAny0`,
        },
        {
          ref: `${label} (down)`,
          className,
          name: names.out,
          shape: over.out,
          from: `${names.down}.ConveyorAny1`,
          to: toPath,
        },
      );
      lifts.push(
        { ref: `lift up on ${label}`, className: liftClass, name: names.up, shape: over.up },
        { ref: `lift down on ${label}`, className: liftClass, name: names.down, shape: over.down },
      );
      continue;
    }
    const carriers = lifted && liftType !== undefined ? [beltType, liftType] : [beltType];
    for (const carrier of carriers) {
      const speed = carrier.beltItemsPerMinute ?? 0;
      if (from.outputPerMinute !== undefined && from.outputPerMinute > speed + 1e-9) {
        refusals.push(
          `${label}: ${String(Math.round(from.outputPerMinute * 100) / 100)} items a minute is more than a ${carrier.displayName} carries (${String(speed)}); use a faster belt or split the flow.`,
        );
      }
    }
    const fromPath = `${from.name}.${out.name}`;
    const toPath = `${to.name}.${into.name}`;
    used.add(fromPath);
    used.add(toPath);
    const join = (a: string, b: string): void => {
      joints.set(a, b);
      joints.set(b, a);
    };
    if ('lift' in route) {
      const intoLift = ctx.allocate(className);
      const lift = ctx.allocate(liftClass);
      const onward = ctx.allocate(className);
      join(fromPath, `${intoLift}.ConveyorAny0`);
      join(`${intoLift}.ConveyorAny1`, `${lift}.ConveyorAny0`);
      join(`${lift}.ConveyorAny1`, `${onward}.ConveyorAny0`);
      join(`${onward}.ConveyorAny1`, toPath);
      belts.push(
        {
          ref: `${label} (into the lift)`,
          className,
          name: intoLift,
          shape: route.into,
          from: fromPath,
          to: `${lift}.ConveyorAny0`,
        },
        {
          ref: `${label} (from the lift)`,
          className,
          name: onward,
          shape: route.out,
          from: `${lift}.ConveyorAny1`,
          to: toPath,
        },
      );
      lifts.push({ ref: `lift on ${label}`, className: liftClass, name: lift, shape: route.lift });
      continue;
    }
    const name = ctx.allocate(className);
    join(fromPath, `${name}.ConveyorAny0`);
    join(`${name}.ConveyorAny1`, toPath);
    belts.push({ ref: label, className, name, shape: route, from: fromPath, to: toPath });
  }

  const whole = given === undefined ? undefined : givenConnections(ctx, planned, given, joints, used);
  if (whole !== undefined) {
    belts.push(...whole.belts);
    lifts.push(...whole.lifts);
    refusals.push(...whole.refusals);
  }

  const requests = power === undefined ? [] : Array.isArray(power) ? power : [power];
  const wirings = requests.map((r) =>
    planPower(
      ctx,
      r.only === undefined
        ? planned
        : planned.filter((e) => r.only?.includes(e.ref) === true || e.ref === r.from),
      r,
      resolve,
    ),
  );
  for (const w of wirings) refusals.push(...w.refusals);
  const wiresOf = new Map(wirings.flatMap((w) => [...w.wiresOf]));
  for (const [path, names] of whole?.wiresOf ?? [])
    wiresOf.set(path, [...(wiresOf.get(path) ?? []), ...names]);
  return {
    belts,
    lifts,
    poles: wirings.flatMap((w) => w.poles),
    wires: [...wirings.flatMap((w) => w.wires), ...(whole?.wires ?? [])],
    joints,
    wiresOf,
    power: wirings[0]?.report ?? null,
    powers: wirings.flatMap((w) => (w.report === null ? [] : [w.report])),
    refusals,
  };
}

/**
 * Belts, lifts and wires given whole: each named, its ports joined as given (an end whose
 * building, belt or lift is not in the request stays open), each wire shaped between the power
 * connections it joins.
 */
function givenConnections(
  ctx: ConnectContext,
  planned: Endpoint[],
  given: GivenConnections,
  joints: Map<string, string>,
  used: Set<string>,
): {
  belts: PlannedBelt[];
  lifts: PlannedLift[];
  wires: PlannedWire[];
  wiresOf: Map<string, string[]>;
  refusals: string[];
} {
  const { world, catalog } = ctx;
  const refusals: string[] = [];
  const names = new Map(planned.map((e) => [e.ref, e.name] as const));
  const usable = (ref: string, className: string): boolean => {
    const type = catalog.buildings.get(className);
    if (type === undefined || world.buildable(className) === undefined) {
      refusals.push(`${ref}: the world data has no parts for ${catalog.displayName(className)}.`);
      return false;
    }
    if (!ctx.unlocked(className)) {
      refusals.push(`${ref}: ${type.displayName} is not unlocked in this save.`);
      return false;
    }
    return true;
  };
  const belts: PlannedBelt[] = [];
  for (const b of given.belts) {
    if (!usable(b.ref, b.className)) continue;
    const name = ctx.allocate(b.className);
    names.set(b.ref, name);
    belts.push({ ref: b.ref, className: b.className, name, shape: b.shape, from: '', to: '' });
  }
  const lifts: PlannedLift[] = [];
  for (const l of given.lifts) {
    if (!usable(l.ref, l.className)) continue;
    const name = ctx.allocate(l.className);
    names.set(l.ref, name);
    lifts.push({ ref: l.ref, className: l.className, name, shape: l.shape });
  }
  const path = (p: PortRef): string | undefined => {
    const name = names.get(p.ref);
    return name === undefined ? undefined : `${name}.${p.part}`;
  };
  for (const { a, b } of given.joins) {
    const pa = path(a);
    const pb = path(b);
    if (pa === undefined || pb === undefined) continue;
    joints.set(pa, pb);
    joints.set(pb, pa);
    used.add(pa);
    used.add(pb);
  }
  for (const belt of belts) {
    belt.from = joints.get(`${belt.name}.ConveyorAny0`) ?? '';
    belt.to = joints.get(`${belt.name}.ConveyorAny1`) ?? '';
  }

  const wires: PlannedWire[] = [];
  const wiresOf = new Map<string, string[]>();
  if (given.wires.length > 0 && !ctx.unlocked(wireClass))
    refusals.push(`wires: ${catalog.displayName(wireClass)} is not unlocked in this save.`);
  if (given.wires.length > 0 && world.buildable(wireClass) === undefined)
    refusals.push(`wires: the world data has no parts for ${catalog.displayName(wireClass)}.`);
  const byRef = new Map(planned.map((e) => [e.ref, e] as const));
  const powerAt = (p: PortRef): { path: string; at: Vec3 } | undefined => {
    const endpoint = byRef.get(p.ref);
    const part = endpoint?.parts.find((c) => c.name === p.part);
    if (endpoint === undefined || part?.position == null) return undefined;
    return {
      path: `${endpoint.name}.${part.name}`,
      at: add(endpoint.position, rotate(endpoint.rotation, part.position)),
    };
  };
  for (const { source, target } of given.wires) {
    const from = powerAt(source);
    const to = powerAt(target);
    if (from === undefined || to === undefined) continue;
    const shape = wireBetween(from.at, to.at);
    if (typeof shape === 'string') {
      refusals.push(`the wire from ${source.ref} to ${target.ref}: ${shape}.`);
      continue;
    }
    const name = ctx.allocate(wireClass);
    wires.push({ name, source: from.path, target: to.path, shape });
    for (const end of [from.path, to.path]) wiresOf.set(end, [...(wiresOf.get(end) ?? []), name]);
  }
  return { belts, lifts, wires, wiresOf, refusals };
}

const poleClass = 'Build_PowerPoleMk1_C';
const wireClass = 'Build_PowerLine_C';

/**
 * Poles in the line of each row of machines on power, every machine wired from the pole nearest
 * it, the rows strung nearest first from the source.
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
  if (source === undefined || sourcePart === undefined) {
    refusals.push(
      `power: "${request.from}" is not a building of the request or the save with a power connection.`,
    );
    return none;
  }
  for (const className of [poleClass, wireClass]) {
    if (!ctx.unlocked(className))
      refusals.push(`power: ${catalog.displayName(className)} is not unlocked in this save.`);
  }
  const sourcePath = `${source.name}.${sourcePart.name}`;
  if (
    !planned.includes(source) &&
    sourcePart.maxLinks !== null &&
    wiresOn(save, sourcePath) >= sourcePart.maxLinks
  ) {
    refusals.push(`power: ${request.from} already has all ${String(sourcePart.maxLinks)} of its wires.`);
  } else if (!planned.includes(source) && sourcePart.maxLinks === null && wiresOn(save, sourcePath) > 0) {
    refusals.push(`power: ${request.from} already has its wire; string from a pole on its grid instead.`);
    return none;
  }
  const poleBuildable = world.buildable(poleClass);
  const polePart = poleBuildable?.components.find((p) => p.kind === 'power');
  if (poleBuildable === undefined || polePart?.position === null || polePart === undefined) {
    refusals.push('power: no parts data for the power pole.');
    return none;
  }

  const powered = planned.filter(
    (e) =>
      e !== source &&
      (e.drawsMW > 0 || (e.suppliesMW ?? 0) > 0) &&
      e.parts.some((p) => p.kind === 'power' && p.position !== null),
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

  // The machines on power, grouped into rows, each row with its poles in its own line.
  const poleLinks = polePart.maxLinks;
  const poleBox = footprint(poleBuildable);
  if (poleLinks === null || poleBox === undefined) {
    refusals.push('power: the world data has no wire count or footprint for the power pole.');
    return none;
  }
  const machines: PoweredMachine[] = [];
  for (const machine of powered) {
    const part = machine.parts.find((p) => p.kind === 'power' && p.position !== null);
    const buildable = world.buildable(machine.className);
    const box = buildable === undefined ? undefined : footprint(buildable);
    if (part === undefined || box === undefined) continue;
    const q = machine.rotation;
    const yaw = Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z));
    machines.push({
      ref: machine.ref,
      connection: `${machine.name}.${part.name}`,
      socket: portAt(machine, part).position,
      position: machine.position,
      groundZ: machine.groundZ ?? machine.position.z,
      box: boxAt(machine.position, q, box),
      axis: Math.abs(Math.sin(yaw)) < 0.5 ? 'x' : 'y',
    });
  }

  // Each pole has a wire in and one on along the line, and feeds machines with the rest.
  const perPole = poleLinks - 2;
  const sourceAt = portAt(source, sourcePart).position;
  const rows: { label: string; slots: PoleSlot[] }[] = [];
  for (const row of rowsOf(machines)) {
    const first = row[0]?.ref ?? '';
    const last = row.at(-1)?.ref ?? '';
    const label = row.length === 1 ? first : `${first} to ${last}`;
    const slots = poleSlots(row, perPole, poleBox.max.x - poleBox.min.x, sourceAt);
    if (typeof slots === 'string') refusals.push(`power: ${slots}.`);
    else rows.push({ label, slots });
  }

  // String each row from the nearest pole already strung that has a wire to spare, starting from
  // the source, entering the row at its nearer end and running along its poles. A building's own
  // socket takes one wire from the builder, as every machine and generator in the user's saves has.
  const existingOnSource = planned.includes(source) ? 0 : wiresOn(save, sourcePath);
  const sourceLinks = (sourcePart.maxLinks ?? 1) - existingOnSource;
  const strung: { name: string; at: Vec3; linksLeft: number }[] = [
    { name: sourcePath, at: sourceAt, linksLeft: sourceLinks },
  ];
  const connectionAt = (slot: PoleSlot): Vec3 =>
    add(slot.position, polePart.position ?? { x: 0, y: 0, z: 0 });
  const distance = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const left = [...rows];
  while (left.length > 0) {
    let best:
      | { from: (typeof strung)[number]; row: (typeof rows)[number]; reversed: boolean; distance: number }
      | undefined;
    for (const from of strung.filter((n) => n.linksLeft > 0)) {
      for (const row of left) {
        const ends = [row.slots[0], row.slots.at(-1)];
        ends.forEach((slot, i) => {
          if (slot === undefined) return;
          const d = distance(from.at, connectionAt(slot));
          if (best === undefined || d < best.distance) best = { from, row, reversed: i === 1, distance: d };
        });
      }
    }
    if (best === undefined) {
      refusals.push(
        'power: every pole strung so far has all its wires; the machines are too many for one source.',
      );
      break;
    }
    const { from, row, reversed } = best;
    left.splice(left.indexOf(row), 1);
    const slots = reversed ? [...row.slots].reverse() : row.slots;
    let previous = from;
    slots.forEach((slot, i) => {
      const pole: PlannedPole = {
        ref: slots.length === 1 ? `pole for ${row.label}` : `pole ${String(i + 1)} for ${row.label}`,
        name: ctx.allocate(poleClass),
        className: poleClass,
        position: slot.position,
      };
      poles.push(pole);
      const node = { name: `${pole.name}.${polePart.name}`, at: connectionAt(slot), linksLeft: 0 };
      string(previous.name, previous.at, node.name, node.at);
      previous.linksLeft--;
      for (const machine of slot.machines) string(node.name, node.at, machine.connection, machine.socket);
      node.linksLeft = poleLinks - 1 - slot.machines.length;
      strung.push(node);
      previous = node;
    });
  }

  const grid = gridOf(save, source.name);
  const onGrid = gridPower(save, grid, catalog);
  const { drawnMW, uncounted } = onGrid;
  const addedMW = powered.reduce((sum, e) => sum + e.drawsMW, 0);
  const plannedSupply = [...powered, source].reduce(
    (sum, e) => sum + (planned.includes(e) ? (e.suppliesMW ?? 0) : 0),
    0,
  );
  const suppliedMW = onGrid.suppliedMW + plannedSupply;
  const report: PowerReport = {
    source: request.from,
    generators: onGrid.generators.map((n) => n.slice(levelPrefix.length)),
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
