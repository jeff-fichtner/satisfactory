import { describe, expect, it } from 'vitest';
import { readStock } from '../../../src/save/stock.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

// Values read from the fixture's inventories with the parser directly.
describe('readStock', () => {
  it('reports containers, player inventory and the dimensional depot separately and in total', () => {
    const stock = readStock(fixtureSave('early-later'), sampleCatalog());
    const plates = stock.find((s) => s.item === 'Desc_IronPlate_C');
    expect(plates).toMatchObject({ containers: 4861, depot: 118, displayName: 'Iron Plate' });
    expect(plates?.total).toBe((plates?.containers ?? 0) + (plates?.inventory ?? 0) + (plates?.depot ?? 0));
    expect(stock.find((s) => s.item === 'Desc_Cement_C')?.inventory).toBe(3734);
  });

  it('leaves out items held nowhere', () => {
    const stock = readStock(fixtureSave('early-later'), sampleCatalog());
    expect(stock.every((s) => s.total > 0)).toBe(true);
  });
});
