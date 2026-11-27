import { describe, expect, it } from 'vitest';
import { planPlacements } from '../../../src/build/layout.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav has foundations and walls unlocked (5 and 2 concrete each), not roofs; the player
// holds 34 concrete. Its player stands at about (-165975, -130441, 1808) cm.
const ctx = () => ({ save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() });
const at = (x: number, y: number, z = 1600) => ({ x, y, z });

describe('structure pieces given to a plan', () => {
  it('are placed as given, counted and costed with the rest', () => {
    const layout = planPlacements(ctx(), [], undefined, {
      structures: [
        { className: 'Build_Foundation_8x4_01_C', position: at(-168000, -131200), yaw: 0 },
        { className: 'Build_Wall_8x4_01_C', position: at(-168000, -131600, 1800), yaw: 0 },
      ],
    });
    expect(layout.refusals).toEqual([]);
    expect(layout.pieces).toHaveLength(2);
    expect(layout.counts.map((c) => [c.className, c.count])).toEqual([
      ['Build_Foundation_8x4_01_C', 1],
      ['Build_Wall_8x4_01_C', 1],
    ]);
    expect(layout.cost).toEqual([{ item: 'Desc_Cement_C', amount: 7 }]);
  });

  it('are refused when not unlocked, naming the piece', () => {
    const layout = planPlacements(ctx(), [], undefined, {
      structures: [{ className: 'Build_Roof_Orange_03_C', position: at(-168000, -131200, 2400), yaw: 0 }],
    });
    expect(layout.refusals).toEqual([
      `structure: ${sampleCatalog().displayName('Build_Roof_Orange_03_C')} is not unlocked in this save.`,
    ]);
  });

  it('are refused where they would overlap a building of the plan', () => {
    const layout = planPlacements(
      ctx(),
      [{ ref: 'smelter', type: 'Smelter', at: { x: -1680, y: -1312, z: 14 } }],
      undefined,
      {
        structures: [
          { className: 'Build_Foundation_8x4_01_C', position: at(-168000, -131200, 1600), yaw: 0 },
        ],
      },
    );
    expect(layout.refusals).toContain(
      `structure: a ${sampleCatalog().displayName('Build_Foundation_8x4_01_C')} at (-1680.0, -1312.0, 16.0) m overlaps smelter.`,
    );
  });
});
