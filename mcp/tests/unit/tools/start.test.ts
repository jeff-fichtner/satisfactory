import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from '../helpers/client.js';
import { buildEnv } from '../helpers/env.js';
import { writeWorld } from '../helpers/world.js';

// v12-tier1.sav: the HUB upgrades, Base Building and one more Tier 1 milestone done; Logistics and
// Part Assembly stand between it and phase 1.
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

describe('start tools', () => {
  it("give the unlock path to the next phase with each step's parts by name", async () => {
    const answer = await server.call('unlock_path', { save: tier1 });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as {
      steps: { step: string; parts: { item: string; needed: number; stillToMake: number; how: string }[] }[];
      blocked: string[];
    };
    expect(data.steps.map((s) => s.step)).toEqual(['Logistics', 'Part Assembly']);
    expect(data.blocked).toEqual([]);
    const plates = data.steps[0]?.parts.find((p) => p.item === 'Iron Plate');
    expect(plates).toMatchObject({ needed: 150, how: 'Iron Plate in a Constructor' });
    expect(answer.text).toContain('2 steps to phase 1: Logistics, Part Assembly.');
  });

  it('take a part at a rate as the target, and refuse an item the game lacks', async () => {
    const rotors = await server.call('unlock_path', {
      save: tier1,
      target: { item: 'Rotor', ratePerMin: 2 },
    });
    expect((rotors.data as { steps: { step: string }[] }).steps.map((s) => s.step)).toContain(
      'Part Assembly',
    );
    const missing = await server.call('unlock_path', {
      save: tier1,
      target: { item: 'Unobtainium', ratePerMin: 1 },
    });
    expect(missing.isError).toBe(true);
    expect(missing.text).toContain('"Unobtainium" is not an item in the game data.');
  });
});

describe('plan_next_step', () => {
  it('says there is nothing to build when the factory already makes what the next step costs', async () => {
    const answer = await server.call('plan_next_step', { save: tier1 });
    expect(answer.isError, answer.text).toBe(false);
    expect(answer.text).toContain('Next: Logistics.');
    expect((answer.data as { sites: unknown[] }).sites).toEqual([]);
  });

  it('plans a site with a layout id for build, in under 30 s', async () => {
    const started = Date.now();
    const answer = await server.call('plan_next_step', { save: tier1, minutes: 1, reach: 10000 });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as { layout: string; sites: { site: string; lines: { item: string }[] }[] };
    expect(data.layout).toMatch(/^layout-\d+$/);
    expect(data.sites.map((s) => [s.site, s.lines.map((l) => l.item)])).toEqual([
      ['iron ore site', ['Iron Plate']],
    ]);
    expect(Date.now() - started).toBeLessThan(30_000);
  });
});
