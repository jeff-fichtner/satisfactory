import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import {
  addLightweight,
  foundations,
  lightweightInstance,
  slabsUnder,
  snapToGrid,
  storeyGap,
  swatchInSave,
  topAbove,
  walls,
  type Slab,
  type Standing,
} from '../../../src/build/floors.js';
import { planPlacements, type FloorRequest, type PlacementRequest } from '../../../src/build/layout.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { gameObjects, shapeOf } from '../helpers/game-objects.js';
import { sampleWorld } from '../helpers/world.js';

// The world grid: foundations centred on multiples of 8 m, tops on whole metres; walls stand on
// foundation edges. v12-tier1.sav has foundations (5 concrete each) and walls (2 concrete)
// unlocked, not roofs; its player holds 34 concrete, its containers 27 more. A smelter is 8.5 m
// tall at its chimney.
const slab: Slab = { origin: { x: 1600, y: -800 }, size: { x: 2, y: 3 }, thickness: 400 };
const foundationPath =
  '/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x4_01.Build_Foundation_8x4_01_C';

describe('the world grid', () => {
  it('snaps a point to the centre of the 8 m cell it is in', () => {
    expect(snapToGrid(1234, -5678)).toEqual({ x: 1600, y: -5600 });
    expect(snapToGrid(-399, 399)).toEqual({ x: 0, y: 0 });
  });

  it('puts a floor top on the lowest whole metre that keeps the foundation above the ground', () => {
    expect(topAbove(1807.99, 400)).toBe(2300);
    expect(topAbove(-300, 100)).toBe(-200);
  });

  it('makes a storey tall enough for the tallest building on the floor, in whole 4 m walls', () => {
    expect([storeyGap(0), storeyGap(400), storeyGap(401), storeyGap(850)]).toEqual([400, 400, 800, 1200]);
  });
});

describe('foundations and walls', () => {
  it('lay one foundation per cell, centred on the grid, its top at the floor top', () => {
    const pieces = foundations(slab, 2300, 'Build_Foundation_8x4_01_C');
    expect(pieces).toHaveLength(6);
    expect(
      pieces.every((p) => p.position.x % 800 === 0 && p.position.y % 800 === 0 && p.position.z === 2100),
    ).toBe(true);
    expect(pieces.map((p) => [p.position.x, p.position.y])).toContainEqual([2400, 800]);
  });

  it('stand walls on the outer edges, a row per 4 m, leaving out openings', () => {
    const all = walls(slab, 2300, 800, 'Build_Wall_8x4_01_C', []);
    expect(all).toHaveLength(2 * (2 + 2 + 3 + 3));
    const north = all.filter((w) => w.position.y === -1200);
    expect(north.map((w) => [w.position.x, w.position.z, w.yaw])).toEqual([
      [1600, 2300, 90],
      [2400, 2300, 90],
      [1600, 2700, 90],
      [2400, 2700, 90],
    ]);
    expect(all.filter((w) => w.position.x === 1200).every((w) => w.yaw === 0)).toBe(true);
    const open = walls(slab, 2300, 800, 'Build_Wall_8x4_01_C', [{ side: 'east', cell: 1 }]);
    expect(open).toHaveLength(all.length - 2);
    expect(open.some((w) => w.position.x === 2800 && w.position.y === 0)).toBe(false);
  });
});

describe('lightweight instances', () => {
  it("are made in the shape the game writes a foundation's", () => {
    const game = gameObjects().lightweight.Build_Foundation_8x4_01_C?.instances[0];
    const made = lightweightInstance(
      { className: 'Build_Foundation_8x4_01_C', position: { x: 0, y: 0, z: 0 }, yaw: 90 },
      '/x.y_C',
      {
        levelName: '',
        pathName: '/s.s_C',
      },
    );
    expect(shapeOf(made)).toEqual(shapeOf(game));
  });

  it("wear the swatch the type already wears in the save, or none, and add the type's entry when missing", () => {
    const save = Parser.ParseSave(
      's',
      new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer,
    );
    expect(swatchInSave(save, foundationPath).pathName).toBe(
      '/Game/FactoryGame/Buildable/-Shared/Customization/Swatches/SwatchDesc_Slot16.SwatchDesc_Slot16_C',
    );
    const wallPath = '/Game/FactoryGame/Buildable/Building/Wall/Build_Wall_8x4_01.Build_Wall_8x4_01_C';
    expect(swatchInSave(save, wallPath)).toEqual({ levelName: '', pathName: '' });
    const piece = { className: 'Build_Wall_8x4_01_C', position: { x: 0, y: 0, z: 0 }, yaw: 0 as const };
    addLightweight(save, wallPath, [lightweightInstance(piece, '/r.r_C', { levelName: '', pathName: '' })]);
    expect(swatchInSave(save, wallPath)).toEqual({ levelName: '', pathName: '' });
    const subsystem = save.levels.Persistent_Level?.objects.find((o) =>
      o.typePath.endsWith('FGLightweightBuildableSubsystem'),
    );
    const groups = (
      subsystem?.specialProperties as {
        buildables: { typeReference: { pathName: string }; instances: unknown[] }[];
      }
    ).buildables;
    expect(groups.find((g) => g.typeReference.pathName === wallPath)?.instances).toHaveLength(1);
  });
});

describe('planning floors', () => {
  function plan(floor: FloorRequest, placements: PlacementRequest[] = []) {
    return planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() },
      placements,
      floor,
    );
  }
  const corner = { near: 'player', offset: { x: 40, y: 40 } };

  it('stacks a second floor above the tallest building on the first, with buildings flush on each', () => {
    const layout = plan({ corner, size: { x: 2, y: 2 }, levels: 2, walls: false }, [
      { ref: 'low', type: 'Smelter', at: { onFloor: 1, x: 4, y: 8 } },
      { ref: 'high', type: 'Smelter', at: { onFloor: 2, x: 12, y: 8 } },
    ]);
    expect(layout.refusals).toEqual([]);
    const [first, second] = layout.floors;
    expect(first?.top).toBe(2300);
    expect(second?.top).toBe(2300 + 1200 + 400);
    const low = layout.buildings.find((b) => b.ref === 'low');
    const high = layout.buildings.find((b) => b.ref === 'high');
    expect(Math.abs((low?.position.z ?? 0) - 2300)).toBeLessThan(1);
    expect(Math.abs((high?.position.z ?? 0) - 3900)).toBeLessThan(1);
    expect(layout.pieces.filter((p) => p.className === 'Build_Foundation_8x4_01_C')).toHaveLength(8);
    expect(layout.pieces.every((p) => p.position.x % 800 === 0 && p.position.y % 800 === 0)).toBe(true);
    expect(layout.floorHeightFrom).toBe('the top kept above the ground under the player');
  });

  it('walls each storey when walls are unlocked, and counts and costs every piece', () => {
    const layout = plan({ corner, size: { x: 1, y: 1 }, top: 30 });
    expect(layout.floors).toEqual([{ level: 1, top: 3000 }]);
    expect(layout.counts.map((c) => [c.className, c.count])).toEqual([
      ['Build_Foundation_8x4_01_C', 1],
      ['Build_Wall_8x4_01_C', 4],
    ]);
    expect(layout.cost).toEqual([{ item: 'Desc_Cement_C', amount: 13 }]);
  });

  it('roofs the top storey with thin foundations at the height of its walls', () => {
    const layout = plan({ corner, size: { x: 1, y: 1 }, top: 30, roof: true }, [
      { type: 'Smelter', at: { onFloor: 1, x: 4, y: 4 } },
    ]);
    const roof = layout.pieces.filter((p) => p.className === 'Build_Foundation_8x1_01_C');
    expect(roof).toHaveLength(1);
    // Floor top 30 m, a 12 m storey for the smelter, then a 1 m roof centred half a metre down.
    expect(roof[0]?.position.z).toBe(3000 + 1200 + 100 - 50);
    expect(layout.pieces.filter((p) => p.className === 'Build_Wall_8x4_01_C')).toHaveLength(4 * 3);
  });

  it('refuses a building off the floor or on a storey the slab does not have', () => {
    const layout = plan({ corner, size: { x: 1, y: 1 }, walls: false }, [
      { ref: 'outside', type: 'Smelter', at: { onFloor: 1, x: 20, y: 2 } },
      { ref: 'upstairs', type: 'Smelter', at: { onFloor: 3, x: 2, y: 2 } },
    ]);
    expect(layout.refusals).toEqual([
      'outside: (20, 2) m is outside the 8 by 8 m floor.',
      'upstairs: it stands on floor 3, but the slab has 1.',
    ]);
  });

  it('refuses a floor of a thickness foundations do not come in, or a building on a floor with no slab', () => {
    expect(plan({ corner, size: { x: 1, y: 1 }, thickness: 3 }).refusals).toEqual([
      'the floor: foundations are 1, 2 or 4 m thick, not 3 m.',
    ]);
    const noSlab = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() },
      [{ ref: 'lost', type: 'Smelter', at: { onFloor: 1, x: 2, y: 2 } }],
    );
    expect(noSlab.refusals).toEqual(['lost: it stands on a floor, but the request has no floor.']);
  });
});

describe('slabs under buildings off a floor', () => {
  // A smelter 5 m wide and 10 m deep, as its solid footprint in the world.
  const smelter = (x: number, y: number, z: number): Standing => ({
    position: { x, y, z },
    boxes: [{ min: { x: x - 250, y: y - 500, z }, max: { x: x + 250, y: y + 500, z: z + 850 } }],
    attachment: false,
  });
  const splitter = (x: number, y: number, z: number): Standing => ({
    position: { x, y, z },
    boxes: [{ min: { x: x - 200, y: y - 200, z: z - 80 }, max: { x: x + 200, y: y + 200, z: z + 180 } }],
    attachment: true,
  });
  const cells = (pieces: ReturnType<typeof slabsUnder>): number[][] =>
    pieces.map((p) => [p.position.x, p.position.y, p.position.z]);

  it('cover the grid cells under each machine, their tops at its base', () => {
    expect(cells(slabsUnder([smelter(1200, 0, 300)], 'F', 400, () => false))).toEqual([
      [800, -800, 100],
      [800, 0, 100],
      [800, 800, 100],
      [1600, -800, 100],
      [1600, 0, 100],
      [1600, 800, 100],
    ]);
  });

  it("cover a splitter at port height on its machine's slab, and leave one with no machine near uncovered", () => {
    const pieces = slabsUnder(
      [smelter(1200, 0, 300), splitter(1200, -1300, 400), splitter(9000, 0, 400)],
      'F',
      400,
      () => false,
    );
    expect(cells(pieces).filter(([, y]) => y === -1600)).toEqual([
      [800, -1600, 100],
      [1600, -1600, 100],
    ]);
    expect(pieces).toHaveLength(8);
  });

  it('leave out cells where a foundation already stands', () => {
    const pieces = slabsUnder([smelter(1200, 0, 300)], 'F', 400, (box) => box.min.x === 400);
    expect(cells(pieces).map(([x]) => x)).toEqual([1600, 1600, 1600]);
  });
});
