import { mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MissingWorldDataError, WorldDataError, WorldStore } from '../../../src/world/world.js';
import { sampleBuild, worldSampleJson, writeWorld } from '../helpers/world.js';

// Expected values come from the world sample (manifest.json `world`), cut from the extracted
// world of build 520140; the extractor's real-data tests check those values against the game.
const at = (name: string): string => `Persistent_Level:PersistentLevel.${name}`;

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sf-world-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

describe('WorldStore', () => {
  it('reads the world file for a build', () => {
    writeWorld(folder);
    const world = new WorldStore(folder).forBuild(sampleBuild);
    expect(world.build).toBe(sampleBuild);
    expect(world.gameVersion).toBe('1.2.5.1');
    // Every node the fixture saves' extractors sit on, and the manifest's `world.keep`.
    expect(world.nodes).toHaveLength(21);
    expect(world.crashSites).toHaveLength(4);
    expect(world.collectibles).toHaveLength(5);
    expect(world.pickups).toHaveLength(2);
    expect(world.phases.map((p) => p.phase)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(world.buildables).toHaveLength(18);
    expect(world.problems).toEqual([expect.stringContaining('BP_DropPod2: linked debris')]);
  });

  it('gives an extractor its node resource and purity', () => {
    writeWorld(folder);
    const nodes = new WorldStore(folder).forBuild(sampleBuild).nodeLookup;
    expect(nodes(at('BP_ResourceNode126_6409'))).toEqual({ resource: 'Desc_OreIron_C', purity: 'pure' });
    expect(nodes(at('BP_ResourceNode496'))).toEqual({ resource: 'Desc_OreIron_C', purity: 'normal' });
    expect(nodes(at('BP_ResourceNode555'))).toEqual({ resource: 'Desc_Stone_C', purity: 'impure' });
    expect(nodes(at('BP_FrackingSatellite10'))).toEqual({ resource: 'Desc_NitrogenGas_C', purity: 'pure' });
  });

  it('has no rate source for a well core, a water volume or an unknown purity', () => {
    const json = worldSampleJson();
    const nodes = json.nodes as { id: string; purity: string | null }[];
    const edited = nodes.find((n) => n.id === at('BP_ResourceNode496'));
    if (edited === undefined) throw new Error('sample lacks BP_ResourceNode496');
    edited.purity = 'unknown';
    writeFileSync(join(folder, `world-${String(sampleBuild)}.json`), JSON.stringify(json));
    const world = new WorldStore(folder).forBuild(sampleBuild);
    expect(world.nodeLookup(at('BP_FrackingCore2'))).toBeUndefined();
    expect(world.nodeLookup(at('FGWaterVolume35_5'))).toBeUndefined();
    expect(world.nodeLookup(at('BP_ResourceNode496'))).toBeUndefined();
    expect(world.node(at('BP_FrackingCore2'))).toMatchObject({ kind: 'well core', purity: null });
  });

  it('holds crash sites with their opening requirement and loot pools', () => {
    writeWorld(folder);
    const world = new WorldStore(folder).forBuild(sampleBuild);
    expect(world.crashSite(at('BP_DropPod14_389'))).toMatchObject({
      hardDrive: true,
      openRequirement: { kind: 'items', items: [{ item: 'Desc_ModularFrame_C', amount: 5 }] },
    });
    expect(world.crashSite(at('BP_DropPod1_0'))?.openRequirement).toMatchObject({
      kind: 'power',
      powerMW: 120,
    });
    const pod = world.crashSite(at('BP_DropPod1'));
    expect(pod?.openRequirement.kind).toBe('none');
    expect(pod?.loot[0]?.bundles?.[0]).toEqual({
      weight: 35,
      items: [
        { item: 'Desc_IronRod_C', amount: 12 },
        { item: 'Desc_IronPlate_C', amount: 21 },
        { item: 'Desc_IronScrew_C', amount: 42 },
      ],
    });
  });

  it('holds each space elevator phase with its cost', () => {
    writeWorld(folder);
    const world = new WorldStore(folder).forBuild(sampleBuild);
    expect(world.phase(0)).toMatchObject({ lastTier: 2, items: [] });
    expect(world.phase(1)).toMatchObject({
      lastTier: 4,
      items: [{ item: 'Desc_SpaceElevatorPart_1_C', amount: 50 }],
    });
    expect(world.phase(9)).toBeUndefined();
  });

  it('names the build and the builds on hand when a build has no world file', () => {
    writeWorld(folder);
    const store = new WorldStore(folder);
    expect(() => store.forBuild(463028)).toThrow(MissingWorldDataError);
    expect(() => store.forBuild(463028)).toThrow(/build 463028.*520140/s);
    expect(store.has(463028)).toBe(false);
    expect(store.has(sampleBuild)).toBe(true);
  });

  it('lists the builds that have world files and ignores other files', () => {
    writeWorld(folder, 463028);
    writeWorld(folder, sampleBuild);
    writeFileSync(join(folder, 'world-520141.json.writing'), '{');
    writeFileSync(join(folder, 'notes.txt'), 'x');
    expect(new WorldStore(folder).builds()).toEqual([463028, sampleBuild]);
  });

  it('refuses a malformed world file, naming the file and the field', () => {
    const json = worldSampleJson();
    const nodes = json.nodes as Record<string, unknown>[];
    nodes[2] = { ...nodes[2], purity: 'sideways' };
    writeFileSync(join(folder, `world-${String(sampleBuild)}.json`), JSON.stringify(json));
    const store = new WorldStore(folder);
    expect(() => store.forBuild(sampleBuild)).toThrow(WorldDataError);
    expect(() => store.forBuild(sampleBuild)).toThrow(/world-520140\.json.*nodes\.2\.purity/s);
  });

  it('refuses a world file whose build differs from its name', () => {
    writeFileSync(join(folder, 'world-463028.json'), JSON.stringify(worldSampleJson()));
    expect(() => new WorldStore(folder).forBuild(463028)).toThrow(/world-463028\.json holds build 520140/);
  });

  it('reads a world file again after it is extracted again', () => {
    const path = writeWorld(folder);
    const store = new WorldStore(folder);
    expect(store.forBuild(sampleBuild)).toBe(store.forBuild(sampleBuild));
    writeFileSync(path, JSON.stringify({ ...worldSampleJson(), gameVersion: '1.2.5.2' }));
    const later = new Date(Date.now() + 5000);
    utimesSync(path, later, later);
    expect(store.forBuild(sampleBuild).gameVersion).toBe('1.2.5.2');
  });

  it('looks up a buildable by class with its parts in order', () => {
    writeWorld(folder);
    const smelter = new WorldStore(folder).forBuild(sampleBuild).buildable('Build_SmelterMk1_C');
    expect(smelter?.classPath).toBe(
      '/Game/FactoryGame/Buildable/Factory/SmelterMk1/Build_SmelterMk1.Build_SmelterMk1_C',
    );
    expect(smelter?.components.map((c) => c.name)).toEqual([
      'FGFactoryLegs',
      'Input0',
      'InputInventory',
      'InventoryPotential',
      'Output2',
      'OutputInventory',
      'PowerConnection',
      'PowerInfo',
    ]);
    expect(smelter?.components.find((c) => c.name === 'Input0')).toMatchObject({
      kind: 'port',
      direction: 'in',
      position: { x: 0, y: -300, z: 100 },
    });
    expect(smelter?.clearance[0]).toEqual({
      min: { x: -250, y: -500, z: 0 },
      max: { x: 250, y: 500, z: 450 },
      kind: 'solid',
    });
    expect(new WorldStore(folder).forBuild(sampleBuild).buildable('Build_Nothing_C')).toBeUndefined();
  });

  it('refuses a world file without buildables, saying to extract it again', () => {
    const json = worldSampleJson();
    delete json.buildables;
    writeFileSync(join(folder, `world-${String(sampleBuild)}.json`), JSON.stringify(json));
    expect(() => new WorldStore(folder).forBuild(sampleBuild)).toThrow(/world-520140.json.*buildables/s);
  });

  it('refuses a buildable whose port has no position, naming the class', () => {
    const json = worldSampleJson();
    const smelter = (
      json.buildables as { className: string; components: { name: string; position: unknown }[] }[]
    ).find((b) => b.className === 'Build_SmelterMk1_C');
    const input = smelter?.components.find((c) => c.name === 'Input0');
    if (input === undefined) throw new Error('sample lacks the smelter input');
    input.position = null;
    writeFileSync(join(folder, `world-${String(sampleBuild)}.json`), JSON.stringify(json));
    expect(() => new WorldStore(folder).forBuild(sampleBuild)).toThrow(WorldDataError);
    expect(() => new WorldStore(folder).forBuild(sampleBuild)).toThrow(
      /Build_SmelterMk1_C has a port Input0 without a position/,
    );
  });

  it('keeps belt ends without a position, since the belt places them', () => {
    writeWorld(folder);
    const belt = new WorldStore(folder).forBuild(sampleBuild).buildable('Build_ConveyorBeltMk1_C');
    expect(belt?.components.map((c) => [c.name, c.position])).toEqual([
      ['ConveyorAny0', null],
      ['ConveyorAny1', null],
    ]);
  });

  it('refuses a clearance box with its minimum above its maximum, naming the class', () => {
    const json = worldSampleJson();
    const miner = (json.buildables as { className: string; clearance: { min: { z: number } }[] }[]).find(
      (b) => b.className === 'Build_MinerMk1_C',
    );
    const box = miner?.clearance[0];
    if (box === undefined) throw new Error('sample lacks the miner box');
    box.min.z = 99999;
    writeFileSync(join(folder, `world-${String(sampleBuild)}.json`), JSON.stringify(json));
    expect(() => new WorldStore(folder).forBuild(sampleBuild)).toThrow(
      /Build_MinerMk1_C has a clearance box with its minimum above its maximum/,
    );
  });
});
