import { describe, expect, it } from 'vitest';
import { beltLines } from '../../../src/save/logistics.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav: a Mk.1 miner on a pure limestone node gives 120 a minute into a Mk.1 belt that
// carries 60, the only overloaded run. mid.sav: a factory of splitters, mergers and storage.
const lines = (name: 'v12-tier1' | 'mid') =>
  beltLines(fixtureSave(name), sampleCatalog(), sampleWorld().nodeLookup);
const short = (id: string): string => id.slice(id.lastIndexOf('.') + 1);

describe('belt flow as the save stands', () => {
  it('flags the run that would carry more than its slowest belt, with its capacity, flow and place', () => {
    const over = lines('v12-tier1').filter((l) => l.overloaded);
    expect(over.map((l) => [short(l.from?.building ?? ''), l.flowPerMin, l.capacityPerMin])).toEqual([
      ['Build_MinerMk1_C_2147381518', 120, 60],
    ]);
    expect(over[0]?.position).toBeDefined();
  });

  it('shares a splitter evenly among the outputs in use, and passes on what a merger takes in', () => {
    const all = lines('mid');
    const into = (b: string) => all.filter((l) => l.to?.building === b);
    const outOf = (b: string) => all.filter((l) => l.from?.building === b);
    const known = (ls: typeof all) => ls.every((l) => l.flowPerMin !== null);
    const splitter = all
      .map((l) => l.from?.building ?? '')
      .find((b) => b.includes('Splitter') && outOf(b).length > 1 && known(into(b)) && into(b).length > 0);
    const merger = all
      .map((l) => l.from?.building ?? '')
      .find((b) => b.includes('Merger') && into(b).length > 1 && known(into(b)));
    if (splitter === undefined || merger === undefined) throw new Error('no splitter or merger to check');
    const sum = (ls: typeof all) => ls.reduce((s, l) => s + (l.flowPerMin ?? 0), 0);
    for (const out of outOf(splitter))
      expect(out.flowPerMin).toBeCloseTo(sum(into(splitter)) / outOf(splitter).length, 9);
    expect(outOf(merger)[0]?.flowPerMin).toBeCloseTo(sum(into(merger)), 9);
  });

  it('leaves a run unknown when what feeds it is unknown', () => {
    const all = lines('mid');
    expect(all.filter((l) => l.from === null).every((l) => l.flowPerMin === null)).toBe(true);
    expect(all.some((l) => l.flowPerMin === null)).toBe(true);
    expect(all.filter((l) => l.flowPerMin === null).every((l) => !l.overloaded)).toBe(true);
  });
});
