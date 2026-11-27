import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from '../helpers/client.js';
import { buildEnv } from '../helpers/env.js';
import { writeWorld } from '../helpers/world.js';

// v12-tier1.sav: the six HUB upgrades and two Tier 1 milestones done, at phase 0, nothing
// delivered. Phase 1 takes 50 Smart Plating.
const tier1 = 'space elevator next day air_120826-225210';

let env: ReturnType<typeof buildEnv>;
let server: Awaited<ReturnType<typeof connect>>;

beforeAll(async () => {
  env = buildEnv({ 'v12-tier1.sav': `${tier1}.sav` });
  writeWorld(env.worldDir, 502094);
  server = await connect(env.env);
});

afterAll(async () => {
  await server.close();
  env.cleanup();
});

describe('progression tools', () => {
  it('report the phase, what the next one needs, the tiers open and what is unlocked, by name', async () => {
    const answer = await server.call('progression', { save: tier1 });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as {
      phase: number;
      tiersOpen: number;
      next: { phase: number; items: { item: string; remaining: number }[] };
      unlocked: { milestones: string[] };
    };
    expect([data.phase, data.tiersOpen, data.next.phase]).toEqual([0, 2, 1]);
    expect(data.next.items).toEqual([expect.objectContaining({ item: 'Smart Plating', remaining: 50 })]);
    expect(data.unlocked.milestones).toContain('HUB Upgrade 1');
    expect(answer.text).toContain('phase 1 needs 50 more Smart Plating');
  });

  it('list what is still locked, what can be unlocked now first, with costs and unlocks by name', async () => {
    const answer = await server.call('what_to_unlock', { save: tier1, type: 'milestones' });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as {
      locked: {
        name: string;
        available: boolean;
        cost: { item: string }[];
        unlocks: { buildings: string[] };
      }[];
      availableNow: number;
    };
    expect(data.availableNow).toBeGreaterThan(0);
    expect(data.locked[0]?.available).toBe(true);
    const logistics = data.locked.find((l) => l.name === 'Logistics');
    expect(logistics?.unlocks.buildings).toEqual(
      expect.arrayContaining(['Conveyor Splitter', 'Conveyor Merger']),
    );
    expect(logistics?.cost.map((c) => c.item)).toContain('Iron Plate');
  });

  it('describe anything in the game data by name without a save, and refuse a name it lacks', async () => {
    const smelter = await server.call('game_info', { name: 'Smelter' });
    expect(smelter.isError, smelter.text).toBe(false);
    const matches = (smelter.data as { matches: { kind: string; buildCost: { item: string }[] }[] }).matches;
    expect(matches[0]?.kind).toBe('building');
    expect(matches[0]?.buildCost.map((c) => c.item)).toEqual(['Iron Rod', 'Wire']);
    const missing = await server.call('game_info', { name: 'Unobtainium' });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain('"Unobtainium" is not an item, building, recipe or milestone');
  });
});
