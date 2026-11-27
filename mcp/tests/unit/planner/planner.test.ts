import { describe, expect, it } from 'vitest';
import { unlocksOf } from '../../../src/build/unlocks.js';
import { planProductionLp } from '../../../src/planner/planner.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

// Hand-checked from the sample game data: a smelter makes 30 iron ingots a minute from 30 ore; a
// constructor 20 plates from 30 ingots, 15 rods from 15 ingots, 40 screws from 10 rods; the
// alternate screw recipe makes 50 screws from 12.5 ingots. Smelters and constructors draw 4 MW.
const catalog = sampleCatalog();
const machine = (plan: Awaited<ReturnType<typeof planProductionLp>>, recipe: string) =>
  plan.recipes.find((r) => r.recipe === recipe);

describe('production plans', () => {
  it('plans machines, clock speeds, raw resources and power for a target', async () => {
    const plan = await planProductionLp(catalog, { targets: [{ item: 'Desc_IronPlate_C', ratePerMin: 10 }] });
    expect(plan.raw).toEqual([{ item: 'Desc_OreIron_C', amount: 15 }]);
    expect(machine(plan, 'Recipe_IronPlate_C')).toMatchObject({ machines: 1, clockSpeed: 0.5 });
    expect(machine(plan, 'Recipe_IngotIron_C')).toMatchObject({ machines: 1, clockSpeed: 0.5 });
    const each = (c: string) => {
      const type = catalog.buildings.get(c);
      return (type?.powerConsumption ?? 0) * 0.5 ** (type?.powerConsumptionExponent ?? 1);
    };
    expect(plan.powerMW).toBeCloseTo(each('Build_ConstructorMk1_C') + each('Build_SmelterMk1_C'), 6);
    expect(plan.blocked).toEqual([]);
  });

  it('chooses the recipes the goal asks for: fewest raw resources, machines or power', async () => {
    const target = [{ item: 'Desc_IronScrew_C', ratePerMin: 50 }];
    const raw = await planProductionLp(catalog, { targets: target });
    expect(raw.raw).toEqual([{ item: 'Desc_OreIron_C', amount: 12.5 }]);
    for (const goal of ['machines', 'power'] as const) {
      const plan = await planProductionLp(catalog, { targets: target, goal });
      expect(machine(plan, 'Recipe_Alternate_Screw_C')).toMatchObject({ machines: 1, clockSpeed: 1 });
      expect(machine(plan, 'Recipe_Screw_C')).toBeUndefined();
    }
  });

  it('honours recipes to avoid and recipes to use', async () => {
    const target = [{ item: 'Desc_IronScrew_C', ratePerMin: 50 }];
    const avoided = await planProductionLp(catalog, {
      targets: target,
      goal: 'machines',
      avoid: ['Recipe_Alternate_Screw_C'],
    });
    expect(machine(avoided, 'Recipe_Screw_C')?.runs).toBeCloseTo(1.25, 9);
    const used = await planProductionLp(catalog, {
      targets: target,
      goal: 'machines',
      use: ['Recipe_Screw_C'],
    });
    expect(machine(used, 'Recipe_Alternate_Screw_C')).toBeUndefined();
  });

  it("keeps to a save's unlocks, naming what a blocked target needs unlocked", async () => {
    const unlocks = unlocksOf(fixtureSave('v12-tier1'), catalog);
    const plan = await planProductionLp(catalog, {
      targets: [{ item: 'Desc_Rotor_C', ratePerMin: 4 }],
      unlocks,
    });
    const unlocking = [...catalog.schematics.values()]
      .filter((s) => s.unlocksRecipes.includes('Recipe_Rotor_C'))
      .map((s) => s.className);
    expect(plan.blocked).toEqual([{ item: 'Desc_Rotor_C', unlockedBy: unlocking }]);
    expect(unlocking.length).toBeGreaterThan(0);
    const plates = await planProductionLp(catalog, {
      targets: [{ item: 'Desc_IronScrew_C', ratePerMin: 50 }],
      goal: 'machines',
      unlocks,
    });
    expect(machine(plates, 'Recipe_Alternate_Screw_C')).toBeUndefined();
  });

  it('shares intermediates between targets, and plans a quantity over a time as its rate', async () => {
    const both = await planProductionLp(catalog, {
      targets: [
        { item: 'Desc_IronPlate_C', ratePerMin: 10 },
        { item: 'Desc_IronRod_C', quantity: 600, minutes: 60 },
      ],
    });
    expect(both.recipes.filter((r) => r.recipe === 'Recipe_IngotIron_C')).toHaveLength(1);
    expect(machine(both, 'Recipe_IngotIron_C')?.runs).toBeCloseTo((15 + 10) / 30, 9);
    expect(both.raw).toEqual([{ item: 'Desc_OreIron_C', amount: 25 }]);
  });
});
