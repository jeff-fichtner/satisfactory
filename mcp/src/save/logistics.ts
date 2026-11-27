import type { Vec3 } from '../build/props.js';
import { perMinute, type Catalog } from '../gamedata/catalog.js';
import { buildModel } from './model.js';
import { classOf, type RawSave } from './parse.js';
import { refPath } from './props.js';
import type { NodeLookup } from './rates.js';

/**
 * Belts as a save stands, each run of belts and lifts joined end to end from one building to the
 * next, with the flow the buildings feeding it plan to push into it: a machine's solid output at its
 * clock speed, an extractor's at its node's purity, a splitter's inflow shared evenly among the
 * outputs in use (filters and programming are not read), a merger's and a storage's inflow passed
 * on. A run fed by a loop, by storage with nothing coming in, or by an extractor on an unknown node
 * has an unknown flow. A run is overloaded when its flow is more than its slowest belt or lift
 * carries (by more than a hundredth of an item a minute, so a belt run exactly full is not).
 */

export interface BeltLine {
  /** The run's first belt or lift. */
  id: string;
  conveyors: string[];
  /** Its slowest belt or lift. */
  slowest: string;
  capacityPerMin: number;
  from: { building: string; port: string } | null;
  to: { building: string; port: string } | null;
  /** Items a minute pushed into it, or null when unknown. */
  flowPerMin: number | null;
  overloaded: boolean;
  position: Vec3;
}

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));
const partOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1);
const isConveyor = (className: string): boolean =>
  className.startsWith('Build_ConveyorBelt') || className.startsWith('Build_ConveyorLift');
const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;

export function beltLines(save: RawSave, catalog: Catalog, nodes: NodeLookup | undefined): BeltLine[] {
  const classIn = (name: string): string | undefined => {
    const object = save.byInstance(name);
    return object === undefined ? undefined : classOf(object.typePath);
  };
  const joined = (port: string): string | undefined => {
    const component = save.byInstance(port);
    return component === undefined ? undefined : refPath(component, 'mConnectedComponent');
  };

  // Runs: from each conveyor whose input end is not fed by another conveyor, along its output ends.
  const conveyors = save.objects.filter((o) => isConveyor(classOf(o.typePath)));
  const lines: BeltLine[] = [];
  for (const head of conveyors) {
    const feeder = joined(`${head.instanceName}.ConveyorAny0`);
    if (feeder !== undefined && isConveyor(classIn(ownerOf(feeder)) ?? '')) continue;
    const run: string[] = [];
    let at = head.instanceName;
    let end: string | undefined;
    for (let hops = 0; hops < 10000; hops++) {
      run.push(at);
      end = joined(`${at}.ConveyorAny1`);
      if (end === undefined || !isConveyor(classIn(ownerOf(end)) ?? '') || run.includes(ownerOf(end))) break;
      at = ownerOf(end);
    }
    const capacities = run.map((c) => ({
      name: c,
      speed: catalog.buildings.get(classIn(c) ?? '')?.beltItemsPerMinute ?? Infinity,
    }));
    const slowest = capacities.reduce((a, b) => (b.speed < a.speed ? b : a));
    const position = (head as { transform?: { translation: Vec3 } }).transform?.translation ?? {
      x: 0,
      y: 0,
      z: 0,
    };
    lines.push({
      id: head.instanceName,
      conveyors: run,
      slowest: slowest.name,
      capacityPerMin: slowest.speed,
      from: feeder === undefined ? null : { building: ownerOf(feeder), port: partOf(feeder) },
      to:
        end === undefined || isConveyor(classIn(ownerOf(end)) ?? '')
          ? null
          : { building: ownerOf(end), port: partOf(end) },
      flowPerMin: null,
      overloaded: false,
      position,
    });
  }

  // What each building puts out, per output in use.
  const model = new Map(buildModel(save, catalog).buildings.map((b) => [b.id, b]));
  const into = new Map<string, typeof lines>();
  const outOf = new Map<string, typeof lines>();
  for (const line of lines) {
    if (line.to !== null) into.set(line.to.building, [...(into.get(line.to.building) ?? []), line]);
    if (line.from !== null) outOf.set(line.from.building, [...(outOf.get(line.from.building) ?? []), line]);
  }
  const produced = (name: string): number | null => {
    const b = model.get(name);
    if (b === undefined) return null;
    if (b.idle) return 0;
    if (b.kind === 'extractor') {
      const type = catalog.buildings.get(b.className)?.extractor;
      const node = b.extractsFrom === undefined ? undefined : nodes?.(b.extractsFrom);
      if (type == null || node === undefined) return null;
      return (type.itemsPerCycle / type.cycleSeconds) * 60 * b.clockSpeed * purityFactor[node.purity];
    }
    const recipe = b.recipe === undefined ? undefined : catalog.recipes.get(b.recipe);
    if (recipe === undefined) return 0;
    return perMinute(recipe)
      .products.filter((p) => catalog.items.get(p.item)?.form === 'solid')
      .reduce((s, p) => s + p.amount * b.clockSpeed * b.amplification, 0);
  };

  // Flows, building by building, until nothing changes; what a loop feeds stays unknown.
  const flow = new Map<string, number | null>();
  const resolving = new Set<string>();
  const inflow = (name: string): number | null => {
    const lines_ = into.get(name) ?? [];
    let total = 0;
    for (const l of lines_) {
      const f = lineFlow(l);
      if (f === null) return null;
      total += f;
    }
    return total;
  };
  const lineFlow = (line: (typeof lines)[number]): number | null => {
    if (flow.has(line.id)) return flow.get(line.id) ?? null;
    if (line.from === null || resolving.has(line.id)) return null;
    resolving.add(line.id);
    const source = line.from.building;
    const className = classIn(source) ?? '';
    let f: number | null;
    if (className.includes('ConveyorAttachmentSplitter') || className.includes('Splitter')) {
      const total = inflow(source);
      const outs = (outOf.get(source) ?? []).length;
      f = total === null || outs === 0 ? null : total / outs;
    } else if (className.includes('Merger')) {
      f = inflow(source);
    } else if (model.has(source)) {
      const total = produced(source);
      const outs = (outOf.get(source) ?? []).length;
      f = total === null || outs === 0 ? null : total / outs;
    } else if ((into.get(source) ?? []).length > 0) {
      f = inflow(source);
    } else {
      f = null;
    }
    resolving.delete(line.id);
    flow.set(line.id, f);
    return f;
  };

  return lines.map((line) => {
    const f = lineFlow(line);
    return { ...line, flowPerMin: f, overloaded: f !== null && f > line.capacityPerMin + 0.01 };
  });
}
