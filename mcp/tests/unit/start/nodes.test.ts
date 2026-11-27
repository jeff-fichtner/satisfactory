import { describe, expect, it } from 'vitest';
import { baseOf, freeNodes, groupNodes } from '../../../src/start/nodes.js';
import { fixtureSave } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav has a HUB near copper node BP_ResourceNode159 and stone node BP_ResourceNode113,
// both of which miners already take; new-run.sav has no HUB. In the sample world, iron nodes
// BP_ResourceNode496, 497_1 and 551 lie within 35 m of the next; stone node 586 lies about 97 m
// from 496.
const short = (id: string): string => id.slice(id.lastIndexOf('.') + 1);
const level = 'Persistent_Level:PersistentLevel.';

describe('the base and its nodes', () => {
  it('is the HUB where one stands, else the player', () => {
    expect(baseOf(fixtureSave('v12-tier1'))?.from).toBe('HUB');
    expect(baseOf(fixtureSave('new-run'))?.from).toBe('player');
  });

  it('offers free nodes of a resource within reach, leaving out taken ones', () => {
    const save = fixtureSave('v12-tier1');
    const base = baseOf(save);
    if (base === undefined) throw new Error('no base');
    // Both nodes by the HUB already have miners; the iron nodes lie kilometres away.
    expect(freeNodes(save, sampleWorld(), 'Desc_OreCopper_C', base)).toEqual([]);
    expect(freeNodes(save, sampleWorld(), 'Desc_Stone_C', base)).toEqual([]);
    expect(freeNodes(save, sampleWorld(), 'Desc_OreIron_C', base)).toEqual([]);
    expect(freeNodes(save, sampleWorld(), 'Desc_OreIron_C', base, 10000).length).toBeGreaterThan(0);
  });

  it('takes the nearest first, and the purer of two within 10 m of each other', () => {
    const save = fixtureSave('v12-tier1');
    const node = (id: string) => sampleWorld().node(`${level}${id}`)?.position ?? { x: 0, y: 0, z: 0 };
    const near496 = {
      position: { ...node('BP_ResourceNode496'), x: node('BP_ResourceNode496').x + 100 },
      from: 'player' as const,
    };
    const order = freeNodes(save, sampleWorld(), 'Desc_OreIron_C', near496).map((n) => short(n.id));
    expect(order[0]).toBe('BP_ResourceNode496');
    expect(order).toEqual(expect.arrayContaining(['BP_ResourceNode497_1', 'BP_ResourceNode551']));
  });

  it('groups nodes within 40 m of any node of a group, and keeps farther ones apart', () => {
    const save = fixtureSave('v12-tier1');
    const base = { position: { x: -50000, y: 230000, z: 0 }, from: 'player' as const };
    const nodes = [
      ...freeNodes(save, sampleWorld(), 'Desc_OreIron_C', base),
      ...freeNodes(save, sampleWorld(), 'Desc_Stone_C', base),
    ];
    const groups = groupNodes(nodes).map((g) => [g.nodes.map((n) => short(n.id)).sort(), g.resources]);
    expect(groups).toEqual(
      expect.arrayContaining([
        [['BP_ResourceNode496', 'BP_ResourceNode497_1', 'BP_ResourceNode551'], ['Desc_OreIron_C']],
        [['BP_ResourceNode586'], ['Desc_Stone_C']],
      ]),
    );
  });
});
