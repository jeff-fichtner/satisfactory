import { describe, expect, it } from 'vitest';
import { nextMoves } from '../../../src/now/moves.js';
import type { Standing } from '../../../src/start/parts.js';
import { sampleCatalog } from '../helpers/data.js';

const motor = 'Desc_Motor_C';
const stator = 'Desc_Stator_C';
const everything = new Set(sampleCatalog().recipes.keys());

const standing = (over: {
  held?: Record<string, number>;
  made?: Record<string, number>;
  unlocked?: Set<string>;
}): Standing => ({
  held: new Map(Object.entries(over.held ?? {})),
  made: new Map(Object.entries(over.made ?? {})),
  unlocked: over.unlocked ?? everything,
});

const moves = (wants: Record<string, number>, over: Parameters<typeof standing>[0]) =>
  nextMoves(
    Object.entries(wants).map(([item, amount]) => ({ item, amount })),
    standing(over),
    sampleCatalog(),
  );

describe('the next moves', () => {
  it('bring a part that is all held', () => {
    expect(moves({ [motor]: 10 }, { held: { [motor]: 12 } })).toEqual([
      { kind: 'bring', item: motor, wanted: motor },
    ]);
  });

  it('automate a part nothing makes, with its machine', () => {
    expect(moves({ [motor]: 10 }, { made: { [stator]: 5, Desc_Rotor_C: 4 } })).toEqual([
      { kind: 'automate', item: motor, wanted: motor, machine: 'Build_AssemblerMk1_C' },
    ]);
  });

  it('start with the first part down the chain that nothing makes, saying what it is for', () => {
    const made = { Desc_Rotor_C: 4, Desc_SteelPipe_C: 20 };
    expect(moves({ [motor]: 10 }, { made, held: { Desc_Wire_C: 500 } })[0]).toMatchObject({
      kind: 'automate',
      item: stator,
      wanted: motor,
    });
  });

  it('pass over a part of the chain that is held in full', () => {
    const held = { Desc_Rotor_C: 20, [stator]: 20 };
    expect(moves({ [motor]: 10 }, { held })[0]).toMatchObject({ kind: 'automate', item: motor });
  });

  it('add a machine for a part the factory takes over an hour for, the longest first, after what nothing makes', () => {
    const list = moves(
      { [stator]: 600, [motor]: 1000, Desc_IronRod_C: 10 },
      { made: { [stator]: 5, [motor]: 2 }, held: { Desc_IronIngot_C: 10 } },
    );
    expect(list.map((m) => [m.kind, m.item])).toEqual([
      ['automate', 'Desc_IronRod_C'],
      ['speed up', motor],
      ['speed up', stator],
    ]);
    expect(list[1]).toMatchObject({ minutes: 500, machine: 'Build_AssemblerMk1_C' });
  });

  it('leave out a part the factory finishes within the hour', () => {
    expect(moves({ [motor]: 100 }, { made: { [motor]: 5 } })).toEqual([]);
  });

  it('craft a part at the bench while its machine is locked', () => {
    const unlocked = new Set(['Recipe_IronRod_C']);
    expect(moves({ Desc_IronRod_C: 10 }, { unlocked, made: { Desc_IronIngot_C: 30 } })).toMatchObject([
      { kind: 'craft', item: 'Desc_IronRod_C', recipe: 'Recipe_IronRod_C', crafts: 10 },
    ]);
  });

  it('say a part has to be unlocked when nothing unlocked makes it', () => {
    expect(moves({ Desc_SpaceElevatorPart_2_C: 5 }, { unlocked: new Set() })).toEqual([
      { kind: 'unlock', item: 'Desc_SpaceElevatorPart_2_C', wanted: 'Desc_SpaceElevatorPart_2_C' },
    ]);
  });
});
