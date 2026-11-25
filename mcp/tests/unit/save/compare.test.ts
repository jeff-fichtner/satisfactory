import { describe, expect, it } from 'vitest';
import { compareSaves } from '../../../src/save/compare.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

describe('compareSaves', () => {
  it('reports what was built between two saves of a session', () => {
    const diff = compareSaves(fixtureSave('early'), fixtureSave('early-later'), sampleCatalog());
    // early has 2 smelters and no foundations; early-later has 10 smelters and 500 + 56
    // 8x4 foundations (lightweight instances plus placed objects).
    expect(diff.built.find((b) => b.className === 'Build_SmelterMk1_C')?.count).toBe(8);
    expect(diff.built.find((b) => b.className === 'Build_Foundation_8x4_01_C')?.count).toBe(556);
  });

  it('reports new unlocks and stock changes', () => {
    const diff = compareSaves(fixtureSave('early'), fixtureSave('early-later'), sampleCatalog());
    expect(diff.unlocked.length).toBeGreaterThan(0);
    expect(diff.stockDelta.find((s) => s.item === 'Desc_IronPlate_C')?.delta).toBeGreaterThan(0);
  });

  it('reports no differences between a save and itself', () => {
    const diff = compareSaves(fixtureSave('mid'), fixtureSave('mid'), sampleCatalog());
    expect(diff).toMatchObject({
      built: [],
      removed: [],
      changed: [],
      unlocked: [],
      stockDelta: [],
      deliveriesDelta: [],
    });
  });
});
