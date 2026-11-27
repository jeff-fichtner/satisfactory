import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser, type Blueprint, type SaveEntity } from '@etothepii/satisfactory-file-parser';
import { describe, expect, it } from 'vitest';
import { turn, type QuarterTurn } from '../../../src/build/geometry.js';
import { planPlacements } from '../../../src/build/layout.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { stampOf, type StampPlan } from '../../../src/build/stamp.js';
import { parseSaveBytes } from '../../../src/save/parse.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// Blueprints from the user's grass_1.11 session. "Bus 1" (save version 52): 16 thin foundations
// in a 4 by 4 designer, 3 belts and 6 stackable conveyor poles, which the builder cannot make.
// Stamped into new-run.sav, with everything treated as unlocked.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const poles = 'Build_ConveyorPoleStackable_C';

function blueprint(name: string): Blueprint {
  const dir = join(fixturesDir, 'blueprints', 'grass_1.11');
  return Parser.ParseBlueprintFiles(
    name,
    new Uint8Array(readFileSync(join(dir, `${name}.sbp`))).buffer,
    new Uint8Array(readFileSync(join(dir, `${name}.sbpcfg`))).buffer,
  );
}

/** The blueprint's entities by name, with their positions (cm) relative to its origin. */
function locals(bp: Blueprint): Map<string, { className: string; at: { x: number; y: number; z: number } }> {
  return new Map(
    bp.objects
      .filter((o): o is SaveEntity => 'transform' in o)
      .map((o) => [
        o.instanceName.slice(o.instanceName.lastIndexOf('.') + 1),
        { className: o.typePath.slice(o.typePath.lastIndexOf('.') + 1), at: o.transform.translation },
      ]),
  );
}

function stamped(plan: StampPlan): { ref: string; at: { x: number; y: number; z: number } }[] {
  return [
    ...plan.placements.map((p) => {
      const at = p.at as { x: number; y: number; z: number };
      return { ref: p.ref ?? '', at: { x: at.x * 100, y: at.y * 100, z: at.z * 100 } };
    }),
    ...plan.given.belts.map((b) => ({ ref: b.ref, at: b.shape.position })),
    ...plan.given.lifts.map((l) => ({ ref: l.ref, at: l.shape.position })),
  ];
}

describe('stamping a blueprint', () => {
  it('refuses a type the builder cannot make, by name, unless it is left out', () => {
    const at = { x: 10000, y: 20000, z: 1000 };
    expect(stampOf(blueprint('Bus 1'), sampleCatalog(), { at, yaw: 0 }).refusals).toEqual([
      `the blueprint holds 6 Stackable Conveyor Pole (${poles}), which the builder cannot make; leave it out to stamp the rest.`,
    ]);
    const plan = stampOf(blueprint('Bus 1'), sampleCatalog(), { at, yaw: 0, leaveOut: [poles] });
    expect([plan.refusals, plan.leftOut]).toEqual([[], [{ className: poles, count: 6 }]]);
    expect([plan.structures.length, plan.given.belts.length, plan.placements.length]).toEqual([16, 3, 0]);
  });

  it.each([0, 90, 180, 270] as QuarterTurn[])(
    'keeps every object where it stands relative to the others, turned %i°, its foundations on the grid',
    (yaw) => {
      const bp = blueprint('Bus 1');
      const plan = stampOf(bp, sampleCatalog(), {
        at: { x: 10123, y: -20456, z: 1037 },
        yaw,
        leaveOut: [poles],
      });
      expect(plan.origin).toEqual({ x: 10000, y: -20400, z: 1000 });
      const local = locals(bp);
      for (const piece of plan.structures) {
        const off = (v: number): number => Math.abs(v - Math.round(v / 800) * 800);
        expect(Math.max(off(piece.position.x), off(piece.position.y))).toBeLessThan(1);
      }
      const found = [...stamped(plan), ...plan.structures.map((p) => ({ at: p.position }))];
      expect(found).toHaveLength(19);
      const wanted = [...local.values()]
        .filter((o) => o.className !== poles)
        .map((o) => {
          const t = turn(o.at, yaw);
          return { x: plan.origin.x + t.x, y: plan.origin.y + t.y, z: plan.origin.z + t.z };
        });
      for (const f of found) {
        const near = wanted.some(
          (w) => Math.abs(w.x - f.at.x) < 1 && Math.abs(w.y - f.at.y) < 1 && Math.abs(w.z - f.at.z) < 1,
        );
        expect(near, JSON.stringify(f.at)).toBe(true);
      }
    },
  );

  it('rebuilds the machines, belts, lifts and wires of a blueprint saved by an older game', () => {
    const bp = blueprint('4x4 Reinforced Plates 5pm');
    expect(bp.header.saveVersion).toBe(46);
    const plan = stampOf(bp, sampleCatalog(), {
      at: { x: 10000, y: 20000, z: 1000 },
      yaw: 180,
      leaveOut: ['Build_ConveyorCeilingAttachment_C', 'Build_FoundationPassthrough_Lift_C'],
    });
    expect(plan.refusals).toEqual([]);
    const layout = planPlacements(
      { save: fixtureSave('new-run'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      plan.placements,
      undefined,
      { structures: plan.structures, given: plan.given, slabs: false },
    );
    expect(layout.refusals).toEqual([]);
    const count = (prefix: string): number =>
      layout.buildings.filter((b) => b.className.startsWith(prefix)).length;
    expect([
      count('Build_SmelterMk1'),
      count('Build_ConstructorMk1'),
      count('Build_AssemblerMk1'),
      count('Build_PowerPoleWall'),
      layout.belts.length,
      layout.lifts.length,
      layout.wires.length,
      layout.pieces.length,
    ]).toEqual([3, 5, 1, 10, 30, 11, 18, 16]);
    expect(
      layout.buildings.filter((b) => b.className === 'Build_AssemblerMk1_C').map((b) => b.recipe?.className),
    ).toEqual(['Recipe_IronPlateReinforced_C']);
    // Every belt end the blueprint joins to a building, lift or belt is joined in the copy.
    const leftOut = ['Build_ConveyorCeilingAttachment_C', 'Build_FoundationPassthrough_Lift_C'];
    const joinedEnds = bp.objects.filter((o) => {
      const owner = o.instanceName.slice(0, o.instanceName.lastIndexOf('.'));
      const to = (o.properties.mConnectedComponent as { value?: { pathName?: string } } | undefined)?.value
        ?.pathName;
      return (
        owner.includes('Build_ConveyorBelt') &&
        to !== undefined &&
        to !== '' &&
        !leftOut.some((c) => to.includes(c))
      );
    }).length;
    const ends = layout.belts.reduce((n, b) => n + (b.from === '' ? 0 : 1) + (b.to === '' ? 0 : 1), 0);
    expect([ends, joinedEnds > 50]).toEqual([joinedEnds, true]);
  });

  it('turns a lift an older game marked reversed end for end, so it starts at its input', () => {
    // Build_ConveyorLiftMk1_C_2147195370 stands at (0, 2, 1) m, its top 6 m up, marked reversed:
    // items come in at the top from a belt at 7 m and go down into a constructor.
    const plan = stampOf(blueprint('4x4 Reinforced Plates 5pm'), sampleCatalog(), {
      at: { x: 10000, y: 20000, z: 1000 },
      yaw: 0,
      leaveOut: ['Build_ConveyorCeilingAttachment_C', 'Build_FoundationPassthrough_Lift_C'],
    });
    const lift = plan.given.lifts.find((l) => l.ref === 'Build_ConveyorLiftMk1_C_2147195370');
    const { x, y, z } = plan.origin;
    expect(lift?.shape.height).toBe(-600);
    expect(lift?.shape.position.x).toBeCloseTo(x, 1);
    expect(lift?.shape.position.y).toBeCloseTo(y + 200, 1);
    expect(lift?.shape.position.z).toBeCloseTo(z + 700, 1);
    const ends = plan.given.joins.map((j) =>
      [j.a, j.b]
        .map((e) => `${e.ref}.${e.part}`)
        .sort()
        .join(' '),
    );
    expect(ends).toContain(
      'Build_ConstructorMk1_C_2147195372.Input0 Build_ConveyorLiftMk1_C_2147195370.ConveyorAny1',
    );
  });

  it('builds into a copy: every object found, the belts on their foundations', () => {
    const plan = stampOf(blueprint('Bus 1'), sampleCatalog(), {
      at: { x: 10000, y: 20000, z: 1000 },
      yaw: 90,
      leaveOut: [poles],
    });
    const layout = planPlacements(
      { save: fixtureSave('new-run'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      plan.placements,
      undefined,
      { structures: plan.structures, given: plan.given, slabs: false },
    );
    expect(layout.refusals).toEqual([]);
    expect([layout.pieces.length, layout.belts.length]).toEqual([16, 3]);
    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'new-run.sav'))).buffer;
    const copy = Parser.ParseSave('copy', bytes.slice(0));
    layout.apply(copy);
    const chunks: Uint8Array[] = [];
    let header: Uint8Array | undefined;
    Parser.WriteSave(
      copy,
      (h) => {
        header = h;
      },
      (c) => chunks.push(c),
    );
    if (header === undefined) throw new Error('no header written');
    const written = new Uint8Array(header.length + chunks.reduce((s, c) => s + c.length, 0));
    written.set(header, 0);
    let offset = header.length;
    for (const c of chunks) {
      written.set(c, offset);
      offset += c.length;
    }
    const back = parseSaveBytes('copy', written.buffer);
    expect(back.byClass('Build_ConveyorBeltMk1_C')).toHaveLength(3);
    expect(back.lightweight.filter((l) => l.className === 'Build_Foundation_8x1_01_C')).toHaveLength(16);
  });
});
