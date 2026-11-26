import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildModel } from '../../../src/save/model.js';
import { computeRates, type RatesResult } from '../../../src/save/rates.js';
import { WorldStore } from '../../../src/world/world.js';
import { fixtureSave, sampleCatalog, type FixtureSave } from '../helpers/data.js';
import { sampleBuild, writeWorld } from '../helpers/world.js';

// Expected values are worked by hand from the game's recipes (per minute at 100%):
// iron plate 30 ingots → 20 plates; iron rod 15 → 15; screw 10 rods → 40 screws;
// reinforced plate 30 plates + 60 screws → 5; rotor 20 rods + 100 screws → 4;
// modular frame 3 reinforced + 12 rods → 2; concrete 45 limestone → 15;
// steel ingot 45 iron ore + 45 coal → 45; coal generator 75 MW: 15 coal and 45 m³ water;
// water extractor 120 m³.
function ratesOf(name: FixtureSave): RatesResult {
  const catalog = sampleCatalog();
  return computeRates(buildModel(fixtureSave(name), catalog), catalog);
}

function rate(result: RatesResult, item: string): RatesResult['rates'][number] {
  const r = result.rates.find((x) => x.item === item);
  if (r === undefined) throw new Error(`no rate for ${item}`);
  return r;
}

describe('computeRates', () => {
  it('turns recipes into per-minute production and consumption', () => {
    const result = ratesOf('early');
    expect(rate(result, 'Desc_IronIngot_C')).toMatchObject({
      producedPerMin: 30,
      consumedPerMin: 0,
      status: 'surplus',
    });
    expect(rate(result, 'Desc_OreIron_C')).toMatchObject({
      producedPerMin: 0,
      consumedPerMin: 30,
      status: 'shortfall',
    });
  });

  it('applies clock speeds and finds shortfalls, surpluses and balance', () => {
    const result = ratesOf('early-later');
    const plates = rate(result, 'Desc_IronPlate_C');
    expect(plates.producedPerMin).toBeCloseTo(40, 3);
    expect(plates.consumedPerMin).toBeCloseTo(24, 3);
    expect(plates.status).toBe('surplus');

    const screws = rate(result, 'Desc_IronScrew_C');
    expect(screws.producedPerMin).toBeCloseTo(120, 3);
    expect(screws.consumedPerMin).toBeCloseTo(120, 3);
    expect(screws.status).toBe('balanced');

    const rods = rate(result, 'Desc_IronRod_C');
    expect(rods.net).toBeCloseTo(-14.4, 3);
    expect(rods.status).toBe('shortfall');

    expect(rate(result, 'Desc_Cement_C').producedPerMin).toBeCloseTo(30, 3);
    expect(rate(result, 'Desc_Stone_C').consumedPerMin).toBeCloseTo(90, 3);
  });

  it('counts generators burning fuel and supplemental water', () => {
    const result = ratesOf('early-later');
    // 8 coal generators at 15 each, plus a foundry making steel ingots (45 coal at 100%) at 133⅓%.
    expect(rate(result, 'Desc_Coal_C').consumedPerMin).toBeCloseTo(8 * 15 + 60, 3);
    const water = rate(result, 'Desc_Water_C');
    expect(water.consumedPerMin).toBeCloseTo(8 * 45, 3);
    expect(water.producedPerMin).toBeCloseTo(3 * 120, 3);
    expect(water.status).toBe('balanced');
  });

  it('lists extractors whose rate needs the node purity from world data', () => {
    const result = ratesOf('early-later');
    expect(result.extractorsWithoutRate).toHaveLength(14);
    expect(result.extractorsWithoutRate[0]?.reason).toMatch(/purity/);
  });

  it("counts extractors at their node's purity from world data", () => {
    // early-later's miners (all Mk.1, 60/min on a normal node): iron on three normal nodes at
    // 100% and one pure node at 60% = 3 × 60 + 120 × 0.6 = 252; limestone on two impure nodes at
    // 150% = 2 × 30 × 1.5 = 90; coal on three normal nodes = 180. Nodes from the world sample.
    const folder = mkdtempSync(join(tmpdir(), 'sf-rates-'));
    try {
      writeWorld(folder);
      const catalog = sampleCatalog();
      const world = new WorldStore(folder).forBuild(sampleBuild);
      const result = computeRates(buildModel(fixtureSave('early-later'), catalog), catalog, world.nodeLookup);
      expect(result.extractorsWithoutRate).toEqual([]);
      expect(rate(result, 'Desc_OreIron_C').producedPerMin).toBeCloseTo(252, 3);
      expect(rate(result, 'Desc_Stone_C')).toMatchObject({ producedPerMin: 90, status: 'balanced' });
      expect(rate(result, 'Desc_Coal_C')).toMatchObject({ producedPerMin: 180, status: 'balanced' });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });

  it('names why an extractor is not counted', () => {
    const catalog = sampleCatalog();
    const model = buildModel(fixtureSave('early-later'), catalog);
    const without = computeRates(model, catalog, undefined, 'none for build 1');
    expect(without.extractorsWithoutRate[0]?.reason).toContain('none for build 1');
    const unknownNode = computeRates(model, catalog, () => undefined);
    expect(unknownNode.extractorsWithoutRate[0]?.reason).toMatch(
      /world data has no resource and purity for Persistent_Level/,
    );
  });

  it('lists shortfalls first', () => {
    const result = ratesOf('early-later');
    const firstOther = result.rates.findIndex((r) => r.status !== 'shortfall');
    expect(result.rates.slice(firstOther).every((r) => r.status !== 'shortfall')).toBe(true);
  });
});
