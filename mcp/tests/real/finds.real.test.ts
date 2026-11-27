import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolvePoint } from '../../src/build/layout.js';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { crashSiteStates } from '../../src/save/crash-sites.js';
import { nearestCollectibles, nearestNodes } from '../../src/save/finds.js';
import { SaveStore } from '../../src/save/saves.js';
import { couponShop, sinkStanding } from '../../src/save/sink.js';
import { WorldStore } from '../../src/world/world.js';
import { realConfig } from './env.js';

// The manual save the new-run fixture is cut from (bot_test_251126-210940, the current game
// build): from where the player stands, the nearest crash sites, their requirements and loot, the
// nearest iron nodes and collectibles, and an empty sink. Pinned from the readers; the user checks
// them in the game once (open item G10). The user's grass_1.11 saves are on a build without world
// data on this machine, so they cannot be read for crash sites.
describe('real finds', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it('read the nearest crash sites, nodes and collectibles of a new run, and its empty sink', async () => {
    const ref = store.find('bot_test_251126-210940.sav');
    const { save } = await store.load(ref);
    const world = new WorldStore(config.worldData).forBuild(ref.buildVersion);
    const at = resolvePoint({ near: 'player' }, save, world);
    if (typeof at === 'string') throw new Error(at);
    const sites = crashSiteStates(save, world, { from: at.position, limit: 3 });
    expect(
      sites.map((s) => [s.id.slice(s.id.lastIndexOf('.') + 1), Math.round(s.distance), s.requirement.kind]),
    ).toEqual([
      ['BP_DropPod3_8348', 238, 'items'],
      ['BP_DropPod2_1325', 612, 'none'],
      ['BP_DropPod4_13058', 613, 'items'],
    ]);
    expect(sites[0]?.requirement.items).toEqual([{ item: 'Desc_Rotor_C', amount: 21 }]);
    expect(sites[0]?.loot.every((l) => l.items !== undefined)).toBe(true);
    expect(sites[1]?.loot.every((l) => l.bundles !== undefined)).toBe(true);
    expect(
      nearestNodes(save, catalog, world, { from: at.position, resource: 'Desc_OreIron_C', limit: 1 }).map(
        (n) => [n.id.slice(n.id.lastIndexOf('.') + 1), n.purity, Math.round(n.distance)],
      ),
    ).toEqual([['BP_ResourceNode153', 'normal', 44]]);
    expect(
      nearestCollectibles(save, world, { from: at.position, limit: 1 }).map((c) => [
        c.kind,
        Math.round(c.distance),
      ]),
    ).toEqual([['somersloop', 90]]);
    expect(sinkStanding(save, catalog)).toEqual({
      points: 0,
      dnaPoints: 0,
      pointLevel: 0,
      coupons: { ready: 0, held: 0 },
    });
    expect(couponShop(save, catalog).some((s) => s.bought)).toBe(false);
  });
});
