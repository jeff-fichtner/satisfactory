import { describe, expect, it } from 'vitest';
import { nearestCollectibles, nearestNodes } from '../../../src/save/finds.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav: miners stand on copper node BP_ResourceNode159 and limestone node
// BP_ResourceNode113. The sample world keeps every node the fixture saves' extractors sit on and
// the first collectible of each kind.
const level = 'Persistent_Level:PersistentLevel.';
const save = () => fixtureSave('v12-tier1');

describe('nodes and collectibles as the save stands', () => {
  it('list the nearest untapped nodes first, by straight distance in metres', () => {
    const from = sampleWorld().node(`${level}BP_ResourceNode159`)?.position;
    if (from == null) throw new Error('no node');
    const nodes = nearestNodes(save(), sampleCatalog(), sampleWorld(), { from });
    expect(nodes.map((n) => n.id)).not.toContain(`${level}BP_ResourceNode159`);
    expect(nodes.every((n, i) => i === 0 || (nodes[i - 1]?.distance ?? 0) <= n.distance)).toBe(true);
    expect(nodes.every((n) => !n.tapped)).toBe(true);
    const withTapped = nearestNodes(save(), sampleCatalog(), sampleWorld(), { from, tapped: true });
    expect(withTapped[0]).toMatchObject({ id: `${level}BP_ResourceNode159`, tapped: true, distance: 0 });
  });

  it('filter by resource and purity', () => {
    const from = { x: 0, y: 0, z: 0 };
    const iron = nearestNodes(save(), sampleCatalog(), sampleWorld(), {
      from,
      resource: 'Desc_OreIron_C',
      limit: 50,
    });
    expect(iron.length).toBeGreaterThan(0);
    expect(iron.every((n) => n.resource === 'Desc_OreIron_C')).toBe(true);
    const pure = nearestNodes(save(), sampleCatalog(), sampleWorld(), { from, purity: 'pure', limit: 50 });
    expect(pure.every((n) => n.purity === 'pure')).toBe(true);
  });

  it('leave out collectibles the save has taken, and filter by kind', () => {
    const from = { x: 0, y: 0, z: 0 };
    const all = nearestCollectibles(save(), sampleWorld(), { from, limit: 50 });
    expect(all).toHaveLength(sampleWorld().collectibles.length);
    const first = all[0];
    if (first === undefined) throw new Error('no collectibles');
    const taken = { ...save(), taken: new Set([first.id]) };
    expect(nearestCollectibles(taken, sampleWorld(), { from, limit: 50 }).map((c) => c.id)).not.toContain(
      first.id,
    );
    expect(
      nearestCollectibles(save(), sampleWorld(), { from, kind: 'somersloop' }).map((c) => c.kind),
    ).toEqual(['somersloop']);
  });
});
