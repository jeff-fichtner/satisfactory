import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { planProductionLp } from '../../src/planner/planner.js';
import { progressionOf } from '../../src/save/progression.js';
import { SaveStore } from '../../src/save/saves.js';
import { WorldStore } from '../../src/world/world.js';
import { realConfig } from './env.js';

// Everything the newest save's next space elevator phase still needs, over two hours, plans with
// the installed game's full data: every target met, raw resources and power named.
describe('real production plan', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const world = new WorldStore(config.worldData);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it("plans what the newest run's next phase still needs, over two hours", async () => {
    const newest = store.list().saves.find((s) => world.has(s.buildVersion));
    if (newest === undefined) throw new Error('No real save is on a game build that has world data.');
    const { save } = await store.load(store.find(newest.fileName));
    const next = progressionOf(save, catalog, world.forBuild(newest.buildVersion)).next;
    if (next === null) throw new Error(`${newest.fileName} has no next phase.`);
    const targets = next.items
      .filter((i) => i.remaining > 0)
      .map((i) => ({ item: i.item, quantity: i.remaining, minutes: 120 }));
    expect(targets.length).toBeGreaterThan(0);
    const plan = await planProductionLp(catalog, { targets });
    expect(plan.blocked).toEqual([]);
    expect(plan.raw.length).toBeGreaterThan(0);
    expect(plan.powerMW).toBeGreaterThan(0);
    for (const t of targets) {
      const made = plan.recipes.some((r) =>
        catalog.recipes.get(r.recipe)?.products.some((p) => p.item === t.item),
      );
      expect(made, t.item).toBe(true);
    }
  });
});
