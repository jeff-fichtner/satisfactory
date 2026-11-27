import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import { plannedRates } from '../../../src/build/checks.js';
import { planPlacements, type PlacementRequest } from '../../../src/build/layout.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav: Tier 1 unlocked (smelter, constructor, miner, ...; not the assembler). The
// player stands at (-165975.34, -130440.96) with the ground 1807.99 cm up (mLastSafeLoadLocation),
// holding 164 iron rods, 298 wire, 69 cable and 1 reinforced plate.
const level = 'Persistent_Level:PersistentLevel.';

function plan(requests: PlacementRequest[]) {
  return planPlacements(
    { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() },
    requests,
  );
}

describe('planning placements', () => {
  it('places buildings at offsets from the ground under the player, with recipe, names, power and cost', () => {
    const layout = plan([
      { type: 'Smelter', at: { near: 'player', offset: { x: -20, y: 0 } }, recipe: 'Iron Ingot' },
      {
        type: 'Build_SmelterMk1_C',
        at: { near: 'player', offset: { x: -26, y: 0 } },
        recipe: 'Recipe_IngotIron_C',
        yaw: 180,
      },
    ]);
    expect(layout.refusals).toEqual([]);
    expect(layout.shortfalls).toEqual([]);
    const [first, second] = layout.buildings;
    expect(first?.ref).toBe('Smelter 1');
    expect(first?.name).toBe(`${level}Build_SmelterMk1_C_1`);
    expect(second?.name).toBe(`${level}Build_SmelterMk1_C_2`);
    expect(first?.position.x).toBeCloseTo(-165975.34 - 2000, 1);
    expect(first?.position.y).toBeCloseTo(-130440.96, 1);
    expect(first?.position.z).toBeCloseTo(1807.99, 1);
    expect(first?.heightFrom).toBe('the ground under the player');
    expect(first?.recipe?.path).toBe('/Game/FactoryGame/Recipes/Smelter/Recipe_IngotIron.Recipe_IngotIron_C');
    expect(second?.yaw).toBe(180);
    expect(layout.counts).toEqual([
      { className: 'Build_SmelterMk1_C', displayName: 'Smelter', count: 2 },
      {
        className: 'Build_Foundation_8x4_01_C',
        displayName: sampleCatalog().displayName('Build_Foundation_8x4_01_C'),
        count: 6,
      },
    ]);
    expect(layout.powerMW).toBeCloseTo(8);
    expect(layout.cost).toEqual([
      { item: 'Desc_IronRod_C', amount: 10 },
      { item: 'Desc_Wire_C', amount: 16 },
      { item: 'Desc_Cement_C', amount: 30 },
    ]);
    expect(layout.taken).toEqual([
      { item: 'Desc_IronRod_C', amount: 10, fromInventory: 10, fromDepot: 0 },
      { item: 'Desc_Wire_C', amount: 16, fromInventory: 16, fromDepot: 0 },
      { item: 'Desc_Cement_C', amount: 30, fromInventory: 30, fromDepot: 0 },
    ]);
  });

  it('stands buildings placed off a floor on a slab of their own on the world grid, its top at their base', () => {
    // Smelters 5 by 10 m, 20 and 26 m west of the player, one turned: two cells across, three deep.
    const layout = plan([
      { type: 'Smelter', at: { near: 'player', offset: { x: -20, y: 0 } } },
      { type: 'Smelter', at: { near: 'player', offset: { x: -26, y: 0 } }, yaw: 180 },
    ]);
    const base = layout.buildings[0]?.position.z ?? 0;
    expect(
      layout.pieces.map((p) => [p.className, p.position.x % 800 === 0, p.position.y % 800 === 0]),
    ).toEqual(Array.from({ length: 6 }, () => ['Build_Foundation_8x4_01_C', true, true]));
    expect(new Set(layout.pieces.map((p) => p.position.z + 200))).toEqual(new Set([base]));
    expect(layout.groundNote).toBeNull();
  });

  it('stands buildings on the ground, and says so, before foundations are unlocked', () => {
    const layout = planPlacements(
      {
        save: fixtureSave('v12-tier1'),
        catalog: sampleCatalog(),
        world: sampleWorld(),
        unlocks: {
          recipes: new Set(),
          building: (c) => !c.startsWith('Build_Foundation'),
          recipe: () => true,
        },
      },
      [{ ref: 'lone', type: 'Smelter', at: { near: 'player', offset: { x: -20, y: 0 } } }],
    );
    expect(layout.pieces).toEqual([]);
    expect(layout.groundNote).toBe(
      `${sampleCatalog().displayName('Build_Foundation_8x4_01_C')} is not unlocked yet, so lone stands on the ground.`,
    );
  });

  it('draws less power from a machine clocked down', () => {
    const layout = plan([{ type: 'Smelter', at: { near: 'player' }, clockPercent: 50 }]);
    expect(layout.buildings[0]?.clockSpeed).toBe(0.5);
    expect(layout.powerMW).toBeCloseTo(4 * 0.5 ** 1.321929, 6);
  });

  it('refuses, by name, what it cannot or may not place', () => {
    const at = { near: 'player', offset: { x: 50, y: 50 } };
    const layout = plan([
      { ref: 'a', type: 'Teleporter', at },
      { ref: 'b', type: 'Conveyor Belt Mk.1', at },
      { ref: 'c', type: 'Assembler', at },
      { ref: 'd', type: 'Smelter', at, recipe: 'Iron Plate' },
      { ref: 'e', type: 'Constructor', at, recipe: 'Recipe_Alternate_Screw_C' },
      { ref: 'f', type: 'Smelter', at, yaw: 45 },
      { ref: 'g', type: 'Smelter', at, clockPercent: 150 },
      { ref: 'h', type: 'Smelter', at: { x: 0, y: 0 } },
      { ref: 'i', type: 'Smelter', at: { near: 'BP_Nowhere' } },
    ]);
    expect(layout.refusals).toEqual([
      'a: "Teleporter" is not a building in the game data.',
      'b: the builder cannot place Conveyor Belt Mk.1 (Build_ConveyorBeltMk1_C) yet.',
      'c: Assembler is not unlocked in this save.',
      'd: Iron Plate is not made in a Smelter.',
      'e: Alternate: Cast Screws is not unlocked in this save.',
      'f: it is turned 45°; the builder turns buildings in quarter turns (0, 90, 180 or 270).',
      'g: its clock speed is 150%; the builder sets 1% to 100% (above 100% takes power shards).',
      'h: a position in world space needs a height (z), or a point to measure from (near)',
      'i: "BP_Nowhere" is not the player, a resource node with a known position, or a building in the save',
    ]);
    expect(layout.buildings).toEqual([]);
  });

  it('refuses a building that overlaps one already in the save, naming it', () => {
    const existing = fixtureSave('v12-tier1').byClass('Build_SmelterMk1_C')[0] as unknown as {
      instanceName: string;
      transform: { translation: { x: number; y: number; z: number } };
    };
    const t = existing.transform.translation;
    const layout = plan([{ type: 'Smelter', at: { x: t.x / 100, y: t.y / 100, z: t.z / 100 } }]);
    expect(layout.refusals).toEqual([
      `Smelter 1: it overlaps Smelter ${existing.instanceName.slice(level.length)}, already in the save.`,
    ]);
  });

  it('refuses two buildings of the request that overlap each other', () => {
    const layout = plan([
      { ref: 'left', type: 'Smelter', at: { near: 'player', offset: { x: 60, y: 60 } } },
      { ref: 'right', type: 'Smelter', at: { near: 'player', offset: { x: 64, y: 60 } } },
      { ref: 'clear', type: 'Smelter', at: { near: 'player', offset: { x: 70, y: 60 } } },
    ]);
    expect(layout.refusals).toEqual(['left: it overlaps right.']);
  });

  it('lists what the player is short of', () => {
    const layout = plan([{ type: 'Constructor', at: { near: 'player', offset: { x: 80, y: 80 } } }]);
    expect(layout.refusals).toEqual([]);
    expect(layout.shortfalls).toEqual([
      expect.objectContaining({ item: 'Desc_IronPlateReinforced_C', needed: 2, held: 1, short: 1 }),
    ]);
  });

  it('measures from a resource node or a building', () => {
    const save = fixtureSave('v12-tier1');
    const miner = save.byClass('Build_MinerMk1_C')[0] as unknown as {
      instanceName: string;
      transform: { translation: { x: number; y: number; z: number } };
      properties: { mExtractableResource: { value: { pathName: string } } };
    };
    const node = sampleWorld().node(miner.properties.mExtractableResource.value.pathName);
    if (node?.position === undefined || node.position === null)
      throw new Error('sample lacks the miner node');
    const layout = plan([
      {
        ref: 'by node',
        type: 'Smelter',
        at: { near: node.id.slice(level.length), offset: { x: 30, y: 0, z: 1 } },
      },
      {
        ref: 'by building',
        type: 'Smelter',
        at: { near: miner.instanceName.slice(level.length), offset: { x: -30, y: 0 } },
      },
    ]);
    expect(layout.refusals).toEqual([]);
    expect(layout.buildings[0]?.position).toEqual({
      x: node.position.x + 3000,
      y: node.position.y,
      z: node.position.z + 100,
    });
    expect(layout.buildings[0]?.heightFrom).toBe(`resource node ${node.id.slice(level.length)}`);
    const m = miner.transform.translation;
    expect(layout.buildings[1]?.position).toEqual({ x: m.x - 3000, y: m.y, z: m.z });
  });

  it('turns an extractor already in the save to a new clock speed, and refuses what it cannot turn', () => {
    const save = fixtureSave('v12-tier1');
    const miner = 'Build_MinerMk1_C_2147382281';
    const smelter = (save.byClass('Build_SmelterMk1_C')[0]?.instanceName ?? '').slice(level.length);
    const purity = sampleWorld().node(`${level}BP_ResourceNode159`)?.purity;
    const layout = planPlacements({ save, catalog: sampleCatalog(), world: sampleWorld() }, [], undefined, {
      clocks: [
        { building: miner, percent: 50 },
        { building: smelter, percent: 50 },
        { building: miner, percent: 150 },
        { building: 'Build_MinerMk1_C_1', percent: 50 },
      ],
    });
    expect(layout.clocks).toEqual([
      {
        name: `${level}${miner}`,
        className: 'Build_MinerMk1_C',
        fromPercent: 100,
        toPercent: 50,
        node: { resource: 'Desc_OreCopper_C', purity },
      },
    ]);
    expect(layout.refusals).toEqual([
      `clock: Smelter ${smelter} is not an extractor.`,
      `clock: ${miner} would run at 150%; the builder sets 1% to 100% (above 100% takes power shards).`,
      'clock: "Build_MinerMk1_C_1" is not a building in the save.',
    ]);
    const factor = { impure: 0.5, normal: 1, pure: 2 }[purity as 'impure' | 'normal' | 'pure'];
    expect(plannedRates(layout, sampleCatalog()).produced.get('Desc_OreCopper_C')).toBe(-30 * factor);
    const copy = Parser.ParseSave(
      'copy',
      new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer,
    );
    const turned = layout.apply(copy).modified?.find((o) => o.instanceName === `${level}${miner}`);
    const value = (name: string): unknown =>
      (turned?.properties[name] as { value?: unknown } | undefined)?.value;
    expect([value('mCurrentPotential'), value('mPendingPotential')]).toEqual([0.5, 0.5]);
  });

  it('adds its buildings to a copy and takes their cost', () => {
    const layout = plan([
      { type: 'Smelter', at: { near: 'player', offset: { x: -20, y: 0 } }, recipe: 'Iron Ingot' },
    ]);
    const copy = Parser.ParseSave(
      'copy',
      new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer,
    );
    const added = layout.apply(copy);
    expect(added.objects.map((o) => o.instanceName.slice(level.length))).toEqual([
      'Build_SmelterMk1_C_1',
      'Build_SmelterMk1_C_1.FGFactoryLegs',
      'Build_SmelterMk1_C_1.Input0',
      'Build_SmelterMk1_C_1.InputInventory',
      'Build_SmelterMk1_C_1.InventoryPotential',
      'Build_SmelterMk1_C_1.Output2',
      'Build_SmelterMk1_C_1.OutputInventory',
      'Build_SmelterMk1_C_1.PowerConnection',
      'Build_SmelterMk1_C_1.PowerInfo',
    ]);
    expect(copy.levels.Persistent_Level?.objects.at(-1)?.instanceName).toBe(
      `${level}Build_SmelterMk1_C_1.PowerInfo`,
    );
  });
});
