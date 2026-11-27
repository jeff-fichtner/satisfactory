import { describe, expect, it } from 'vitest';
import { beltBetween } from '../../../src/build/belts.js';
import { planPlacements, type PlacementRequest, type RowRequest } from '../../../src/build/layout.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { walkwayProblems } from '../../../src/build/walkways.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// A smelter is 5 m wide and 10 m deep; in a row its splitters stand 7 m north of it (reaching
// 2 m either side) and its mergers 7 m south. A walkway is 4 m wide, 0.5 m clear of them, kept
// clear to 3 m up.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const row: RowRequest = {
  ref: 'ingots',
  type: 'Smelter',
  count: 2,
  recipe: 'Iron Ingot',
  at: { near: 'player', offset: { x: 40, y: 40 } },
};

function plan(
  rows: RowRequest[],
  placements: PlacementRequest[] = [],
  links: { from: string; to: string }[] = [],
) {
  return planPlacements(
    { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
    placements,
    undefined,
    { rows, links },
  );
}

describe('walkways', () => {
  it('run 4 m wide along the north of a row, just clear of its splitters, spanning its machines', () => {
    const layout = plan([row]);
    expect(layout.refusals).toEqual([]);
    const [walkway] = layout.walkways;
    const first = layout.buildings.find((b) => b.ref === 'ingots 1');
    const last = layout.buildings.find((b) => b.ref === 'ingots 2');
    if (walkway === undefined || first === undefined || last === undefined) throw new Error('no walkway');
    expect(walkway.ref).toBe('walkway of ingots');
    expect(walkway.box.max.y - walkway.box.min.y).toBe(400);
    expect(walkway.box.max.y).toBeCloseTo(first.position.y - 700 - 200 - 50, 6);
    expect([walkway.box.min.x, walkway.box.max.x]).toEqual([first.position.x - 250, last.position.x + 250]);
    expect([walkway.box.min.z, walkway.box.max.z]).toEqual([first.position.z, first.position.z + 300]);
  });

  it('run along the south of its mergers when asked, or not at all', () => {
    const back = plan([{ ...row, walkway: 'back' }]);
    const first = back.buildings.find((b) => b.ref === 'ingots 1');
    expect(back.walkways[0]?.box.min.y).toBeCloseTo((first?.position.y ?? 0) + 700 + 200 + 50, 6);
    expect(plan([{ ...row, walkway: 'none' }]).walkways).toEqual([]);
  });

  it('stand on the slab laid under a row placed off a floor', () => {
    const layout = plan([row]);
    const box = layout.walkways[0]?.box;
    if (box === undefined) throw new Error('no walkway');
    const covered = (x: number, y: number): boolean =>
      layout.pieces.some((p) => Math.abs(p.position.x - x) <= 400 && Math.abs(p.position.y - y) <= 400);
    expect([
      covered(box.min.x + 1, box.min.y + 1),
      covered(box.max.x - 1, box.min.y + 1),
      covered(box.min.x + 1, box.max.y - 1),
      covered(box.max.x - 1, box.max.y - 1),
    ]).toEqual([true, true, true, true]);
  });

  it('refuse a building standing in a walkway, naming both', () => {
    const layout = plan(
      [row],
      [{ ref: 'in the way', type: 'Storage Container', at: { near: 'player', offset: { x: 43, y: 30 } } }],
    );
    expect(layout.refusals).toContain('in the way stands in the walkway of ingots.');
  });

  it('refuse a belt across a walkway at walking height', () => {
    // A smelter north of the row feeds one south of it: the belt runs straight across the walkway.
    const layout = plan(
      [row],
      [
        { ref: 'source', type: 'Smelter', at: { near: 'player', offset: { x: 44, y: 15 } } },
        { ref: 'sink', type: 'Smelter', at: { near: 'player', offset: { x: 44, y: 60 } } },
      ],
      [{ from: 'source', to: 'sink' }],
    );
    expect(layout.refusals).toContain('belt source → sink crosses the walkway of ingots at walking height.');
  });

  it('find poles and lifts standing in a walkway, and pass belts overhead', () => {
    const lane = { min: { x: 0, y: 0, z: 0 }, max: { x: 1000, y: 400, z: 300 } };
    const overhead = beltBetween(
      { position: { x: -200, y: 200, z: 500 }, facing: { x: 1, y: 0, z: 0 } },
      { position: { x: 1200, y: 200, z: 500 }, facing: { x: -1, y: 0, z: 0 } },
    );
    if (typeof overhead === 'string') throw new Error(overhead);
    expect(
      walkwayProblems([{ ref: 'walkway of w', box: lane }], {
        buildings: [],
        poles: [{ ref: 'pole', position: { x: 500, y: 200, z: 0 } }],
        lifts: [
          { ref: 'lift', shape: { position: { x: 200, y: 100, z: 100 }, yaw: 0, height: 400, topYaw: 0 } },
        ],
        belts: [{ ref: 'overhead', shape: overhead }],
        existing: [],
      }),
    ).toEqual(['pole stands in the walkway of w.', 'lift stands in the walkway of w.']);
  });

  it('run along the north of a bank of generators', () => {
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      [],
      undefined,
      {
        banks: [
          {
            ref: 'plant',
            type: 'Biomass Burner',
            count: 2,
            at: { near: 'player', offset: { x: 40, y: 80 } },
          },
        ],
      },
    );
    expect(layout.refusals).toEqual([]);
    const generator = layout.buildings.find((b) => b.ref === 'plant 1');
    expect(layout.walkways.map((w) => w.ref)).toEqual(['walkway of plant']);
    expect(layout.walkways[0]?.box.max.y).toBeLessThan((generator?.position.y ?? 0) - 400);
  });
});
