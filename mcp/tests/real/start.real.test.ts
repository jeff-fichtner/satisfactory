import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { SaveStore } from '../../src/save/saves.js';
import { partsOf } from '../../src/start/parts.js';
import { unlockPath } from '../../src/start/path.js';
import { WorldStore } from '../../src/world/world.js';
import { realConfig } from './env.js';

// The manual save bot_test_251126-210940 is a new run with nothing done; against the installed
// game's data its path to phase 1 is the six HUB upgrades, Base Building, Logistics and Part
// Assembly, and the first upgrade's iron rods come from the craft bench.
describe('real unlock path', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const world = new WorldStore(config.worldData);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it('runs from a new run to phase 1 as the game data says', async () => {
    const info = store.list().saves.find((s) => s.fileName === 'bot_test_251126-210940.sav');
    if (info === undefined) throw new Error('The manual save bot_test_251126-210940 is missing.');
    const { save } = await store.load(store.find(info.fileName));
    const run = world.forBuild(info.buildVersion);
    const path = unlockPath(save, catalog, run);
    expect(path.blocked).toEqual([]);
    expect(path.steps.map((s) => s.displayName)).toEqual([
      'HUB Upgrade 1',
      'HUB Upgrade 2',
      'HUB Upgrade 3',
      'HUB Upgrade 4',
      'HUB Upgrade 5',
      'HUB Upgrade 6',
      'Base Building',
      'Logistics',
      'Part Assembly',
    ]);
    const [first] = partsOf(path, save, catalog, run);
    expect(first?.parts).toEqual([
      expect.objectContaining({
        item: 'Desc_IronRod_C',
        needed: 10,
        how: { kind: 'craft bench', recipe: 'Recipe_IronRod_C' },
      }),
    ]);
  });
});
