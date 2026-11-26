import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import { costOf, planTaking, takeFromCopy, unlocksOf } from '../../../src/build/unlocks.js';
import { parseSaveBytes } from '../../../src/save/parse.js';
import { readStock } from '../../../src/save/stock.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';

// v12-tier1.sav has bought the starting recipes, the tutorial (HUB upgrades 1 to 5) and
// milestones 1-1 and 1-3. Its player holds 164 iron rods, 298 wire and 34 concrete; storage
// containers hold 27 more concrete and the depot is empty (the advisor's stock tool on it).
// new-run.sav has bought nothing.

describe('unlocks', () => {
  it('unlock the buildings and recipes of every schematic the save bought', () => {
    const unlocks = unlocksOf(fixtureSave('v12-tier1'), sampleCatalog());
    expect(unlocks.building('Build_SmelterMk1_C')).toBe(true);
    expect(unlocks.building('Build_ConstructorMk1_C')).toBe(true);
    expect(unlocks.building('Build_MinerMk1_C')).toBe(true);
    expect(unlocks.recipe('Recipe_IngotIron_C')).toBe(true);
    expect(unlocks.recipe('Recipe_Screw_C')).toBe(true);
  });

  it('leave locked what no bought schematic unlocks', () => {
    const unlocks = unlocksOf(fixtureSave('v12-tier1'), sampleCatalog());
    expect(unlocks.building('Build_AssemblerMk1_C')).toBe(false);
    expect(unlocks.recipe('Recipe_Alternate_Screw_C')).toBe(false);
    expect(unlocksOf(fixtureSave('new-run'), sampleCatalog()).building('Build_SmelterMk1_C')).toBe(false);
  });

  it('treat a building no recipe builds as locked', () => {
    expect(unlocksOf(fixtureSave('v12-tier1'), sampleCatalog()).building('Build_Nothing_C')).toBe(false);
  });
});

describe('build cost', () => {
  it("adds up each building's build recipe", () => {
    expect(costOf(['Build_SmelterMk1_C', 'Build_SmelterMk1_C'], sampleCatalog())).toEqual([
      { item: 'Desc_IronRod_C', amount: 10 },
      { item: 'Desc_Wire_C', amount: 16 },
    ]);
  });

  it("is taken from the player's inventory when it holds enough", () => {
    const { taken, shortfalls } = planTaking(fixtureSave('v12-tier1'), [
      { item: 'Desc_IronRod_C', amount: 10 },
    ]);
    expect(taken).toEqual([{ item: 'Desc_IronRod_C', amount: 10, fromInventory: 10, fromDepot: 0 }]);
    expect(shortfalls).toEqual([]);
  });

  it('is short by what the inventory and depot lack, naming storage that holds more', () => {
    const save = fixtureSave('v12-tier1');
    const { taken, shortfalls } = planTaking(save, [{ item: 'Desc_Cement_C', amount: 50 }]);
    expect(taken).toEqual([]);
    expect(shortfalls).toHaveLength(1);
    expect(shortfalls[0]).toMatchObject({ item: 'Desc_Cement_C', needed: 50, held: 34, short: 16 });
    expect(shortfalls[0]?.inStorage.reduce((n, s) => n + s.amount, 0)).toBe(27);
  });
});

describe('taking the cost in a copy', () => {
  it("leaves the player's inventory short by exactly what was taken", () => {
    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav')));
    const copy = Parser.ParseSave('copy', bytes.buffer);
    const plan = planTaking(fixtureSave('v12-tier1'), [
      { item: 'Desc_IronRod_C', amount: 10 },
      { item: 'Desc_Wire_C', amount: 298 },
    ]);
    takeFromCopy(copy, plan.taken);
    const parts: Uint8Array[] = [];
    Parser.WriteSave(
      copy,
      (h) => parts.push(h),
      (c) => parts.push(c),
    );
    const after = readStock(
      parseSaveBytes('after', new Uint8Array(Buffer.concat(parts)).buffer),
      sampleCatalog(),
    );
    const before = readStock(fixtureSave('v12-tier1'), sampleCatalog());
    const inventory = (stock: typeof before, item: string): number =>
      stock.find((s) => s.item === item)?.inventory ?? 0;
    expect(inventory(after, 'Desc_IronRod_C')).toBe(inventory(before, 'Desc_IronRod_C') - 10);
    expect(inventory(after, 'Desc_Wire_C')).toBe(0);
    expect(inventory(after, 'Desc_Cable_C')).toBe(inventory(before, 'Desc_Cable_C'));
  });
});
