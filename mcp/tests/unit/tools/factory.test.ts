import { rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from '../helpers/client.js';
import { fixtureEnv } from '../helpers/env.js';
import { writeWorld } from '../helpers/world.js';

let fixture: ReturnType<typeof fixtureEnv>;
let server: Awaited<ReturnType<typeof connect>>;

beforeAll(async () => {
  fixture = fixtureEnv();
  server = await connect(fixture.env);
});

afterAll(async () => {
  await server.close();
  fixture.cleanup();
});

describe('factory tools', () => {
  it('answer from the chosen save and name it', async () => {
    await server.call('choose_save', { save: 'grass_1.11_120326-224904' });
    const answer = await server.call('production_rates', { item: 'Iron Rod' });
    expect(answer.isError).toBe(false);
    expect(answer.text).toContain('grass_1.11_120326-224904');
    const data = answer.data as {
      save: { followMode: string };
      rates: { item: string; net: number; status: string }[];
    };
    expect(data.save.followMode).toBe('pinned');
    expect(data.rates).toEqual([
      expect.objectContaining({ item: 'Desc_IronRod_C', net: -14.4, status: 'shortfall' }),
    ]);
  });

  it("count extractors when world data exists for the save's build, and name the build when not", async () => {
    // The fixture saves of grass_1.11 are game build 463028; v12-start is 502094.
    const worldDir = fixture.env.SATISFACTORY_WORLD_DATA;
    if (worldDir === undefined) throw new Error('fixture env has no SATISFACTORY_WORLD_DATA');
    writeWorld(worldDir, 463028);
    const counted = await server.call('production_rates', { save: 'early-later.sav', item: 'Iron Ore' });
    const data = counted.data as {
      rates: { producedPerMin: number }[];
      extractorsWithoutRate: unknown[];
      worldData: { build: number };
    };
    expect(data.rates[0]?.producedPerMin).toBe(252);
    expect(data.extractorsWithoutRate).toEqual([]);
    expect(data.worldData.build).toBe(463028);

    const missing = await server.call('production_rates', { save: 'v12-start.sav' });
    expect(missing.isError).toBe(false);
    expect(missing.text).toMatch(/game build 502094 \(builds on hand: 463028\)/);
    rmSync(join(worldDir, 'world-463028.json'));
  });

  it('follow a session to its newest save', async () => {
    const answer = await server.call('whats_built', { save: 'grass_1.11' });
    expect((answer.data as { save: { saveName: string } }).save.saveName).toBe('grass_1.11_150326-232600');
  });

  it('list buildings of one type with positions', async () => {
    const answer = await server.call('whats_built', { save: 'early.sav', type: 'Smelter' });
    const data = answer.data as { buildings: { recipe: string; position: { x: number } }[] };
    expect(data.buildings.map((b) => b.recipe).sort()).toEqual([
      'Recipe_IngotCopper_C',
      'Recipe_IngotIron_C',
    ]);
  });

  it('report stock and compare saves', async () => {
    const stock = await server.call('stock', { save: 'early-later.sav', item: 'Iron Plate' });
    expect((stock.data as { stock: { containers: number }[] }).stock[0]?.containers).toBe(4861);
    const diff = await server.call('compare_saves', { from: 'early.sav', to: 'early-later.sav' });
    const built = (diff.data as { built: { className: string; count: number }[] }).built;
    expect(built.find((b) => b.className === 'Build_SmelterMk1_C')?.count).toBe(8);
  });

  it('return an error naming the problem for an unknown save', async () => {
    const answer = await server.call('stock', { save: 'no-such-save' });
    expect(answer.isError).toBe(true);
    expect(answer.text).toContain('no-such-save');
  });
});
