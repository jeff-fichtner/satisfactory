import { describe, expect, it } from 'vitest';
import { partsOf } from '../../../src/start/parts.js';
import { unlockPath } from '../../../src/start/path.js';
import { readStock } from '../../../src/save/stock.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav holds iron rods, wire and a few iron plates (inventory and containers); new-run.sav
// holds nothing. HUB Upgrade 1 costs 10 iron rods; the constructor comes with HUB Upgrade 3.
const partsFor = (name: 'new-run' | 'v12-tier1', minutes = 60) => {
  const save = fixtureSave(name);
  return partsOf(
    unlockPath(save, sampleCatalog(), sampleWorld()),
    save,
    sampleCatalog(),
    sampleWorld(),
    minutes,
  );
};

describe("each step's parts", () => {
  it('count what the user holds toward the nearest steps first, then what is still to make', () => {
    const [logistics] = partsFor('v12-tier1');
    const held = new Map(readStock(fixtureSave('v12-tier1'), sampleCatalog()).map((s) => [s.item, s.total]));
    expect(logistics?.step).toBe('Schematic_1-2_C');
    for (const part of logistics?.parts ?? []) {
      expect(part.held).toBe(Math.min(held.get(part.item) ?? 0, part.needed));
      expect(part.stillToMake).toBe(Math.max(0, part.needed - part.held - part.madePerMin * 60));
    }
  });

  it('never ask for less than nothing still to make', () => {
    for (const step of partsFor('v12-tier1', 100000)) {
      for (const part of step.parts) expect(part.stillToMake).toBeGreaterThanOrEqual(0);
    }
  });

  it('make a part at the craft bench until the path unlocks a machine for it, then in the machine', () => {
    // HUB Upgrade 5 costs 75 iron rods and comes after HUB Upgrade 3 unlocks the constructor.
    const path = unlockPath(fixtureSave('new-run'), sampleCatalog(), sampleWorld());
    const steps = partsFor('new-run');
    const rods = (i: number) => steps[i]?.parts.find((p) => p.item === 'Desc_IronRod_C')?.how;
    expect(rods(0)).toEqual({ kind: 'craft bench', recipe: 'Recipe_IronRod_C' });
    const fifth = path.steps.findIndex((s) => s.displayName === 'HUB Upgrade 5');
    expect(rods(fifth)).toEqual({
      kind: 'machine',
      recipe: 'Recipe_IronRod_C',
      machine: 'Build_ConstructorMk1_C',
    });
  });
});
