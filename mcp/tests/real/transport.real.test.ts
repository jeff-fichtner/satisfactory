import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadCatalog } from '../../src/gamedata/catalog.js';
import { SaveStore } from '../../src/save/saves.js';
import { trainRoutes } from '../../src/save/transport.js';
import { realConfig } from './env.js';

// The user's grass_1.11 run has three trains, each from loading stations to one unloading
// station; none of the fixture saves has trains. Rubber and plastic reach Amsterdam's platforms
// from refineries by belt (50 and 150 a minute).
describe('real train routes', () => {
  const config = realConfig();
  const store = new SaveStore(config.saveDirs);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));

  it("reads each train's stops, what they load and unload, its vehicles and its rates", async () => {
    const { save } = await store.load(store.find('grass_1.11_autosave_0.sav'));
    const routes = trainRoutes(save, catalog, undefined);
    expect(routes.map((r) => r.stops.map((s) => s.station))).toEqual([
      ['Amsterdam', 'Hamburg'],
      ['Gare', 'Goes'],
      ['Dordrecht', 'Novosibirsk', 'Venray'],
    ]);
    expect(routes[0]?.stops).toEqual([
      { station: 'Amsterdam', loads: ['Desc_Rubber_C', 'Desc_Plastic_C'], unloads: [], platforms: 2 },
      { station: 'Hamburg', loads: [], unloads: ['Desc_Rubber_C', 'Desc_Plastic_C'], platforms: 3 },
    ]);
    expect(routes.map((r) => r.vehicles)).toEqual([
      { locomotives: 1, wagons: 1 },
      { locomotives: 1, wagons: 2 },
      { locomotives: 1, wagons: 1 },
    ]);
    expect(routes[0]?.ratePerMin).toEqual([
      { item: 'Desc_Rubber_C', rate: 50 },
      { item: 'Desc_Plastic_C', rate: 150 },
    ]);
  });
});
