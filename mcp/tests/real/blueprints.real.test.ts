import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { indexBlueprints } from '../../src/blueprints/index.js';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { realConfig } from './env.js';

// Every blueprint in the user's game folder and repo library indexes within a minute, each read
// whole or marked incomplete.
describe('real blueprint library', () => {
  const config = realConfig();
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it('indexes every blueprint within a minute, each readable or incomplete', () => {
    const started = Date.now();
    const index = indexBlueprints(config.blueprintDir, config.repoBlueprints, catalog);
    expect(Date.now() - started).toBeLessThan(60_000);
    expect(index.length).toBeGreaterThan(100);
    expect(index.every((e) => e.complete || e.recipes.length === 0)).toBe(true);
    expect(index.filter((e) => e.complete).length).toBeGreaterThan(index.length * 0.9);
  });
});
