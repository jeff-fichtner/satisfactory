import { describe, expect, it } from 'vitest';
import { poleSlots, rowsOf, type PoweredMachine } from '../../../src/build/poles.js';

// Machines 5 m wide (along x) and 10 m deep, facing north, so their rows run east.
function machine(ref: string, x: number, y = 0, z = 0, width = 500): PoweredMachine {
  return {
    ref,
    connection: `${ref}.PowerConnection`,
    socket: { x: x + 220, y: y - 310, z: z + 480 },
    position: { x, y, z },
    groundZ: z,
    box: { min: { x: x - width / 2, y: y - 500, z }, max: { x: x + width / 2, y: y + 500, z: z + 850 } },
    axis: 'x',
  };
}

/** A row of n machines 1 m apart, from x = 0. */
const row = (n: number): PoweredMachine[] =>
  Array.from({ length: n }, (_, i) => machine(`m${String(i + 1)}`, i * 600));

describe('rows of machines', () => {
  it('group machines side by side on one line and height, ordered along it', () => {
    const rows = rowsOf([machine('c', 1200), machine('a', 0), machine('b', 600), machine('far', 5000)]);
    expect(rows.map((r) => r.map((m) => m.ref))).toEqual([['a', 'b', 'c'], ['far']]);
  });

  it('keep machines on another line, another floor or facing the other way apart', () => {
    const turned = { ...machine('turned', 1200), axis: 'y' as const };
    const rows = rowsOf([machine('a', 0), machine('b', 600, 800), machine('c', 600, 0, 400), turned]);
    expect(rows).toHaveLength(4);
  });
});

describe('poles for a row', () => {
  const ends = (slots: ReturnType<typeof poleSlots>): unknown =>
    typeof slots === 'string'
      ? slots
      : slots.map((s) => [s.position.x, s.position.y, s.machines.map((m) => m.ref)]);

  it('stand one pole past the end nearer the source when it can feed the whole row', () => {
    expect(ends(poleSlots(row(2), 2, 80, { x: -5000, y: 0, z: 0 }))).toEqual([[-300, 0, ['m1', 'm2']]]);
    expect(ends(poleSlots(row(2), 2, 80, { x: 9000, y: 0, z: 0 }))).toEqual([[900, 0, ['m1', 'm2']]]);
  });

  it('stand a pole past each end, each feeding the machines nearest it', () => {
    expect(ends(poleSlots(row(4), 2, 80, { x: 0, y: 0, z: 0 }))).toEqual([
      [-300, 0, ['m1', 'm2']],
      [2100, 0, ['m3', 'm4']],
    ]);
  });

  it('add a pole in a gap between machines only where the end poles cannot reach', () => {
    expect(ends(poleSlots(row(6), 2, 80, { x: 0, y: 0, z: 0 }))).toEqual([
      [-300, 0, ['m1', 'm2']],
      [1500, 0, ['m3', 'm4']],
      [3300, 0, ['m5', 'm6']],
    ]);
    expect(ends(poleSlots(row(5), 2, 80, { x: 0, y: 0, z: 0 }))).toEqual([
      [-300, 0, ['m1', 'm2']],
      [1500, 0, ['m3']],
      [2700, 0, ['m4', 'm5']],
    ]);
  });

  it('refuse a gap too narrow for a pole, naming the machines', () => {
    const tight = [0, 1, 2, 3, 4].map((i) => machine(`t${String(i + 1)}`, i * 550));
    expect(poleSlots(tight, 2, 80, { x: 0, y: 0, z: 0 })).toBe(
      't3 and t4 stand 50 cm apart, too close for a pole between them; leave a 1 m gap',
    );
  });
});
