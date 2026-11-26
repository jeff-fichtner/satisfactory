import type { Catalog } from '../gamedata/catalog.js';
import type { Building, SaveModel } from './model.js';

/** Production and consumption of one item across a save, per minute. */
export interface ItemRate {
  item: string;
  displayName: string;
  producedPerMin: number;
  consumedPerMin: number;
  net: number;
  status: 'shortfall' | 'surplus' | 'balanced';
}

export interface RatesResult {
  rates: ItemRate[];
  /** Extractors whose output cannot be worked out yet, with why. */
  extractorsWithoutRate: { id: string; className: string; reason: string }[];
  /** Running buildings whose type or recipe the game data does not describe. */
  notCounted: { id: string; className: string; reason: string }[];
}

/** Resource and purity of the node an extractor sits on, when known. */
export type NodeLookup = (
  nodeId: string,
) => { resource: string; purity: 'impure' | 'normal' | 'pure' } | undefined;

const purityFactor = { impure: 0.5, normal: 1, pure: 2 } as const;

/** Rates below this many items (or m³) per minute count as zero. */
const tolerance = 0.001;

class Ledger {
  private readonly produced = new Map<string, number>();
  private readonly consumed = new Map<string, number>();
  produce(item: string, perMin: number): void {
    this.produced.set(item, (this.produced.get(item) ?? 0) + perMin);
  }
  consume(item: string, perMin: number): void {
    this.consumed.set(item, (this.consumed.get(item) ?? 0) + perMin);
  }
  rates(catalog: Catalog): ItemRate[] {
    const items = new Set([...this.produced.keys(), ...this.consumed.keys()]);
    const order = { shortfall: 0, surplus: 1, balanced: 2 };
    return [...items]
      .map((item) => {
        const producedPerMin = this.produced.get(item) ?? 0;
        const consumedPerMin = this.consumed.get(item) ?? 0;
        const net = producedPerMin - consumedPerMin;
        const status: ItemRate['status'] =
          net < -tolerance ? 'shortfall' : net > tolerance ? 'surplus' : 'balanced';
        return { item, displayName: catalog.displayName(item), producedPerMin, consumedPerMin, net, status };
      })
      .sort((a, b) => order[a.status] - order[b.status] || Math.abs(b.net) - Math.abs(a.net));
  }
}

function addManufacturer(b: Building, catalog: Catalog, ledger: Ledger, out: RatesResult): void {
  const recipe = b.recipe === undefined ? undefined : catalog.recipes.get(b.recipe);
  if (recipe === undefined || recipe.durationSeconds <= 0) {
    out.notCounted.push({
      id: b.id,
      className: b.className,
      reason: `recipe ${b.recipe ?? '?'} not in game data`,
    });
    return;
  }
  const cyclesPerMin = (60 / recipe.durationSeconds) * b.clockSpeed;
  for (const { item, amount } of recipe.ingredients) ledger.consume(item, amount * cyclesPerMin);
  for (const { item, amount } of recipe.products)
    ledger.produce(item, amount * cyclesPerMin * b.amplification);
}

function addGenerator(b: Building, catalog: Catalog, ledger: Ledger, out: RatesResult): void {
  const type = catalog.buildings.get(b.className);
  const fuelItem = b.fuel === undefined ? undefined : catalog.items.get(b.fuel);
  const fuel = type?.fuels.find((f) => f.fuel === b.fuel);
  if (type === undefined || fuelItem === undefined || fuel === undefined || fuelItem.energyValue <= 0) {
    out.notCounted.push({
      id: b.id,
      className: b.className,
      reason: `fuel ${b.fuel ?? '?'} not in game data`,
    });
    return;
  }
  // Nominal output: the generator at full power for its clock speed.
  const megawatts = type.powerProduction * b.clockSpeed;
  const fuelPerMin = (megawatts * 60) / fuelItem.energyValue;
  ledger.consume(fuelItem.className, fuelPerMin);
  if (fuel.supplemental !== undefined) {
    // The ratio is litres per second per MW; rates are in m³ per minute.
    ledger.consume(fuel.supplemental, (megawatts * type.supplementalToPowerRatio * 60) / 1000);
  }
  if (fuel.byproduct !== undefined && fuel.byproductAmount !== undefined) {
    ledger.produce(fuel.byproduct, fuelPerMin * fuel.byproductAmount);
  }
}

function addExtractor(
  b: Building,
  catalog: Catalog,
  ledger: Ledger,
  out: RatesResult,
  nodes: NodeLookup | undefined,
  withoutWorld: string,
): void {
  const type = catalog.buildings.get(b.className);
  const extractor = type?.extractor;
  if (type === undefined || extractor === null || extractor === undefined) {
    out.notCounted.push({ id: b.id, className: b.className, reason: 'extractor not in game data' });
    return;
  }
  const perMinAtNormal = (extractor.itemsPerCycle / extractor.cycleSeconds) * 60 * b.clockSpeed;
  if (type.category === 'BuildableWaterPump') {
    // Water extractors sit on water volumes, which have no purity; output is in litres.
    ledger.produce('Desc_Water_C', perMinAtNormal / 1000);
    return;
  }
  if (nodes === undefined) {
    out.extractorsWithoutRate.push({
      id: b.id,
      className: b.className,
      reason: `the node resource and purity come from world data: ${withoutWorld}`,
    });
    return;
  }
  const node = b.extractsFrom === undefined ? undefined : nodes(b.extractsFrom);
  if (node === undefined) {
    out.extractorsWithoutRate.push({
      id: b.id,
      className: b.className,
      reason: `world data has no resource and purity for ${b.extractsFrom ?? 'its node'}`,
    });
    return;
  }
  const form = catalog.items.get(node.resource)?.form;
  const units = form === 'liquid' || form === 'gas' ? 1000 : 1;
  ledger.produce(node.resource, (perMinAtNormal * purityFactor[node.purity]) / units);
}

/**
 * Nominal per-minute production and consumption of every item: each running building's
 * recipe at its clock speed, with somersloop amplification on outputs, generators at full
 * power, and extractors at their node's purity. Without `nodes`, extractors on resource nodes
 * are listed as not counted, with `withoutWorld` saying why.
 */
export function computeRates(
  model: SaveModel,
  catalog: Catalog,
  nodes?: NodeLookup,
  withoutWorld = 'none is loaded',
): RatesResult {
  const ledger = new Ledger();
  const out: RatesResult = { rates: [], extractorsWithoutRate: [], notCounted: [] };
  for (const b of model.buildings) {
    if (b.idle) continue;
    if (b.kind === 'manufacturer') addManufacturer(b, catalog, ledger, out);
    else if (b.kind === 'generator') addGenerator(b, catalog, ledger, out);
    else if (b.kind === 'extractor') addExtractor(b, catalog, ledger, out, nodes, withoutWorld);
  }
  out.rates = ledger.rates(catalog);
  return out;
}
