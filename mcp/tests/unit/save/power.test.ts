import { describe, expect, it } from 'vitest';
import { powerGrids } from '../../../src/save/power.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

// mid.sav: sixteen coal generators (75 MW each) on circuit 11, joined through switches that are on
// to the circuits of the factory (12, 14, 16, 19, 20, 44, 55), whose machines draw more at full
// clock than the generators supply; three biomass burners on circuit 1, behind a switch that is off.
describe('power grids as the game runs them', () => {
  it('join the circuits on either side of a switch that is on, and keep apart those behind one that is off', () => {
    const grids = powerGrids(fixtureSave('mid'), sampleCatalog());
    const main = grids.find((g) => g.circuits.includes(55));
    expect(main?.circuits).toEqual([11, 12, 14, 16, 19, 20, 44, 55]);
    expect(main?.generators.filter((g) => g.className === 'Build_GeneratorCoal_C')).toHaveLength(16);
    expect(main?.capacityMW).toBe(1200);
    const behindOff = grids.find((g) => g.circuits.includes(1));
    expect(behindOff?.circuits).toEqual([1]);
    expect(behindOff?.generators.map((g) => g.className)).toEqual([
      'Build_GeneratorBiomass_Automated_C',
      'Build_GeneratorBiomass_Automated_C',
      'Build_GeneratorBiomass_Automated_C',
    ]);
  });

  it('flag a grid that draws more at full clock than it supplies, worst first', () => {
    const grids = powerGrids(fixtureSave('mid'), sampleCatalog());
    const [worst] = grids;
    expect(worst?.circuits).toContain(55);
    expect(worst?.consumptionMW).toBeGreaterThan(1200);
    expect(worst?.headroomMW).toBeCloseTo((worst?.capacityMW ?? 0) - (worst?.consumptionMW ?? 0), 9);
    expect(worst?.headroomMW).toBeLessThan(0);
    expect(grids.every((g, i) => i === 0 || (grids[i - 1]?.headroomMW ?? 0) <= g.headroomMW)).toBe(true);
    expect(grids.some((g) => g.tripped)).toBe(false);
  });
});
