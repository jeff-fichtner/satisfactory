import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { loadCatalog, parseDocs, perMinute, type Catalog } from '../../../src/gamedata/catalog.js';

const samplePath = join(import.meta.dirname, '..', '..', 'fixtures', 'docs-sample.json');
let catalog: Catalog;

beforeAll(() => {
  catalog = loadCatalog(samplePath);
});

function sampleGroups(): { NativeClass: string; Classes: Record<string, unknown>[] }[] {
  return JSON.parse(
    readFileSync(samplePath)
      .toString('utf16le')
      .replace(/^\uFEFF/, ''),
  ) as {
    NativeClass: string;
    Classes: Record<string, unknown>[];
  }[];
}

describe('items', () => {
  it('reads display name, form and sink points', () => {
    const plate = catalog.items.get('Desc_IronPlate_C');
    expect(plate).toMatchObject({ displayName: 'Iron Plate', form: 'solid', sinkPoints: 6 });
  });

  it('reads fluids as liquid', () => {
    expect(catalog.items.get('Desc_Water_C')?.form).toBe('liquid');
  });

  it('reads energy values for fuels, per item for solids and per cubic metre for fluids', () => {
    expect(catalog.items.get('Desc_Coal_C')?.energyValue).toBe(300);
    expect(catalog.items.get('Desc_LiquidFuel_C')?.energyValue).toBe(750);
  });
});

describe('recipes', () => {
  it('reads ingredients, products, duration and machines', () => {
    const recipe = catalog.recipes.get('Recipe_IronPlate_C');
    expect(recipe).toMatchObject({
      displayName: 'Iron Plate',
      ingredients: [{ item: 'Desc_IronIngot_C', amount: 3 }],
      products: [{ item: 'Desc_IronPlate_C', amount: 2 }],
      durationSeconds: 6,
      machines: ['Build_ConstructorMk1_C'],
      isAlternate: false,
    });
  });

  it('gives per-minute amounts at 100% clock speed', () => {
    const recipe = catalog.recipes.get('Recipe_IronPlate_C');
    if (recipe === undefined) throw new Error('missing recipe');
    expect(perMinute(recipe)).toEqual({
      ingredients: [{ item: 'Desc_IronIngot_C', amount: 30 }],
      products: [{ item: 'Desc_IronPlate_C', amount: 20 }],
    });
  });

  it('marks alternate recipes', () => {
    expect(catalog.recipes.get('Recipe_Alternate_Screw_C')?.isAlternate).toBe(true);
  });

  it('lists the recipes that make an item', () => {
    const names = catalog.recipesProducing('Desc_IronScrew_C').map((r) => r.className);
    expect(names.sort()).toEqual(['Recipe_Alternate_Screw_C', 'Recipe_Screw_C']);
  });

  it('reads the asset path saves use to refer to a recipe', () => {
    expect(catalog.recipes.get('Recipe_IngotIron_C')?.path).toBe(
      '/Game/FactoryGame/Recipes/Smelter/Recipe_IngotIron.Recipe_IngotIron_C',
    );
  });

  it('fails to load when a recipe has no asset path, naming the recipe', () => {
    const groups = sampleGroups();
    const recipeGroup = groups.find((g) => g.NativeClass.includes("FGRecipe'"));
    const plate = recipeGroup?.Classes.find((c) => c.ClassName === 'Recipe_IronPlate_C');
    if (plate === undefined) throw new Error('sample lacks Recipe_IronPlate_C');
    delete plate.FullName;
    expect(() => parseDocs(groups)).toThrow(/Recipe_IronPlate_C has no asset path/);
  });

  it('fails to load when a recipe names an unknown item, naming the recipe', () => {
    const groups = sampleGroups();
    const recipeGroup = groups.find((g) => g.NativeClass.includes("FGRecipe'"));
    const plate = recipeGroup?.Classes.find((c) => c.ClassName === 'Recipe_IronPlate_C');
    if (plate === undefined) throw new Error('sample lacks Recipe_IronPlate_C');
    plate.mIngredients = `((ItemClass="/Script/Engine.BlueprintGeneratedClass'/Game/X/Desc_Unobtainium.Desc_Unobtainium_C'",Amount=1))`;
    expect(() => parseDocs(groups)).toThrow(/Recipe_IronPlate_C.*Desc_Unobtainium_C/s);
  });
});

describe('buildings', () => {
  it('reads machine power use', () => {
    expect(catalog.buildings.get('Build_ConstructorMk1_C')).toMatchObject({
      displayName: 'Constructor',
      powerConsumption: 4,
    });
  });

  it('reads belt speeds in items per minute', () => {
    expect(catalog.buildings.get('Build_ConveyorBeltMk1_C')?.beltItemsPerMinute).toBe(60);
    expect(catalog.buildings.get('Build_ConveyorBeltMk2_C')?.beltItemsPerMinute).toBe(120);
  });

  it('reads generators with their fuels', () => {
    const generator = catalog.buildings.get('Build_GeneratorCoal_C');
    expect(generator?.powerProduction).toBe(75);
    expect(generator?.fuels).toContainEqual({ fuel: 'Desc_Coal_C', supplemental: 'Desc_Water_C' });
  });

  it('reads extractors', () => {
    expect(catalog.buildings.get('Build_MinerMk1_C')?.extractor).toEqual({
      itemsPerCycle: 1,
      cycleSeconds: 1,
    });
  });

  it('takes build cost from the recipe that builds it, and names that recipe', () => {
    expect(catalog.buildings.get('Build_SmelterMk1_C')?.buildRecipe).toBe('Recipe_SmelterBasicMk1_C');
    expect(catalog.buildings.get('Build_ConstructorMk1_C')?.buildCost).toEqual([
      { item: 'Desc_IronPlateReinforced_C', amount: 2 },
      { item: 'Desc_Cable_C', amount: 8 },
    ]);
  });
});

describe('schematics', () => {
  it('reads each type', () => {
    expect(catalog.schematics.get('Schematic_Alternate_Screw_C')?.type).toBe('alternate');
    expect(catalog.schematics.get('Schematic_Sanctum2_C')?.type).toBe('shop');
    expect(catalog.schematics.get('Research_Quartz_1_2_C')?.type).toBe('mam');
    expect(catalog.schematics.get('Schematic_3-1_C')).toMatchObject({ type: 'milestone', tier: 3 });
  });

  it('reads what a schematic unlocks and costs', () => {
    const alt = catalog.schematics.get('Schematic_Alternate_Screw_C');
    expect(alt?.unlocksRecipes).toContain('Recipe_Alternate_Screw_C');
    expect(catalog.schematics.get('Research_Quartz_1_2_C')?.cost).toEqual([
      { item: 'Desc_RawQuartz_C', amount: 20 },
    ]);
  });

  it('rejects an unknown schematic type, naming the schematic', () => {
    const groups = sampleGroups();
    const schematic = groups
      .find((g) => g.NativeClass.includes('FGSchematic'))
      ?.Classes.find((c) => c.ClassName === 'Schematic_3-1_C');
    if (schematic === undefined) throw new Error('sample lacks Schematic_3-1_C');
    schematic.mType = 'EST_Mystery';
    expect(() => parseDocs(groups)).toThrow(/Schematic_3-1_C.*EST_Mystery/s);
  });
});
