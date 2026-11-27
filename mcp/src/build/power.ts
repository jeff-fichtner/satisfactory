import type { Catalog } from '../gamedata/catalog.js';
import { classOf, type RawSave } from '../save/parse.js';
import { arrayValues, float } from '../save/props.js';
import type { Vec3, WireInstance } from './props.js';

/**
 * Wires between power connections, and what a power grid in the save supplies and draws. A wire
 * is an entity at its target end whose special properties name the two connections it joins,
 * with each end drawn at its world position; each connection lists its wires. The game builds
 * power circuits from the wires when it loads.
 */

/**
 * The longest wire the builder strings: the game's own limit for wires between poles and
 * buildings. The game files leave it to native code; the user's saves have such wires up to
 * exactly 100 m (and up to 300 m between power towers, which the builder does not place).
 */
export const maxWireLength = 10000;

export interface WireShape {
  /** The wire's position: its target end. */
  position: Vec3;
  instance: WireInstance;
  /** Centimetres. */
  length: number;
}

/** A wire from a source connection's world position to a target's. */
export function wireBetween(source: Vec3, target: Vec3): WireShape | string {
  const length = Math.hypot(source.x - target.x, source.y - target.y, source.z - target.z);
  if (length > maxWireLength) {
    return `the wire would be ${(length / 100).toFixed(1)} m long; the builder strings wires up to ${String(maxWireLength / 100)} m`;
  }
  return {
    position: { ...target },
    instance: {
      locations: [{ ...source }, { ...target }],
      relativeLocations: [
        { x: source.x - target.x, y: source.y - target.y, z: source.z - target.z },
        { x: 0, y: 0, z: 0 },
      ],
    },
    length,
  };
}

interface Endpoint {
  pathName?: string;
}

/** The buildings joined by wires to a starting building, the start included, from the save's wires. */
export function gridOf(save: RawSave, start: string): Set<string> {
  const neighbours = new Map<string, Set<string>>();
  const owner = (path: string): string => path.slice(0, path.lastIndexOf('.'));
  const join = (a: string, b: string): void => {
    const set = neighbours.get(a) ?? new Set<string>();
    set.add(b);
    neighbours.set(a, set);
  };
  for (const wire of save.byClass('Build_PowerLine_C')) {
    const special = wire.specialProperties as { source?: Endpoint; target?: Endpoint };
    const a = special.source?.pathName;
    const b = special.target?.pathName;
    if (a === undefined || b === undefined || a === '' || b === '') continue;
    join(owner(a), owner(b));
    join(owner(b), owner(a));
  }
  const seen = new Set([start]);
  const queue = [start];
  for (let name = queue.pop(); name !== undefined; name = queue.pop()) {
    for (const next of neighbours.get(name) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/**
 * What a grid supplies (generators at full power) and draws (machines at their clock speeds),
 * in MW. Generators are counted whether or not they hold fuel. Generators the game data does
 * not list (the HUB's own burners) cannot be counted and are named instead.
 */
export function gridPower(
  save: RawSave,
  grid: Set<string>,
  catalog: Catalog,
): { suppliedMW: number; drawnMW: number; generators: string[]; uncounted: string[] } {
  let suppliedMW = 0;
  let drawnMW = 0;
  const generators: string[] = [];
  const uncounted: string[] = [];
  for (const name of grid) {
    const object = save.byInstance(name);
    if (object === undefined) continue;
    const type = catalog.buildings.get(classOf(object.typePath));
    if (type === undefined) {
      if (classOf(object.typePath).includes('Generator')) uncounted.push(name);
      continue;
    }
    if (type.powerProduction > 0) {
      suppliedMW += type.powerProduction;
      generators.push(name);
    } else if (type.powerConsumption > 0) {
      const clock = float(object, 'mCurrentPotential', 1);
      drawnMW += type.powerConsumption * clock ** type.powerConsumptionExponent;
    }
  }
  return { suppliedMW, drawnMW, generators, uncounted };
}

/** How many wires a building's power connection holds in the save. */
export function wiresOn(save: RawSave, connection: string): number {
  const component = save.byInstance(connection);
  return component === undefined ? 0 : arrayValues(component, 'mWires').length;
}
