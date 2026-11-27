import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import { planPlacements, type PlacementRequest } from '../../../src/build/layout.js';
import { wireBetween } from '../../../src/build/power.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { gameObjects, shapeOf } from '../helpers/game-objects.js';
import { sampleWorld } from '../helpers/world.js';
import type { Unlocks } from '../../../src/build/unlocks.js';

const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };

// v12-tier1.sav: Tier 1 (miners, smelters, belts Mk.1, poles and wires unlocked). Its pole
// Build_PowerPoleMk1_C_2147376392 has 3 of its 4 wires, on a grid with one biomass burner (30 MW)
// drawing 18 MW. Sample nodes: BP_ResourceNode496 (iron, normal, free), BP_ResourceNode126_6409
// (iron, pure, free), BP_ResourceNode113 (stone, taken by a miner). A Mk.1 miner gives 60 a
// minute at normal purity; a Mk.1 belt carries 60.
const level = 'Persistent_Level:PersistentLevel.';
const pole = 'Build_PowerPoleMk1_C_2147376392';

function plan(
  requests: PlacementRequest[],
  links = [] as { from: string; to: string; mark?: number }[],
  power?: { from: string; addGenerators?: boolean },
) {
  return planPlacements(
    { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() },
    requests,
    undefined,
    { links, power },
  );
}

describe('extractors on nodes', () => {
  it('stand a miner on a free node, 1 m above it, bound to it', () => {
    const layout = plan([{ ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' }]);
    expect(layout.refusals).toEqual([]);
    const node = sampleWorld().node(`${level}BP_ResourceNode496`);
    expect(layout.buildings[0]?.position).toEqual({
      x: node?.position?.x,
      y: node?.position?.y,
      z: (node?.position?.z ?? 0) + 100,
    });
    expect(layout.buildings[0]?.node).toEqual({ id: `${level}BP_ResourceNode496`, purity: 'normal' });
  });

  it('give a miner legs that reach 1.5 m down, and a machine off a node none', () => {
    const layout = plan([
      { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' },
      { ref: 'smelter', type: 'Smelter', at: { near: 'BP_ResourceNode496', offset: { x: 0, y: 15, z: 1 } } },
    ]);
    const copy = Parser.ParseSave(
      'copy',
      new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer,
    );
    const added = layout.apply(copy);
    const legsOf = (className: string): unknown => {
      const legs = added.objects.find((o) => o.instanceName === `${level}${className}_1.FGFactoryLegs`);
      const feet = legs?.properties.mCachedFeetOffset as
        | {
            values: { properties: { FeetIndex: { value: { value: number } }; OffsetZ: { value: number } } }[];
          }
        | undefined;
      return feet?.values.map((f) => [f.properties.FeetIndex.value.value, f.properties.OffsetZ.value]);
    };
    expect(legsOf('Build_MinerMk1_C')).toEqual([
      [1, -150],
      [2, -150],
      [4, -150],
      [5, -150],
    ]);
    expect(legsOf('Build_SmelterMk1_C')).toBeUndefined();
  });

  it("stand a miner's pole at its node's height, not the miner's", () => {
    const layout = plan(
      [
        { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' },
        {
          ref: 'burner',
          type: 'Biomass Burner',
          at: { near: 'BP_ResourceNode496', offset: { x: 12, y: 0, z: 0 } },
        },
      ],
      [],
      { from: 'burner', addGenerators: false },
    );
    expect(layout.refusals).toEqual([]);
    const node = sampleWorld().node(`${level}BP_ResourceNode496`);
    expect(layout.poles.find((p) => p.ref === 'pole for miner')?.position.z).toBe(node?.position?.z);
  });

  it('refuse a node already mined, a node the world data lacks, and a miner without a node', () => {
    const layout = plan([
      { ref: 'a', type: 'Miner Mk.1', node: 'BP_ResourceNode113' },
      { ref: 'b', type: 'Miner Mk.1', node: 'BP_ResourceNode9999' },
      { ref: 'c', type: 'Miner Mk.1', at: { near: 'player' } },
      { ref: 'd', type: 'Miner Mk.1', node: 'BP_ResourceNode88' },
    ]);
    expect(layout.refusals[0]).toBe('c: an extractor stands on a resource node; name the node.');
    expect(layout.refusals[1]).toMatch(
      /^a: node BP_ResourceNode113 already has Build_MinerMk1_C_\d+ on it\.$/,
    );
    expect(layout.refusals.slice(2)).toEqual([
      'b: "BP_ResourceNode9999" is not a resource node in the world data.',
      'd: node BP_ResourceNode88 holds Crude Oil, which a Miner Mk.1 cannot mine.',
    ]);
  });
});

describe('belts between buildings', () => {
  // The miner's output is 8 m ahead of the node, facing south; a smelter 15 m south of the node
  // has its input 3 m north of it, so a 4 m belt runs straight between them. A container 11 m
  // further south takes the smelter's output straight in.
  const line: PlacementRequest[] = [
    { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' },
    {
      ref: 'smelter',
      type: 'Smelter',
      at: { near: 'BP_ResourceNode496', offset: { x: 0, y: 15, z: 1 } },
      recipe: 'Iron Ingot',
    },
    {
      ref: 'box',
      type: 'Storage Container',
      at: { near: 'BP_ResourceNode496', offset: { x: 0, y: 26, z: 1 } },
    },
  ];

  it('run a straight belt from each output to the next input, joined at both ends', () => {
    const layout = plan(line, [
      { from: 'miner', to: 'smelter' },
      { from: 'smelter', to: 'box' },
    ]);
    expect(layout.refusals).toEqual([]);
    expect(layout.belts.map((b) => [b.shape.straight, Math.round(b.shape.length)])).toEqual([
      [true, 400],
      [true, 500],
    ]);
    const [first] = layout.belts;
    const miner = layout.buildings.find((b) => b.ref === 'miner');
    const smelter = layout.buildings.find((b) => b.ref === 'smelter');
    expect(first?.from).toBe(`${miner?.name ?? ''}.Output0`);
    expect(first?.to).toBe(`${smelter?.name ?? ''}.Input0`);
    expect(layout.counts.find((c) => c.className === 'Build_ConveyorBeltMk1_C')?.count).toBe(2);
    expect(layout.cost).toContainEqual({ item: 'Desc_IronPlate_C', amount: 10 + 10 + 2 });
  });

  it('run a link between ports 2 m or more apart in height through a lift, joined end to end', () => {
    // The smelter stands 4 m higher and 6 m to one side, so no straight belt reaches it: the lift
    // stands 4 m out from the miner's output, rises 4 m and turns east, and a square belt runs on.
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      [
        { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' },
        {
          ref: 'smelter',
          type: 'Smelter',
          at: { near: 'BP_ResourceNode496', offset: { x: 6, y: 20, z: 5 } },
        },
      ],
      undefined,
      { links: [{ from: 'miner', to: 'smelter' }] },
    );
    expect(layout.refusals).toEqual([]);
    expect(layout.lifts.map((l) => [l.shape.height, l.shape.yaw, l.shape.topYaw])).toEqual([[400, 270, 90]]);
    expect(layout.belts.map((b) => [b.ref, b.shape.straight, Math.round(b.shape.length)])).toEqual([
      ['belt miner → smelter (into the lift)', true, 200],
      ['belt miner → smelter (from the lift)', false, 1014],
    ]);
    const lift = layout.lifts[0]?.name ?? '';
    const [into, onward] = layout.belts;
    expect([into?.to, onward?.from]).toEqual([`${lift}.ConveyorAny0`, `${lift}.ConveyorAny1`]);
    expect(layout.counts.find((c) => c.className === 'Build_ConveyorLiftMk1_C')?.count).toBe(1);

    const copy = Parser.ParseSave(
      'copy',
      new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer,
    );
    const added = layout.apply(copy).objects;
    const entity = added.find((o) => o.instanceName === lift);
    const game = gameObjects().objects.Build_ConveyorLiftMk1_C?.entity;
    for (const name of ['mTopTransform', 'mSnappedPassthroughs']) {
      expect(shapeOf(entity?.properties[name])).toEqual(shapeOf(game?.properties[name]));
    }
    const joined = (path: string): unknown =>
      (
        added.find((o) => o.instanceName === path)?.properties.mConnectedComponent as
          { value?: { pathName: string } } | undefined
      )?.value?.pathName;
    expect([joined(`${lift}.ConveyorAny0`), joined(`${lift}.ConveyorAny1`)]).toEqual([
      `${into?.name ?? ''}.ConveyorAny1`,
      `${onward?.name ?? ''}.ConveyorAny0`,
    ]);
  });

  it('refuse a link that needs a lift where lifts are not unlocked', () => {
    const layout = plan(
      [
        { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode496' },
        {
          ref: 'smelter',
          type: 'Smelter',
          at: { near: 'BP_ResourceNode496', offset: { x: 6, y: 20, z: 5 } },
        },
      ],
      [{ from: 'miner', to: 'smelter' }],
    );
    expect(layout.refusals).toEqual([
      'belt miner → smelter: its ends are 4 m apart in height and Conveyor Lift Mk.1 is not unlocked in this save.',
    ]);
  });

  it('refuse a flow faster than the belt carries, naming both', () => {
    const layout = plan(
      [
        { ref: 'miner', type: 'Miner Mk.1', node: 'BP_ResourceNode126_6409' },
        {
          ref: 'smelter',
          type: 'Smelter',
          at: { near: 'BP_ResourceNode126_6409', offset: { x: 0, y: 15, z: 1 } },
        },
      ],
      [{ from: 'miner', to: 'smelter' }],
    );
    expect(layout.refusals).toEqual([
      'belt miner → smelter: 120 items a minute is more than a Conveyor Belt Mk.1 carries (60); use a faster belt or split the flow.',
    ]);
  });

  it('refuse a link to a building not in the request or the save, a port that is not an output, and a locked belt', () => {
    const layout = plan(line, [
      { from: 'miner', to: 'nowhere' },
      { from: 'smelter', to: 'box', mark: 2 },
    ]);
    expect(layout.refusals).toEqual([
      'belt miner → nowhere: "nowhere" is not a building of the request or of the save.',
      'belt smelter → box: Conveyor Belt Mk.2 is not unlocked in this save.',
    ]);
  });
});

describe('power', () => {
  const machines: PlacementRequest[] = [
    { ref: 'smelter', type: 'Smelter', at: { near: pole, offset: { x: 15, y: 15 } } },
    { ref: 'box', type: 'Storage Container', at: { near: pole, offset: { x: 22, y: 15 } } },
  ];

  it('strings a pole beside each machine that draws power, nearest first from the source, and reports the grid', () => {
    const layout = plan(machines, [], { from: pole });
    expect(layout.refusals).toEqual([]);
    expect(layout.poles.map((p) => p.ref)).toEqual(['pole for smelter']);
    expect(layout.wires.map((w) => [w.source.slice(level.length), w.target.slice(level.length)])).toEqual([
      [`${pole}.PowerConnection`, `${layout.poles[0]?.name.slice(level.length) ?? ''}.PowerConnection`],
      [
        `${layout.poles[0]?.name.slice(level.length) ?? ''}.PowerConnection`,
        `${layout.buildings[0]?.name.slice(level.length) ?? ''}.PowerConnection`,
      ],
    ]);
    expect(layout.power).toMatchObject({
      source: pole,
      suppliedMW: 30,
      drawnMW: 18,
      addedMW: 4,
      shortMW: 0,
      uncounted: [],
    });
  });

  // Six smelters draw 24 MW more on a grid that supplies 30 and draws 18: 12 MW short.
  const six: PlacementRequest[] = [0, 1, 2, 3, 4, 5].map((i) => ({
    ref: `smelter ${String(i)}`,
    type: 'Smelter',
    at: { near: pole, offset: { x: 15 + 7 * (i % 3), y: i < 3 ? 15 : 27 } },
  }));

  it('reports how far the grid falls short when asked not to add generators', () => {
    const layout = plan(six, [], { from: pole, addGenerators: false });
    expect(layout.power?.addedMW).toBeCloseTo(24);
    expect(layout.power?.shortMW).toBeCloseTo(12);
    expect(layout.addedGenerators).toBeNull();
  });

  it("adds burners beside the grid's own to cover a shortfall, and says what they burn", () => {
    const layout = plan(six, [], { from: pole });
    expect(layout.addedGenerators).toEqual({
      className: 'Build_GeneratorBiomass_Automated_C',
      count: 1,
      fuelPerMinute: expect.arrayContaining([
        { item: 'Desc_Biofuel_C', perMinute: 4 },
        { item: 'Desc_Leaves_C', perMinute: 120 },
      ]) as unknown,
    });
    const added = layout.buildings.find((b) => b.ref === 'added Biomass Burner 1');
    expect(added?.className).toBe('Build_GeneratorBiomass_Automated_C');
    expect(layout.power?.suppliedMW).toBe(60);
    expect(layout.power?.shortMW).toBe(0);
    expect(layout.poles.some((p) => p.ref === 'pole for added Biomass Burner 1')).toBe(true);
  });

  it('refuses a source without a power connection, or a full pole', () => {
    expect(plan(machines, [], { from: 'BP_Nothing' }).refusals).toEqual([
      'power: "BP_Nothing" is not a building of the request or the save with a power connection.',
    ]);
    const full = fixtureSave('v12-tier1')
      .byClass('Build_PowerPoleMk1_C')
      .find((p) => {
        const c = fixtureSave('v12-tier1').byInstance(`${p.instanceName}.PowerConnection`);
        return ((c?.properties.mWires as { values?: unknown[] } | undefined)?.values?.length ?? 0) >= 4;
      });
    if (full === undefined) throw new Error('fixture has no full pole');
    const id = full.instanceName.slice(level.length);
    expect(plan(machines, [], { from: id }).refusals).toContain(
      `power: ${id} already has all 4 of its wires.`,
    );
  });

  it("strings one wire to a building's own socket, and refuses one that already has it", () => {
    const burner = 'Build_GeneratorBiomass_Automated_C_2147377350';
    expect(plan(machines, [], { from: burner, addGenerators: false }).refusals).toEqual([
      `power: ${burner} already has its wire; string from a pole on its grid instead.`,
    ]);
  });

  it("strings wires no longer than 100 m, the game's own limit", () => {
    expect(wireBetween({ x: 0, y: 0, z: 0 }, { x: 12000, y: 0, z: 0 })).toBe(
      'the wire would be 120.0 m long; the builder strings wires up to 100 m',
    );
    const wire = wireBetween({ x: 100, y: 0, z: 700 }, { x: 0, y: 0, z: 480 });
    expect(wire).toMatchObject({
      position: { x: 0, y: 0, z: 480 },
      instance: {
        relativeLocations: [
          { x: 100, y: 0, z: 220 },
          { x: 0, y: 0, z: 0 },
        ],
      },
    });
  });
});
