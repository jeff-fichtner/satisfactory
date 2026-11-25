import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from '../helpers/client.js';
import { fixtureEnv } from '../helpers/env.js';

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
