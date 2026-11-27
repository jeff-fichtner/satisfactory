import type { Catalog } from '../gamedata/catalog.js';
import { classOf, type RawSave } from './parse.js';
import { arrayValues, bool, float, refClass } from './props.js';

/**
 * Power grids as the game runs them. The save keeps power circuits split at unconnected wiring and
 * at every power switch; a switch that is on joins the circuits on its two sides into one grid. A
 * grid lists its generators and what they supply at their clock speeds, what its machines draw at
 * theirs, its batteries, and the headroom before it trips. Generators the game data does not list
 * (the HUB's own burners) are named, not counted; a fuel generator with no fuel is listed but
 * supplies nothing.
 */

export interface GridGenerator {
  building: string;
  className: string;
  capacityMW: number;
  fuelled: boolean;
}

export interface PowerGrid {
  /** The lowest id of the circuits it joins. */
  id: number;
  circuits: number[];
  generators: GridGenerator[];
  /** What its fuelled generators supply at their clock speeds. */
  capacityMW: number;
  consumptionMW: number;
  batteries: { count: number; capacityMWh: number; chargeMWh: number };
  headroomMW: number;
  /** A fuse on it has blown. */
  tripped: boolean;
  /** Buildings on it that draw power. */
  consumers: number;
  uncounted: string[];
}

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));

export function powerGrids(save: RawSave, catalog: Catalog): PowerGrid[] {
  const circuits = save.objects
    .filter((o) => o.typePath.endsWith('FGPowerCircuit'))
    .map((c) => ({
      id: Math.round(float(c, 'mCircuitID', 0)),
      tripped: bool(c, 'mIsFuseTriggered'),
      components: (arrayValues(c, 'mComponents') as { pathName?: string }[])
        .map((r) => r.pathName)
        .filter((p): p is string => p !== undefined && p !== ''),
    }));

  // Circuits joined by switches that are on.
  const parent = new Map(circuits.map((c) => [c.id, c.id]));
  const root = (id: number): number => {
    let r = id;
    while (parent.get(r) !== r) r = parent.get(r) ?? r;
    parent.set(id, r);
    return r;
  };
  const circuitOf = new Map(circuits.flatMap((c) => c.components.map((p) => [p, c.id] as const)));
  for (const object of save.objects) {
    if (!classOf(object.typePath).includes('PowerSwitch') || !bool(object, 'mIsSwitchOn')) continue;
    const sides = [
      ...new Set(circuits.flatMap((c) => c.components.filter((p) => ownerOf(p) === object.instanceName))),
    ]
      .map((p) => circuitOf.get(p))
      .filter((id): id is number => id !== undefined);
    for (const id of sides.slice(1)) {
      const [a, b] = [root(sides[0] ?? id), root(id)];
      parent.set(Math.max(a, b), Math.min(a, b));
    }
  }

  const grids = new Map<number, PowerGrid>();
  for (const circuit of circuits) {
    const id = root(circuit.id);
    const grid = grids.get(id) ?? {
      id,
      circuits: [],
      generators: [],
      capacityMW: 0,
      consumptionMW: 0,
      batteries: { count: 0, capacityMWh: 0, chargeMWh: 0 },
      headroomMW: 0,
      tripped: false,
      consumers: 0,
      uncounted: [],
    };
    grids.set(id, grid);
    grid.circuits.push(circuit.id);
    grid.tripped ||= circuit.tripped;
    for (const name of new Set(circuit.components.map(ownerOf))) {
      const object = save.byInstance(name);
      if (object === undefined) continue;
      const className = classOf(object.typePath);
      const type = catalog.buildings.get(className);
      const clock = float(object, 'mCurrentPotential', 1);
      if (type === undefined) {
        if (className.includes('Generator')) grid.uncounted.push(name);
        continue;
      }
      if (type.powerStoreCapacity > 0) {
        grid.batteries.count++;
        grid.batteries.capacityMWh += type.powerStoreCapacity;
        grid.batteries.chargeMWh += float(object, 'mPowerStore', 0);
      } else if (type.powerProduction > 0) {
        const fuelled = type.fuels.length === 0 || refClass(object, 'mCurrentFuelClass') !== undefined;
        const capacityMW = type.powerProduction * clock;
        grid.generators.push({ building: name, className, capacityMW, fuelled });
        if (fuelled) grid.capacityMW += capacityMW;
      } else if (type.powerConsumption > 0) {
        grid.consumers++;
        grid.consumptionMW += type.powerConsumption * clock ** type.powerConsumptionExponent;
      }
    }
  }
  for (const grid of grids.values()) {
    grid.headroomMW = grid.capacityMW - grid.consumptionMW;
    grid.circuits.sort((a, b) => a - b);
  }
  return [...grids.values()].sort((a, b) => a.headroomMW - b.headroomMW);
}
