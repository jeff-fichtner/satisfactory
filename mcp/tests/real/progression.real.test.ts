import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { lockedSchematics, progressionOf } from '../../src/save/progression.js';
import { SaveStore } from '../../src/save/saves.js';
import { WorldStore } from '../../src/world/world.js';
import { realConfig } from './env.js';

// The newest save on a build with world data reads; and the manual save the new-run fixture is cut
// from (bot_test_251126-210940: a new run, nothing done) reads as the game shows it: phase 0, no
// tier beyond 0 open, nothing unlocked, the first HUB upgrade the only thing to unlock, 50 Smart
// Plating for phase 1.
describe('real progression', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const world = new WorldStore(config.worldData);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it('reads the newest save on a build with world data', async () => {
    const newest = store.list().saves.find((s) => world.has(s.buildVersion));
    if (newest === undefined) throw new Error('No real save is on a game build that has world data.');
    const { save } = await store.load(store.find(newest.fileName));
    const p = progressionOf(save, catalog, world.forBuild(newest.buildVersion));
    expect(p.phase).toBeGreaterThanOrEqual(0);
  });

  it('reads a new run as the game shows it', async () => {
    const info = store.list().saves.find((s) => s.fileName === 'bot_test_251126-210940.sav');
    if (info === undefined) throw new Error('The manual save bot_test_251126-210940 is missing.');
    const { save } = await store.load(store.find(info.fileName));
    const run = world.forBuild(info.buildVersion);
    expect(progressionOf(save, catalog, run)).toMatchObject({
      phase: 0,
      tiersOpen: 0,
      next: { phase: 1, items: [{ item: 'Desc_SpaceElevatorPart_1_C', remaining: 50 }] },
      unlocked: { milestones: [], research: [], alternates: [] },
    });
    const now = lockedSchematics(save, catalog, run).filter((l) => l.available);
    expect(now.map((l) => l.displayName)).toEqual(['HUB Upgrade 1']);
  });
});
