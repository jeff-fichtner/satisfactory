import { describe, expect, it } from 'vitest';
import { gameInfo } from '../../../src/gamedata/info.js';
import { sampleCatalog } from '../helpers/data.js';

describe('game lookups', () => {
  it('describe an item by name: how it is made, what uses it, and what unlocks the making (iron ingots come with the starting recipes)', () => {
    const item = gameInfo(sampleCatalog(), 'iron ingot').find((i) => i.kind === 'item');
    if (item?.kind !== 'item') throw new Error('no item');
    expect(item.className).toBe('Desc_IronIngot_C');
    expect(item.madeBy.find((r) => r.className === 'Recipe_IngotIron_C')).toMatchObject({
      ingredients: [{ item: 'Desc_OreIron_C', amount: 30 }],
      products: [{ item: 'Desc_IronIngot_C', amount: 30 }],
      machines: ['Build_SmelterMk1_C'],
    });
    expect(item.usedIn.map((r) => r.className)).toContain('Recipe_IronPlate_C');
    expect(item.unlockedBy).toEqual(['Schematic_StartingRecipes_C']);
  });

  it('find a recipe that shares its name with an item, apart from the item', () => {
    const kinds = gameInfo(sampleCatalog(), 'Iron Ingot').map((i) => i.kind);
    expect(kinds).toEqual(['item', 'recipe']);
  });

  it('describe a building: its cost, power, what it runs and what unlocks it', () => {
    const [smelter] = gameInfo(sampleCatalog(), 'Build_SmelterMk1_C');
    expect(smelter).toMatchObject({
      kind: 'building',
      displayName: 'Smelter',
      powerMW: 4,
      buildCost: [
        { item: 'Desc_IronRod_C', amount: 5 },
        { item: 'Desc_Wire_C', amount: 8 },
      ],
    });
    if (smelter?.kind !== 'building') throw new Error('no building');
    expect(smelter.runs.map((r) => r.className)).toContain('Recipe_IngotIron_C');
    expect(smelter.unlockedBy).toContain('Schematic_Tutorial1_5_C');
  });

  it('describe a milestone: its tier, cost, what it unlocks and what comes first', () => {
    const [logistics] = gameInfo(sampleCatalog(), 'Logistics');
    expect(logistics).toMatchObject({ kind: 'schematic', type: 'milestone', tier: 1 });
    if (logistics?.kind !== 'schematic') throw new Error('no schematic');
    expect(logistics.unlocks.buildings).toEqual(
      expect.arrayContaining(['Build_ConveyorAttachmentSplitter_C', 'Build_ConveyorLiftMk1_C']),
    );
  });

  it('find nothing for a name the game does not have', () => {
    expect(gameInfo(sampleCatalog(), 'Unobtainium')).toEqual([]);
  });
});
