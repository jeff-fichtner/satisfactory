import { describe, expect, it } from 'vitest';
import { planPlacements } from '../../../src/build/layout.js';
import { unlocksOf, type Unlocks } from '../../../src/build/unlocks.js';
import { planNextStep } from '../../../src/start/plan.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav: the next step is Logistics (150 plates, 150 rods, 300 wire), which its own
// smelters and constructors already make within the hour; no free node lies within 300 m of its
// HUB, so the plans reach farther. new-run.sav: nothing unlocked, the next step HUB Upgrade 1
// (10 iron rods), no miners yet.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const tier1 = () => fixtureSave('v12-tier1');

function planned(plan: ReturnType<typeof planNextStep>, unlocks: Unlocks) {
  const r = plan.request;
  if (r === null) throw new Error('nothing to build');
  return planPlacements(
    { save: tier1(), catalog: sampleCatalog(), world: sampleWorld(), unlocks },
    r.placements,
    undefined,
    {
      rows: r.rows,
      banks: r.banks,
      links: r.links,
      structures: r.structures,
      power: r.power,
    },
  );
}

describe('the next step', () => {
  it('builds nothing when the factory already makes what the step costs in time', () => {
    const plan = planNextStep(tier1(), sampleCatalog(), sampleWorld(), unlocksOf(tier1(), sampleCatalog()), {
      reachMetres: 10000,
    });
    expect(plan.step?.displayName).toBe('Logistics');
    expect(plan.parts.every((p) => p.stillToMake === 0)).toBe(true);
    expect([plan.request, plan.sites]).toEqual([null, []]);
  });

  it('plans a site for what is still to make, scaled to what one miner and the fastest belt unlocked carry', () => {
    const plan = planNextStep(tier1(), sampleCatalog(), sampleWorld(), everything, {
      reachMetres: 10000,
      minutes: 1,
    });
    expect(plan.sites.map((s) => [s.ref, s.lines.map((l) => [l.item, l.ratePerMin])])).toEqual([
      ['iron ore site', [['Desc_IronPlate_C', 80]]],
    ]);
    // The node is pure: a Mk.1 miner gives 120 a minute, which a Mk.2 belt carries.
    expect(plan.sites[0]?.notes[0]).toMatch(/^Iron Ore: one miner and its belt carry 120 a minute/);
    expect(planned(plan, everything).refusals).toEqual([]);
  });

  it('lays a direct line where splitters are not unlocked', () => {
    const unlocks = unlocksOf(tier1(), sampleCatalog());
    const plan = planNextStep(tier1(), sampleCatalog(), sampleWorld(), unlocks, {
      reachMetres: 10000,
      minutes: 1,
    });
    expect(plan.sites[0]?.lines.map((l) => [l.item, Math.round(l.ratePerMin * 1000) / 1000])).toEqual([
      ['Desc_IronPlate_C', 20],
    ]);
    expect(planned(plan, unlocks).refusals).toEqual([]);
  });

  it('names what to craft by hand, and builds nothing, until miners are unlocked', () => {
    const save = fixtureSave('new-run');
    const plan = planNextStep(save, sampleCatalog(), sampleWorld(), unlocksOf(save, sampleCatalog()));
    expect(plan.step?.displayName).toBe('HUB Upgrade 1');
    expect(plan.craft).toEqual([{ item: 'Desc_IronRod_C', amount: 10 }]);
    expect(plan.request).toBeNull();
    expect(plan.notes).toEqual([
      "Nothing to build until Miner Mk.1 is unlocked: make this step's parts at the craft bench.",
    ]);
  });

  it('says when no free node lies within reach', () => {
    const plan = planNextStep(tier1(), sampleCatalog(), sampleWorld(), everything, { minutes: 1 });
    expect(plan.notes).toContain(
      'Iron Ore: no free node within 300 m of the HUB; give a longer reach to plan a site farther out.',
    );
    expect(plan.request).toBeNull();
  });
});
