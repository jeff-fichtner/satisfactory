import { describe, expect, it } from 'vitest';
import { makeBuilding, nameAllocator, UnsupportedPartError } from '../../../src/build/objects.js';
import { levelRef, objectProperty } from '../../../src/build/props.js';
import { gameObjects, shapeOf } from '../helpers/game-objects.js';
import { sampleWorld } from '../helpers/world.js';

const level = 'Persistent_Level:PersistentLevel.';
const ingotIron = '/Game/FactoryGame/Recipes/Smelter/Recipe_IngotIron.Recipe_IngotIron_C';
const smelterRecipe = '/Game/FactoryGame/Recipes/Buildings/Recipe_SmelterBasicMk1.Recipe_SmelterBasicMk1_C';

function buildable(className: string) {
  const b = sampleWorld().buildable(className);
  if (b === undefined) throw new Error(`sample lacks ${className}`);
  return b;
}

function smelter(overrides: Partial<Parameters<typeof makeBuilding>[0]> = {}) {
  return makeBuilding({
    buildable: buildable('Build_SmelterMk1_C'),
    name: `${level}Build_SmelterMk1_C_1`,
    position: { x: 100, y: 200, z: 300 },
    yaw: 90,
    builtWith: smelterRecipe,
    recipe: ingotIron,
    saveVersion: 60,
    ...overrides,
  });
}

describe('makeBuilding', () => {
  it('makes an entity of the class at its place and turn, owned by the buildable subsystem', () => {
    const { entity } = smelter();
    expect(entity.typePath).toBe(
      '/Game/FactoryGame/Buildable/Factory/SmelterMk1/Build_SmelterMk1.Build_SmelterMk1_C',
    );
    expect(entity.instanceName).toBe(`${level}Build_SmelterMk1_C_1`);
    expect(entity.transform.translation).toEqual({ x: 100, y: 200, z: 300 });
    expect(entity.transform.rotation).toEqual({ x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 });
    expect(entity.parentObject).toEqual(levelRef(`${level}BuildableSubsystem`));
  });

  it("has the same header fields and flags as the game's own smelter", () => {
    const { entity } = smelter();
    const game = gameObjects().objects.Build_SmelterMk1_C?.entity;
    const header = (o: object): unknown =>
      shapeOf(
        Object.fromEntries(
          Object.entries(o).filter(([k]) => !['properties', 'components', 'instanceName'].includes(k)),
        ),
      );
    expect(header(JSON.parse(JSON.stringify(entity)) as object)).toEqual(header(game ?? {}));
  });

  it("makes one component per part the game saves, with the game's classes and flags", () => {
    const { entity, components } = smelter();
    const game = gameObjects().objects.Build_SmelterMk1_C?.components ?? [];
    const summary = (
      list: readonly {
        instanceName: string;
        typePath: string;
        flags?: number | undefined;
        trailingData?: unknown;
      }[],
    ) =>
      list
        .map((c) => [c.instanceName.split('.').pop()?.toLowerCase(), c.typePath, c.flags, c.trailingData])
        .sort((a, b) => String(a[0]).localeCompare(String(b[0])));
    expect(summary(components)).toEqual(summary(game));
    expect(components.every((c) => c.parentEntityName === entity.instanceName)).toBe(true);
    expect(entity.components.map((r) => r.pathName).sort()).toEqual(
      components.map((c) => c.instanceName).sort(),
    );
  });

  it('sets the recipe and the recipe it was built with, and leaves out a clock speed of 100%', () => {
    const { entity } = smelter();
    expect(Object.keys(entity.properties).sort()).toEqual(['mBuiltWithRecipe', 'mCurrentRecipe']);
    expect(entity.properties.mCurrentRecipe).toEqual(
      objectProperty('mCurrentRecipe', { levelName: '', pathName: ingotIron }),
    );
  });

  it('sets current and pending clock speed when it is not 100%', () => {
    const { entity } = smelter({ clockSpeed: 1.5 });
    expect((entity.properties.mCurrentPotential as { value: number }).value).toBe(1.5);
    expect((entity.properties.mPendingPotential as { value: number }).value).toBe(1.5);
  });

  it('binds an extractor to its node', () => {
    const { entity } = makeBuilding({
      buildable: buildable('Build_MinerMk1_C'),
      name: `${level}Build_MinerMk1_C_1`,
      position: { x: 0, y: 0, z: 0 },
      yaw: 0,
      builtWith: null,
      node: `${level}BP_ResourceNode1`,
      saveVersion: 60,
    });
    expect(entity.properties.mExtractableResource).toEqual(
      objectProperty('mExtractableResource', levelRef(`${level}BP_ResourceNode1`)),
    );
  });

  it('puts given properties on named parts, and refuses a part the class does not have', () => {
    const joint = objectProperty(
      'mConnectedComponent',
      levelRef(`${level}Build_ConveyorBeltMk1_C_1.ConveyorAny1`),
    );
    const { components } = smelter({ componentProperties: { Input0: [joint] } });
    expect(components.find((c) => c.instanceName.endsWith('.Input0'))?.properties).toEqual({
      mConnectedComponent: joint,
    });
    expect(() => smelter({ componentProperties: { Input9: [joint] } })).toThrow(UnsupportedPartError);
    expect(() => smelter({ componentProperties: { Input9: [joint] } })).toThrow(
      /Build_SmelterMk1_C has no part named Input9/,
    );
  });
});

describe('nameAllocator', () => {
  it('hands out the lowest numbers not taken in the save or handed out before', () => {
    const taken = new Set([`${level}Build_SmelterMk1_C_1`, `${level}Build_SmelterMk1_C_3`]);
    const next = nameAllocator((name) => taken.has(name));
    expect([next('Build_SmelterMk1_C'), next('Build_SmelterMk1_C'), next('Build_SmelterMk1_C')]).toEqual([
      `${level}Build_SmelterMk1_C_2`,
      `${level}Build_SmelterMk1_C_4`,
      `${level}Build_SmelterMk1_C_5`,
    ]);
    expect(next('Build_MinerMk1_C')).toBe(`${level}Build_MinerMk1_C_1`);
  });
});
