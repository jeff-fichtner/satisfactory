import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { beltLines } from '../../src/save/logistics.js';
import { pipeRuns } from '../../src/save/pipes.js';
import { powerGrids } from '../../src/save/power.js';
import { SaveStore } from '../../src/save/saves.js';
import { WorldStore } from '../../src/world/world.js';
import { realConfig } from './env.js';

// The newest save of every session computes its grids, belts and pipes; and in the save the mid fixture
// is cut from (grass_1.11_150326-232600), the belt from a merger into a storage container carries
// 100 a minute on a Mk.1 belt (60), and is flagged.
describe('real grid and belt health', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const world = new WorldStore(config.worldData);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it("computes every session's newest grids and belts", async () => {
    const newest = new Map<string, string>();
    for (const s of store.list().saves) if (!newest.has(s.session)) newest.set(s.session, s.fileName);
    for (const fileName of newest.values()) {
      const ref = store.find(fileName);
      const { save } = await store.load(ref);
      const nodes = world.has(ref.buildVersion) ? world.forBuild(ref.buildVersion).nodeLookup : undefined;
      expect(() => powerGrids(save, catalog), fileName).not.toThrow();
      expect(() => beltLines(save, catalog, nodes), fileName).not.toThrow();
      const pipes = await pipeRuns(save, catalog, nodes);
      expect(
        pipes.every((p) => p.flowPerMin === null || p.flowPerMin >= 0),
        fileName,
      ).toBe(true);
    }
  });

  it('flags the known overloaded belt', async () => {
    const { save } = await store.load(store.find('grass_1.11_150326-232600.sav'));
    const over = beltLines(save, catalog, undefined).filter((l) => l.overloaded);
    const known = over.find((l) => l.id.endsWith('Build_ConveyorBeltMk1_C_2145859988'));
    expect(known?.flowPerMin).toBeCloseTo(100, 4);
    expect(known?.capacityPerMin).toBe(60);
  });
});
