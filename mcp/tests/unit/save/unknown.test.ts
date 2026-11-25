import { describe, expect, it } from 'vitest';
import type { Catalog } from '../../../src/gamedata/catalog.js';
import { buildModel } from '../../../src/save/model.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

describe('content missing from the game data', () => {
  it('is reported by internal name and does not stop the rest', () => {
    // A catalog without smelters stands in for a save holding a modded building.
    const full = sampleCatalog();
    const catalog: Catalog = {
      ...full,
      buildings: new Map([...full.buildings].filter(([name]) => name !== 'Build_SmelterMk1_C')),
    };
    const model = buildModel(fixtureSave('early-later'), catalog);
    expect(model.unknown).toContainEqual({ className: 'Build_SmelterMk1_C', count: 10 });
    expect(model.counts.find((c) => c.className === 'Build_ConstructorMk1_C')?.count).toBe(27);
    expect(model.counts.find((c) => c.className === 'Build_SmelterMk1_C')).toMatchObject({
      known: false,
      count: 10,
    });
  });
});
