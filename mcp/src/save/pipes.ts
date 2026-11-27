import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import * as highsModule from 'highs';
import type { Vec3 } from '../build/props.js';
import { perMinute, type Catalog } from '../gamedata/catalog.js';
import { buildModel } from './model.js';
import { classOf, type RawSave } from './parse.js';
import { refPath } from './props.js';
import type { NodeLookup } from './rates.js';

/**
 * Pipes as a save stands. A run is a chain of pipe pieces from one fitting or building port to the
 * next. Each network (runs joined at junctions, pumps, valves and tanks) has its supplies (pumps
 * and extractors at their clock speeds, machines' fluid products) and demands (machines' fluid
 * ingredients, generators' fluid fuel and water). The flow along each run is the routing that
 * meets the demands (scaled down when supplies fall short) with the most loaded pipe as low as
 * possible, found as a linear program; in a network without a loop that is the only routing. A run
 * is overloaded when that flow is more than its slowest pipe carries, so no routing would fit.
 */

/** HiGHS as its ES module exports it: a loader whose solver takes a CPLEX LP model. */
const loadHighs = (
  highsModule as unknown as {
    default: () => Promise<{
      solve: (lp: string) => { Status: string; Columns: Record<string, { Primal?: number } | undefined> };
    }>;
  }
).default;

export interface PipeRun {
  /** The run's first pipe piece. */
  id: string;
  pipes: string[];
  slowest: string;
  capacityPerMin: number;
  /** Cubic metres a minute through it, or null when unknown. */
  flowPerMin: number | null;
  overloaded: boolean;
  position: Vec3;
}

interface Transformed {
  transform?: { translation: Vec3 };
}

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));
const partOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1);
const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;
const fluid = (catalog: Catalog, item: string): boolean => {
  const form = catalog.items.get(item)?.form;
  return form === 'liquid' || form === 'gas';
};

export async function pipeRuns(
  save: RawSave,
  catalog: Catalog,
  nodes: NodeLookup | undefined,
): Promise<PipeRun[]> {
  const classIn = (name: string): string | undefined => {
    const object = save.byInstance(name);
    return object === undefined ? undefined : classOf(object.typePath);
  };
  const isPipe = (name: string): boolean =>
    catalog.buildings.get(classIn(name) ?? '')?.pipeFlowPerMinute != null;
  const joined = (port: string): string | undefined => {
    const component = save.byInstance(port);
    return component === undefined ? undefined : refPath(component, 'mConnectedComponent');
  };
  const pipes = save.objects.filter(
    (o) => catalog.buildings.get(classOf(o.typePath))?.pipeFlowPerMinute != null,
  );

  // Runs: from each end of a pipe piece not joined to another piece, along the pieces.
  const ends = ['PipelineConnection0', 'PipelineConnection1'];
  const seen = new Set<string>();
  const runs: { id: string; pipes: string[]; nodes: (string | undefined)[]; position: Vec3 }[] = [];
  for (const head of pipes) {
    if (seen.has(head.instanceName)) continue;
    const outward = ends.map((e) => joined(`${head.instanceName}.${e}`));
    const startEnd = outward.findIndex((p) => p === undefined || !isPipe(ownerOf(p)));
    if (startEnd < 0) continue;
    const chain = [head.instanceName];
    seen.add(head.instanceName);
    let at = head.instanceName;
    let leaving = ends[1 - startEnd] ?? 'PipelineConnection1';
    let far: string | undefined;
    for (let hops = 0; hops < 10000; hops++) {
      far = joined(`${at}.${leaving}`);
      if (far === undefined || !isPipe(ownerOf(far)) || seen.has(ownerOf(far))) break;
      at = ownerOf(far);
      chain.push(at);
      seen.add(at);
      leaving = partOf(far) === 'PipelineConnection0' ? 'PipelineConnection1' : 'PipelineConnection0';
    }
    const near = outward[startEnd];
    const nodeOf = (port: string | undefined): string | undefined => {
      if (port === undefined || isPipe(ownerOf(port))) return undefined;
      const owner = ownerOf(port);
      // Fittings pass fluid through; a building's ports are each their own node.
      return catalog.buildings.get(classIn(owner) ?? '')?.category.startsWith('BuildablePipe') === true ||
        (classIn(owner) ?? '').includes('Pipe') ||
        (classIn(owner) ?? '').includes('Valve')
        ? owner
        : port;
    };
    runs.push({
      id: head.instanceName,
      pipes: chain,
      nodes: [nodeOf(near), nodeOf(far)],
      position: (head as SaveObject & Transformed).transform?.translation ?? { x: 0, y: 0, z: 0 },
    });
  }

  // What each building port supplies (+) or demands (−), in cubic metres a minute.
  const balance = new Map<string, number>();
  const add = (port: string, amount: number): void => {
    balance.set(port, (balance.get(port) ?? 0) + amount);
  };
  // A machine's pipe ports are named for their way; an extractor's and a generator's, which go one
  // way only, are not (FGPipeConnectionFactory).
  const portsOf = (name: string, kind: 'Input' | 'Output' | 'any'): string[] =>
    [...new Set(runs.flatMap((r) => r.nodes))]
      .filter(
        (n): n is string =>
          n !== undefined && ownerOf(n) === name && (kind === 'any' || partOf(n).includes(kind)),
      )
      .sort((a, b) => a.localeCompare(b));
  for (const b of buildModel(save, catalog).buildings) {
    if (b.idle) continue;
    const type = catalog.buildings.get(b.className);
    if (type === undefined) continue;
    if (b.kind === 'extractor' && type.extractor !== null) {
      const node = b.extractsFrom === undefined ? undefined : nodes?.(b.extractsFrom);
      const water = b.className === 'Build_WaterPump_C';
      if (!water && node === undefined) continue;
      const resource = water ? 'Desc_Water_C' : (node?.resource ?? '');
      if (!fluid(catalog, resource)) continue;
      const rate =
        ((type.extractor.itemsPerCycle / type.extractor.cycleSeconds) *
          60 *
          b.clockSpeed *
          (water ? 1 : purityFactor[node?.purity ?? 'normal'])) /
        1000;
      for (const port of portsOf(b.id, 'any')) add(port, rate / portsOf(b.id, 'any').length);
      continue;
    }
    if (b.kind === 'generator') {
      const ins = portsOf(b.id, 'any');
      const mw = type.powerProduction * b.clockSpeed;
      const water = (type.supplementalToPowerRatio * mw * 60) / 1000;
      const fuel =
        b.fuel !== undefined && fluid(catalog, b.fuel)
          ? (mw * 60) / (catalog.items.get(b.fuel)?.energyValue ?? Infinity)
          : 0;
      for (const port of ins) add(port, -(water + fuel) / ins.length);
      continue;
    }
    const recipe = b.recipe === undefined ? undefined : catalog.recipes.get(b.recipe);
    if (recipe === undefined) continue;
    const rates = perMinute(recipe);
    const into = rates.ingredients.filter((i) => fluid(catalog, i.item));
    const out = rates.products.filter((p) => fluid(catalog, p.item));
    portsOf(b.id, 'Input').forEach((port, i) => {
      const f = into[i];
      if (f !== undefined) add(port, -f.amount * b.clockSpeed);
    });
    portsOf(b.id, 'Output').forEach((port, i) => {
      const f = out[i];
      if (f !== undefined) add(port, f.amount * b.clockSpeed);
    });
  }

  // Flows network by network: the routing that keeps the most loaded pipe as low as possible, with
  // the supplies meeting the demands (scaled down when the supplies fall short).
  const highs = await loadHighs();
  const flows = runs.map((): number | null => null);
  const seenRun = runs.map(() => false);
  const adjacency = new Map<string, number[]>();
  runs.forEach((r, i) => {
    for (const n of r.nodes) if (n !== undefined) adjacency.set(n, [...(adjacency.get(n) ?? []), i]);
  });
  for (let start = 0; start < runs.length; start++) {
    if (seenRun[start] === true) continue;
    const members: number[] = [];
    const memberNodes = new Set<string>();
    const stack = [start];
    seenRun[start] = true;
    while (stack.length > 0) {
      const r = stack.pop() ?? 0;
      members.push(r);
      for (const n of runs[r]?.nodes ?? []) {
        if (n === undefined) continue;
        memberNodes.add(n);
        for (const next of adjacency.get(n) ?? [])
          if (seenRun[next] !== true) {
            seenRun[next] = true;
            stack.push(next);
          }
      }
    }
    const nodeList = [...memberNodes];
    const supply = nodeList.map((n) => Math.max(0, balance.get(n) ?? 0));
    const demand = nodeList.map((n) => Math.max(0, -(balance.get(n) ?? 0)));
    const totalSupply = supply.reduce((s, v) => s + v, 0);
    const totalDemand = demand.reduce((s, v) => s + v, 0);
    if (totalSupply === 0 || totalDemand === 0) {
      for (const r of members) flows[r] = 0;
      continue;
    }
    const share = Math.min(1, totalSupply / totalDemand);
    const capacity = (r: number): number =>
      Math.min(
        ...(runs[r]?.pipes ?? []).map(
          (p) => catalog.buildings.get(classIn(p) ?? '')?.pipeFlowPerMinute ?? Infinity,
        ),
      );
    const f = (k: number): string => `f${String(k)}`;
    const s = (k: number): string => `s${String(k)}`;
    const rows: string[] = [];
    members.forEach((r, k) => {
      const c = capacity(r);
      rows.push(
        ` u${String(k)}: ${f(k)} - ${String(c)} t <= 0`,
        ` l${String(k)}: ${f(k)} + ${String(c)} t >= 0`,
      );
    });
    nodeList.forEach((n, j) => {
      const terms: string[] = [];
      members.forEach((r, k) => {
        const [a, b] = runs[r]?.nodes ?? [];
        if (b === n) terms.push(`+ ${f(k)}`);
        if (a === n) terms.push(`- ${f(k)}`);
      });
      if ((supply[j] ?? 0) > 0) terms.push(`+ ${s(j)}`);
      rows.push(` n${String(j)}: ${terms.join(' ') || `0 ${f(0)}`} = ${String((demand[j] ?? 0) * share)}`);
    });
    const lp = [
      'Minimize',
      ' obj: t',
      'Subject To',
      ...rows,
      'Bounds',
      ...members.map((_, k) => ` ${f(k)} free`),
      ...nodeList.flatMap((_, j) => ((supply[j] ?? 0) > 0 ? [` 0 <= ${s(j)} <= ${String(supply[j])}`] : [])),
      ' t >= 0',
      'End',
    ].join('\n');
    const solution = highs.solve(lp);
    if (solution.Status !== 'Optimal') continue;
    members.forEach((r, k) => {
      flows[r] = Math.abs(solution.Columns[f(k)]?.Primal ?? 0);
    });
  }

  return runs.map((r, i) => {
    const capacities = r.pipes.map((p) => ({
      name: p,
      speed: catalog.buildings.get(classIn(p) ?? '')?.pipeFlowPerMinute ?? Infinity,
    }));
    const slowest = capacities.reduce((x, y) => (y.speed < x.speed ? y : x));
    const flow = flows[i] ?? null;
    return {
      id: r.id,
      pipes: r.pipes,
      slowest: slowest.name,
      capacityPerMin: slowest.speed,
      flowPerMin: flow,
      overloaded: flow !== null && flow > slowest.speed + 0.01,
      position: r.position,
    };
  });
}
