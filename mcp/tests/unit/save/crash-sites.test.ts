import { describe, expect, it } from 'vitest';
import { crashSiteStates } from '../../../src/save/crash-sites.js';
import { fixtureSave } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// mid.sav: pod BP_DropPod14_389 (opening it takes 130 steel plates) has been opened
// and its hard drive taken; its own roll and two of its debris rolls are in the save, two debris
// pieces taken. Pod BP_DropPod1_0 (needs power) is unopened, its own roll saved, its debris not.
const level = 'Persistent_Level:PersistentLevel.';
const at = (id: string) => sampleWorld().crashSites.find((c) => c.id === `${level}${id}`);

describe('crash sites as the save stands', () => {
  it('list the nearest unopened sites first, with what opening each needs', () => {
    const near = at('BP_DropPod1_0')?.position;
    if (near == null) throw new Error('no site');
    const sites = crashSiteStates(fixtureSave('mid'), sampleWorld(), { from: near });
    expect(sites[0]).toMatchObject({
      id: `${level}BP_DropPod1_0`,
      distance: 0,
      opened: false,
      looted: false,
      requirement: { kind: 'power' },
    });
    expect(sites.map((s) => s.id)).not.toContain(`${level}BP_DropPod14_389`);
    expect(sites.every((s, i) => i === 0 || (sites[i - 1]?.distance ?? 0) <= s.distance)).toBe(true);
  });

  it('give the exact loot where the save holds the roll, and the odds where it does not', () => {
    const near = at('BP_DropPod1_0')?.position;
    const world = at('BP_DropPod1_0');
    if (near == null || world === undefined) throw new Error('no site');
    const [site] = crashSiteStates(fixtureSave('mid'), sampleWorld(), { from: near, limit: 1 });
    const pod = site?.loot.find((l) => l.source === `${level}BP_DropPod1_0`);
    expect(pod?.items).toEqual(world.loot.find((l) => l.id === world.id)?.bundles?.[1]?.items);
    const unrolled = site?.loot.filter((l) => l.source !== world.id) ?? [];
    expect(unrolled.length).toBeGreaterThan(0);
    for (const source of unrolled) {
      expect(source.items).toBeUndefined();
      expect(source.bundles?.reduce((s, b) => s + b.chance, 0)).toBeCloseTo(1, 9);
    }
  });

  it('show an opened site, its hard drive and taken debris, when asked for opened ones too', () => {
    const sites = crashSiteStates(fixtureSave('mid'), sampleWorld(), {
      from: { x: 0, y: 0, z: 0 },
      includeOpened: true,
      limit: 50,
    });
    const opened = sites.find((s) => s.id === `${level}BP_DropPod14_389`);
    expect(opened).toMatchObject({ opened: true, looted: true });
    expect(opened?.loot.filter((l) => l.taken).map((l) => l.source.slice(level.length))).toEqual([
      'BP_DebrisActor_021242',
      'BP_DebrisActor_021243',
    ]);
    expect(opened?.loot.filter((l) => !l.taken).every((l) => l.items !== undefined)).toBe(true);
  });
});
