import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { pipeRuns } from '../../../src/save/pipes.js';
import { readSave } from '../../../src/save/parse.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// mid.sav: water extractors feed coal generators (45 m³ of water a minute each at 75 MW) through
// Mk.1 pipes (300 m³ a minute) joined in looped manifolds; an oil extractor feeds refineries.
const nodes = () => sampleWorld().nodeLookup;

describe('pipe flow as the save stands', () => {
  it("routes each network's fluid from its supplies to its demands, every run's flow known", async () => {
    const runs = await pipeRuns(fixtureSave('mid'), sampleCatalog(), nodes());
    expect(runs.length).toBeGreaterThan(50);
    expect(runs.every((r) => r.flowPerMin !== null && r.flowPerMin >= 0)).toBe(true);
    expect(runs.filter((r) => r.flowPerMin === 45).length).toBeGreaterThan(5);
    expect(runs.every((r) => r.capacityPerMin === 300)).toBe(true);
    expect(runs.some((r) => r.overloaded)).toBe(false);
  });

  it('flags a pipe that no routing keeps within its capacity', async () => {
    // The same save with every coal generator and water extractor at 250%: each generator wants
    // 112.5 m³ of water a minute and each extractor gives 300, more than the manifolds carry.
    const save = readSave(join(fixturesDir, 'mid.sav'));
    for (const g of [...save.byClass('Build_GeneratorCoal_C'), ...save.byClass('Build_WaterPump_C')]) {
      const potential = (g.properties as Record<string, { value: number } | undefined>).mCurrentPotential;
      if (potential === undefined)
        (g.properties as Record<string, unknown>).mCurrentPotential = { value: 2.5 };
      else potential.value = 2.5;
    }
    const runs = await pipeRuns(save, sampleCatalog(), nodes());
    const over = runs.filter((r) => r.overloaded);
    expect(over.length).toBeGreaterThan(0);
    expect(over.every((r) => (r.flowPerMin ?? 0) > r.capacityPerMin)).toBe(true);
  });
});
