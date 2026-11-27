import { describe, expect, it } from 'vitest';
import { planPlacements, type RowRequest } from '../../../src/build/layout.js';
import { expandBank, expandRow } from '../../../src/build/rows.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav has not unlocked splitters or mergers, so these plans treat everything as
// unlocked. A smelter is 5 m wide, takes 30 iron ore a minute and makes 30 ingots; its input
// is 3 m north of its centre and its output 2 m south; its clearance runs 5 m north and south.
// A splitter's ports are 1 m from its centre; a Mk.1 belt carries 60 a minute.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const row: RowRequest = {
  ref: 'ingots',
  type: 'Smelter',
  count: 2,
  recipe: 'Iron Ingot',
  at: { near: 'player', offset: { x: 40, y: 40 } },
};

function plan(rows: RowRequest[], unlocks: Unlocks | 'as the save has them' = everything) {
  const ctx = { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld() };
  return planPlacements(unlocks === 'as the save has them' ? ctx : { ...ctx, unlocks }, [], undefined, {
    rows,
  });
}

describe('a row of machines', () => {
  it('stands the machines side by side, a splitter ahead of each input and a merger behind each output', () => {
    const { placements, refusals } = expandRow(row, sampleCatalog(), sampleWorld());
    expect(refusals).toEqual([]);
    expect(placements.map((p) => [p.ref, p.at])).toEqual([
      ['ingots 1', { near: 'player', offset: { x: 40, y: 40, z: 0 } }],
      ['ingots 1 splitter', { near: 'player', offset: { x: 40, y: 33, z: 1 } }],
      ['ingots 1 merger', { near: 'player', offset: { x: 40, y: 47, z: 1 } }],
      ['ingots 2', { near: 'player', offset: { x: 46, y: 40, z: 0 } }],
      ['ingots 2 splitter', { near: 'player', offset: { x: 46, y: 33, z: 1 } }],
      ['ingots 2 merger', { near: 'player', offset: { x: 46, y: 47, z: 1 } }],
    ]);
  });

  it('joins them with straight belts: splitter to input, output to merger, splitter to splitter, merger to merger', () => {
    const layout = plan([row]);
    expect(layout.refusals).toEqual([]);
    expect(layout.belts.map((b) => [b.ref, b.shape.straight, Math.round(b.shape.length)])).toEqual([
      ['belt ingots 1 splitter → ingots 1', true, 300],
      ['belt ingots 1 → ingots 1 merger', true, 400],
      ['belt ingots 2 splitter → ingots 2', true, 300],
      ['belt ingots 2 → ingots 2 merger', true, 400],
      ['belt ingots 1 splitter → ingots 2 splitter', true, 400],
      ['belt ingots 1 merger → ingots 2 merger', true, 400],
    ]);
    expect(
      layout.counts
        .filter((c) => !c.className.startsWith('Build_Foundation'))
        .map((c) => [c.className, c.count]),
    ).toEqual([
      ['Build_SmelterMk1_C', 2],
      ['Build_ConveyorAttachmentSplitter_C', 2],
      ['Build_ConveyorAttachmentMerger_C', 2],
      ['Build_ConveyorBeltMk1_C', 6],
    ]);
  });

  it('stands on one slab that reaches under its splitters and mergers', () => {
    const layout = plan([row]);
    const base = layout.buildings.find((b) => b.ref === 'ingots 1')?.position.z ?? 0;
    expect(new Set(layout.pieces.map((p) => p.position.z + 200))).toEqual(new Set([base]));
    const onSlab = (x: number, y: number): boolean =>
      layout.pieces.some((p) => Math.abs(p.position.x - x) <= 400 && Math.abs(p.position.y - y) <= 400);
    for (const b of layout.buildings) {
      expect([b.ref, onSlab(b.position.x, b.position.y)]).toEqual([b.ref, true]);
    }
  });

  it('is powered from poles in its own line, one past each end, with every wire overhead', () => {
    // The save's pole Build_PowerPoleMk1_C_2147376392 has a wire to spare; four smelters 6 m
    // apart, centred 15 m south of it, run from 15 to 33 m east of it.
    const source = 'Build_PowerPoleMk1_C_2147376392';
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      [],
      undefined,
      {
        rows: [{ ...row, count: 4, clockPercent: 50, at: { near: source, offset: { x: 15, y: 15 } } }],
        power: { from: source, addGenerators: false },
      },
    );
    expect(layout.refusals).toEqual([]);
    const at = (
      fixtureSave('v12-tier1').byInstance(`Persistent_Level:PersistentLevel.${source}`) as unknown as {
        transform: { translation: { x: number; y: number; z: number } };
      }
    ).transform.translation;
    expect(layout.poles.map((p) => [p.ref, p.position.x - at.x, p.position.y - at.y])).toEqual([
      ['pole 1 for ingots 1 to ingots 4', 1200, 1500],
      ['pole 2 for ingots 1 to ingots 4', 3600, 1500],
    ]);
    const short = (path: string): string => path.slice(path.lastIndexOf('.', path.lastIndexOf('.') - 1) + 1);
    const [first, second] = layout.poles.map((p) => p.name.slice(p.name.lastIndexOf('.') + 1));
    const machine = (n: number): string =>
      layout.buildings
        .find((b) => b.ref === `ingots ${String(n)}`)
        ?.name.split('.')
        .pop() ?? '';
    expect(layout.wires.map((w) => [short(w.source), short(w.target)])).toEqual([
      [`${source}.PowerConnection`, `${first ?? ''}.PowerConnection`],
      [`${first ?? ''}.PowerConnection`, `${machine(1)}.PowerConnection`],
      [`${first ?? ''}.PowerConnection`, `${machine(2)}.PowerConnection`],
      [`${first ?? ''}.PowerConnection`, `${second ?? ''}.PowerConnection`],
      [`${second ?? ''}.PowerConnection`, `${machine(3)}.PowerConnection`],
      [`${second ?? ''}.PowerConnection`, `${machine(4)}.PowerConnection`],
    ]);
    const floor = layout.buildings[0]?.position.z ?? 0;
    const lowest = Math.min(...layout.wires.flatMap((w) => w.shape.instance.locations.map((l) => l.z)));
    expect(lowest - floor).toBeGreaterThanOrEqual(300);
  });

  it('is refused where splitters and mergers are not unlocked', () => {
    const layout = plan([row], 'as the save has them');
    expect(layout.refusals).toContain('ingots 1 splitter: Conveyor Splitter is not unlocked in this save.');
  });

  it('refuses a feed or output faster than its belts carry', () => {
    const { refusals } = expandRow({ ...row, count: 3 }, sampleCatalog(), sampleWorld());
    expect(refusals).toEqual([
      'ingots: its feed is 90 items a minute, more than a Conveyor Belt Mk.1 carries (60); use a faster belt or fewer machines.',
      'ingots: its output is 90 items a minute, more than a Conveyor Belt Mk.1 carries (60); use a faster belt or fewer machines.',
    ]);
  });

  // An assembler's two inputs are 6 m in front of it, 4 m apart; its clearance reaches 8.5 m
  // forward. Reinforced iron plates take 30 plates and 60 screws a minute to make 5.
  const plates: RowRequest = {
    ref: 'plates',
    type: 'Assembler',
    count: 2,
    recipe: 'Reinforced Iron Plate',
    at: { near: 'player', offset: { x: 40, y: 40 } },
    clockPercent: 50,
  };

  it('feeds a second ingredient on its own belt 4 m up and further out, dropping into the other inputs', () => {
    const { placements, links, refusals } = expandRow(plates, sampleCatalog(), sampleWorld());
    expect(refusals).toEqual([]);
    expect(placements.filter((p) => p.ref?.startsWith('plates 1 ')).map((p) => [p.ref, p.at])).toEqual([
      ['plates 1 splitter', { near: 'player', offset: { x: 42, y: 29.5, z: 1 } }],
      ['plates 1 merger', { near: 'player', offset: { x: 40, y: 49.5, z: 1 } }],
      ['plates 1 splitter 2', { near: 'player', offset: { x: 38, y: 26, z: 5 } }],
    ]);
    expect(links.filter((l) => l.from === 'plates 1 splitter 2')).toEqual([
      { from: 'plates 1 splitter 2', to: 'plates 1', fromPort: 'Output2', toPort: 'Input1', mark: 1 },
      {
        from: 'plates 1 splitter 2',
        to: 'plates 2 splitter 2',
        fromPort: 'Output1',
        toPort: 'Input1',
        mark: 1,
      },
    ]);
  });

  it('plans the drop belts straight and no steeper than 30°, clear of the walkway', () => {
    const layout = plan([plates]);
    expect(layout.refusals).toEqual([]);
    const drops = layout.belts.filter((b) => b.ref.startsWith('belt plates 1 splitter 2 → plates 1'));
    expect(drops.map((b) => b.shape.straight)).toEqual([true]);
    const [start, end] = drops[0]?.shape.points ?? [];
    const run = Math.hypot(
      (end?.location.x ?? 0) - (start?.location.x ?? 0),
      (end?.location.y ?? 0) - (start?.location.y ?? 0),
    );
    expect((Math.atan2(400, run) * 180) / Math.PI).toBeLessThanOrEqual(30);
  });

  it('refuses a recipe of two ingredients for a machine with one input, and one of more than two', () => {
    expect(expandRow({ ...plates, type: 'Constructor' }, sampleCatalog(), sampleWorld()).refusals).toEqual([
      'plates: a Constructor has one input, but Reinforced Iron Plate takes two ingredients.',
    ]);
  });
});

describe('a bank of generators', () => {
  // A biomass burner's fuel input is 3 m south of its centre, so the bank turns them half round.
  const bank = {
    ref: 'plant',
    type: 'Biomass Burner',
    count: 3,
    at: { near: 'player', offset: { x: 40, y: 80 } },
  };

  it('turns each generator so its fuel input faces north, a splitter on the supply belt ahead of it', () => {
    const { placements, links, refusals } = expandBank(bank, sampleCatalog(), sampleWorld());
    expect(refusals).toEqual([]);
    const generators = placements.filter((p) => !p.ref?.endsWith('splitter'));
    expect(generators.map((g) => g.yaw)).toEqual([180, 180, 180]);
    expect(links.filter((l) => l.fromPort === 'Output1').map((l) => [l.from, l.to])).toEqual([
      ['plant 1 splitter', 'plant 2 splitter'],
      ['plant 2 splitter', 'plant 3 splitter'],
    ]);
  });

  it('plans as straight belts, strung together from its first generator', () => {
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      [],
      undefined,
      { banks: [bank], power: { from: 'plant 1', addGenerators: false } },
    );
    expect(layout.refusals).toEqual([]);
    expect(layout.belts.every((b) => b.shape.straight)).toBe(true);
    expect(layout.power?.suppliedMW).toBe(90);
    expect(layout.poles.map((p) => p.ref)).toEqual(['pole for plant 2 to plant 3']);
  });
});
