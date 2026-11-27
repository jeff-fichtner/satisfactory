import { describe, expect, it } from 'vitest';
import { planPlacements } from '../../../src/build/layout.js';
import { footprint } from '../../../src/build/geometry.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { planOutpost } from '../../../src/start/outposts.js';
import { freeNodes, groupNodes } from '../../../src/start/nodes.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// Iron node BP_ResourceNode496 in the sample world, with the site's production to the east. A
// Mk.1 miner's output is 8 m ahead of it; its solid box reaches 5 m behind, 9 m ahead, 3 m either
// side and 16.3 m up. v12-tier1.sav has foundations and walls unlocked.
const level = 'Persistent_Level:PersistentLevel.';
const node = sampleWorld().node(`${level}BP_ResourceNode496`);
const at = node?.position ?? { x: 0, y: 0, z: 0 };
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };

function outpost(unlocks: Unlocks = everything) {
  const save = fixtureSave('v12-tier1');
  const near = { position: { ...at, x: at.x + 100 }, from: 'player' as const };
  const group = groupNodes(freeNodes(save, sampleWorld(), 'Desc_OreIron_C', near).slice(0, 1))[0];
  if (group === undefined) throw new Error('no node');
  return planOutpost(
    {
      ref: 'iron outpost',
      group,
      resources: ['Desc_OreIron_C'],
      toward: { ...at, x: at.x + 5000 },
      minerClass: 'Build_MinerMk1_C',
    },
    { catalog: sampleCatalog(), world: sampleWorld(), unlocks },
  );
}

describe('an outpost', () => {
  it('stands a miner on its node, its output facing the site', () => {
    const plan = outpost();
    expect(plan.refusals).toEqual([]);
    expect(plan.placements).toEqual([
      {
        ref: 'iron outpost Iron Ore miner',
        type: 'Build_MinerMk1_C',
        node: `${level}BP_ResourceNode496`,
        yaw: 270,
      },
    ]);
    expect(plan.exits).toEqual([
      { resource: 'Desc_OreIron_C', miner: 'iron outpost Iron Ore miner', side: 'east' },
    ]);
  });

  it('lays a floor on the grid round the miner and a 4 m walkway, its top 1 m below the miner', () => {
    const plan = outpost();
    expect(plan.floorTop).toBe(at.z);
    const floor = plan.structures.filter((p) => p.className === 'Build_Foundation_8x4_01_C');
    expect(floor.length).toBeGreaterThan(0);
    for (const p of floor) {
      expect([p.position.x % 800 === 0, p.position.y % 800 === 0, p.position.z]).toEqual([
        true,
        true,
        at.z - 200,
      ]);
    }
    const box = footprint(
      sampleWorld().buildable('Build_MinerMk1_C') ?? {
        className: '',
        classPath: '',
        components: [],
        clearance: [],
      },
    );
    const reach = (b: number): number => Math.abs(b) + 400;
    const xs = floor.map((p) => p.position.x);
    const ys = floor.map((p) => p.position.y);
    // Turned to face east, the miner's box runs from 5 m west to 9 m east of the node.
    expect(Math.min(...xs) - 400).toBeLessThanOrEqual(at.x - reach(box?.min.y ?? 0));
    expect(Math.max(...xs) + 400).toBeGreaterThanOrEqual(at.x + reach(box?.max.y ?? 0));
    expect(Math.min(...ys) - 400).toBeLessThanOrEqual(at.y - reach(box?.max.x ?? 0));
    expect(Math.max(...ys) + 400).toBeGreaterThanOrEqual(at.y + reach(box?.max.x ?? 0));
  });

  it('walls it in whole walls clearing the miner, open where the belt leaves and beside it, with a flat roof', () => {
    const plan = outpost();
    const wallPieces = plan.structures.filter((p) => p.className === 'Build_Wall_8x4_01_C');
    const heights = [...new Set(wallPieces.map((p) => p.position.z - at.z))].sort((a, b) => a - b);
    expect(heights).toEqual([0, 400, 800, 1200, 1600]);
    const east = Math.max(...wallPieces.map((p) => p.position.x));
    const eastWalls = wallPieces.filter((p) => p.position.x === east && p.position.z === at.z);
    const westWalls = wallPieces.filter(
      (p) => p.position.x === Math.min(...wallPieces.map((q) => q.position.x)) && p.position.z === at.z,
    );
    expect(westWalls.length - eastWalls.length).toBe(2);
    const roof = plan.structures.filter((p) => p.className === 'Build_Foundation_8x1_01_C');
    expect(new Set(roof.map((p) => p.position.z))).toEqual(new Set([at.z + 2000 + 100 - 50]));
  });

  it('builds with what is unlocked, and says what it gains later', () => {
    const noWalls = outpost({ ...everything, building: (c) => c !== 'Build_Wall_8x4_01_C' });
    expect(noWalls.structures.some((p) => p.className === 'Build_Wall_8x4_01_C')).toBe(false);
    expect(noWalls.gainsLater).toEqual(['walls']);
    const noFloor = outpost({
      ...everything,
      building: (c) => !c.startsWith('Build_Foundation') && c !== 'Build_Wall_8x4_01_C',
    });
    expect(noFloor.structures).toEqual([]);
    expect(noFloor.placements).toHaveLength(1);
    expect(noFloor.gainsLater).toEqual(['a floor', 'walls', 'a roof']);
  });

  it('plans through the builder with nothing overlapping', () => {
    const plan = outpost();
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      plan.placements,
      undefined,
      { structures: plan.structures },
    );
    expect(layout.refusals).toEqual([]);
    expect(layout.pieces.length).toBe(plan.structures.length);
  });
});
