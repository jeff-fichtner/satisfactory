import { join } from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import { readSave, type RawSave } from '../../../src/save/parse.js';

// Expected values were read from the fixtures with the parser directly (object and
// instance counts) and from the save header.
const fixtures = join(import.meta.dirname, '..', '..', 'fixtures');
let early: RawSave;
let mid: RawSave;

beforeAll(() => {
  early = readSave(join(fixtures, 'early.sav'));
  mid = readSave(join(fixtures, 'mid.sav'));
});

describe('header', () => {
  it('reads session, save name, versions, time and play time', () => {
    expect(early.header).toEqual({
      session: 'grass_1.11',
      saveName: 'grass_1.11_100326-212854',
      saveVersion: 52,
      buildVersion: 463028,
      saveTime: new Date('2026-03-11T04:28:54.128Z'),
      playSeconds: 1597,
    });
  });
});

describe('objects', () => {
  it('collects objects across every level', () => {
    expect(early.objects).toHaveLength(1613);
    expect(mid.objects).toHaveLength(14832);
  });

  it('indexes objects by class name', () => {
    expect(early.byClass('Char_Player_C')).toHaveLength(1);
    expect(mid.byClass('Build_SmelterMk1_C')).toHaveLength(24);
    expect(mid.byClass('Build_NoSuchThing_C')).toEqual([]);
  });

  it('indexes objects by instance name', () => {
    const smelter = mid.byClass('Build_SmelterMk1_C')[0];
    if (smelter === undefined) throw new Error('fixture has no smelter');
    expect(mid.byInstance(smelter.instanceName)).toBe(smelter);
  });
});

describe('lightweight buildables', () => {
  it('expands each instance with its type and transform', () => {
    expect(early.lightweight).toEqual([]);
    expect(mid.lightweight).toHaveLength(2404);
    const foundations = mid.lightweight.filter((b) => b.className === 'Build_Foundation_8x4_01_C');
    expect(foundations).toHaveLength(875);
    const position = foundations[0]?.transform.translation;
    expect([typeof position?.x, typeof position?.y, typeof position?.z]).toEqual([
      'number',
      'number',
      'number',
    ]);
  });
});

describe('taken objects', () => {
  it('lists the instance names of world objects the player took', () => {
    expect(early.taken.size).toBe(0);
    expect(mid.taken.size).toBe(212);
    expect(mid.taken.has('Persistent_Level:PersistentLevel.BP_WAT110')).toBe(true);
  });
});
