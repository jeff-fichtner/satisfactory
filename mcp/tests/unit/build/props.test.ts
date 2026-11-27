import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import type { SaveEntity } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import {
  assetRef,
  feetOffsetProperty,
  floatProperty,
  intProperty,
  inventoryStacksProperty,
  levelRef,
  objectArrayProperty,
  objectProperty,
  splineDataProperty,
  transformProperty,
  wireInstancesProperty,
  type Property,
} from '../../../src/build/props.js';
import { fixturesDir } from '../helpers/env.js';
import { gameComponent, gameEntity, shapeOf } from '../helpers/game-objects.js';

// Each property the builder makes is compared with the same property the game wrote
// (tests/fixtures/game-objects.json, copied from the user's grass_1.11 save at save version 60).
const recipe = '/Game/FactoryGame/Recipes/Smelter/Recipe_IngotIron.Recipe_IngotIron_C';
const level = (name: string): string => `Persistent_Level:PersistentLevel.${name}`;
const v = (x: number, y: number, z: number): { x: number; y: number; z: number } => ({ x, y, z });

const made: Record<string, { property: Property; game: () => unknown }> = {
  'a recipe': {
    property: objectProperty('mCurrentRecipe', assetRef(recipe)),
    game: () => gameEntity('Build_SmelterMk1_C').properties.mCurrentRecipe,
  },
  'the recipe a building was built with': {
    property: objectProperty('mBuiltWithRecipe', assetRef('/Game/x.y_C')),
    game: () => gameEntity('Build_SmelterMk1_C').properties.mBuiltWithRecipe,
  },
  'the node a miner sits on': {
    property: objectProperty('mExtractableResource', levelRef(level('BP_ResourceNode1'))),
    game: () => gameEntity('Build_MinerMk1_C').properties.mExtractableResource,
  },
  'a clock speed': {
    property: floatProperty('mCurrentPotential', 1.5),
    game: () => gameEntity('Build_MinerMk1_C').properties.mCurrentPotential,
  },
  'a joint between ports': {
    property: objectProperty('mConnectedComponent', levelRef(level('Build_SmelterMk1_C_1.Input0'))),
    game: () => gameComponent('Build_ConveyorBeltMk1_C', 'ConveyorAny0').properties.mConnectedComponent,
  },
  'the wires of a power connection': {
    property: objectArrayProperty('mWires', [levelRef(level('Build_PowerLine_C_1'))]),
    game: () => gameComponent('Build_PowerPoleMk1_C', 'PowerConnection').properties.mWires,
  },
  "a belt's spline": {
    property: splineDataProperty('mSplineData', [
      { location: v(0, 0, 0), arriveTangent: v(1, 0, 0), leaveTangent: v(50, 0, 0) },
      { location: v(100, 0, 0), arriveTangent: v(50, 0, 0), leaveTangent: v(1, 0, 0) },
    ]),
    game: () => gameEntity('Build_ConveyorBeltMk1_C').properties.mSplineData,
  },
  "a lift's top": {
    property: transformProperty('mTopTransform', { x: 0, y: 0, z: 1, w: 0 }, v(0, 0, -400)),
    game: () => gameEntity('Build_ConveyorLiftMk1_C').properties.mTopTransform,
  },
  'fuel in an inventory': {
    property: inventoryStacksProperty('mInventoryStacks', [
      { item: '/Game/FactoryGame/Resource/Parts/BioFuel/Desc_Biofuel.Desc_Biofuel_C', count: 100 },
    ]),
    game: () =>
      gameComponent('Build_GeneratorBiomass_Automated_C', 'FuelInventory').properties.mInventoryStacks,
  },
  "a wire's drawn ends": {
    property: wireInstancesProperty('mWireInstances', [
      { locations: [v(1, 2, 3), v(4, 5, 6)], relativeLocations: [v(-3, -3, -3), v(0, 0, 0)] },
    ]),
    game: () => gameEntity('Build_PowerLine_C').properties.mWireInstances,
  },
  "a wire's length": {
    property: floatProperty('mCachedLength', 1200),
    game: () => gameEntity('Build_PowerLine_C').properties.mCachedLength,
  },
  "a miner's legs": {
    property: feetOffsetProperty('mCachedFeetOffset', [
      { foot: 1, offsetZ: -150 },
      { foot: 2, offsetZ: -150 },
    ]),
    game: () => gameComponent('Build_MinerMk1_C', 'FGFactoryLegs').properties.mCachedFeetOffset,
  },
};

describe('property makers', () => {
  for (const [what, { property, game }] of Object.entries(made)) {
    it(`make ${what} in the shape the game writes`, () => {
      expect(shapeOf(property)).toEqual(shapeOf(game()));
    });
  }

  it('make an item count as the game writes it inside a stack', () => {
    const stacks = gameComponent('Build_GeneratorBiomass_Automated_C', 'FuelInventory').properties
      .mInventoryStacks as { values: { properties: { NumItems: unknown } }[] };
    expect(shapeOf(intProperty('NumItems', 3))).toEqual(shapeOf(stacks.values[0]?.properties.NumItems));
  });

  it('are written and read back unchanged by the save parser', () => {
    const save = Parser.ParseSave(
      'new-run',
      new Uint8Array(readFileSync(join(fixturesDir, 'new-run.sav'))).buffer,
    );
    const persistent = save.levels.Persistent_Level ?? Object.values(save.levels).at(-1);
    if (persistent === undefined) throw new Error('new-run.sav has no persistent level');
    const entity = structuredClone(gameEntity('Build_SmelterMk1_C')) as unknown as SaveEntity;
    entity.instanceName = level('Build_SmelterMk1_C_1');
    entity.transform = { rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: v(0, 0, 0), scale3d: v(1, 1, 1) };
    entity.components = [];
    entity.properties = Object.fromEntries(
      Object.values(made).map(({ property }) => [property.name, property]),
    );
    persistent.objects.push(entity);

    const parts: Uint8Array[] = [];
    Parser.WriteSave(
      save,
      (header) => parts.push(header),
      (chunk) => parts.push(chunk),
    );
    const reread = Parser.ParseSave('reread', new Uint8Array(Buffer.concat(parts)).buffer);
    const back = Object.values(reread.levels)
      .flatMap((l) => l.objects)
      .find((o) => o.instanceName === entity.instanceName);
    expect(back?.properties).toEqual(entity.properties);
  });
});
