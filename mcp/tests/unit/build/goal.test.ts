import { describe, expect, it } from 'vitest';
import { planProduction } from '../../../src/build/goal.js';
import { unlocksOf, type Unlocks } from '../../../src/build/unlocks.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

// Rates per machine at 100% from the game data: a smelter makes 30 iron ingots from 30 ore; a
// constructor makes 20 iron plates from 30 ingots, 15 rods from 15 ingots, or 40 screws from 10
// rods (Cast Screws: 50 from 12.5 ingots); an assembler makes 5 reinforced plates from 30
// plates and 60 screws.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const stage = (plan: ReturnType<typeof planProduction>, item: string) =>
  plan.stages.find((s) => s.item === item);

describe('production math', () => {
  it('works out 60 iron plates a minute: 3 constructors, 3 smelters, 90 ore', () => {
    const plan = planProduction(sampleCatalog(), unlocksOf(fixtureSave('v12-tier1'), sampleCatalog()), {
      item: 'Iron Plate',
      ratePerMin: 60,
    });
    expect(plan.refusals).toEqual([]);
    expect(plan.stages.map((s) => [s.item, s.machine, s.machines, s.clockSpeed])).toEqual([
      ['Desc_IronPlate_C', 'Build_ConstructorMk1_C', 3, 1],
      ['Desc_IronIngot_C', 'Build_SmelterMk1_C', 3, 1],
    ]);
    expect(plan.raw).toEqual([{ item: 'Desc_OreIron_C', amount: 90 }]);
  });

  it('runs a line of identical machines at equal clock speed when the rate does not divide', () => {
    const plan = planProduction(sampleCatalog(), everything, { item: 'Iron Plate', ratePerMin: 50 });
    expect(stage(plan, 'Desc_IronPlate_C')).toMatchObject({ machines: 3, perMinute: 50 });
    expect(stage(plan, 'Desc_IronPlate_C')?.clockSpeed).toBeCloseTo(50 / 60, 12);
    expect(stage(plan, 'Desc_IronIngot_C')?.machines).toBe(3);
    expect(stage(plan, 'Desc_IronIngot_C')?.clockSpeed).toBeCloseTo(75 / 90, 12);
  });

  it('adds up what several stages need of one item: 5 reinforced plates a minute', () => {
    const plan = planProduction(sampleCatalog(), everything, {
      item: 'Reinforced Iron Plate',
      ratePerMin: 5,
    });
    expect(plan.refusals).toEqual([]);
    expect(stage(plan, 'Desc_IronPlateReinforced_C')).toMatchObject({ machines: 1, clockSpeed: 1 });
    expect(stage(plan, 'Desc_IronScrew_C')).toMatchObject({ machines: 2, clockSpeed: 0.75 });
    expect(stage(plan, 'Desc_IronRod_C')).toMatchObject({ machines: 1, clockSpeed: 1 });
    expect(stage(plan, 'Desc_IronPlate_C')).toMatchObject({ machines: 2, clockSpeed: 0.75 });
    // Plates take 45 ingots and rods 15.
    expect(stage(plan, 'Desc_IronIngot_C')).toMatchObject({ machines: 2, clockSpeed: 1, perMinute: 60 });
    expect(plan.raw).toEqual([{ item: 'Desc_OreIron_C', amount: 60 }]);
  });

  it('uses a recipe named for an item, and only unlocked recipes', () => {
    const cast = planProduction(sampleCatalog(), everything, {
      item: 'Desc_IronScrew_C',
      ratePerMin: 40,
      recipes: { Desc_IronScrew_C: 'Recipe_Alternate_Screw_C' },
    });
    expect(stage(cast, 'Desc_IronScrew_C')).toMatchObject({ machines: 1, clockSpeed: 0.8 });
    expect(stage(cast, 'Desc_IronIngot_C')?.clockSpeed).toBeCloseTo(10 / 30, 12);

    const locked = planProduction(sampleCatalog(), unlocksOf(fixtureSave('v12-tier1'), sampleCatalog()), {
      item: 'Desc_IronScrew_C',
      ratePerMin: 40,
      recipes: { Desc_IronScrew_C: 'Recipe_Alternate_Screw_C' },
    });
    expect(locked.refusals).toEqual(['Alternate: Cast Screws is not unlocked in this save.']);
  });

  it('names an item it does not know and a rate that is not above 0', () => {
    expect(
      planProduction(sampleCatalog(), everything, { item: 'Unobtainium', ratePerMin: 1 }).refusals,
    ).toEqual(['"Unobtainium" is not an item in the game data.']);
    expect(
      planProduction(sampleCatalog(), everything, { item: 'Iron Plate', ratePerMin: 0 }).refusals,
    ).toEqual(['the rate is 0 a minute; give one above 0.']);
  });
});
