import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from './helpers/client.js';
import { buildEnv, fixtureEnv, fixturesDir } from './helpers/env.js';
import { writeWorld } from './helpers/world.js';

const srcDir = join(import.meta.dirname, '..', '..', 'src');

function filesUnder(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filesUnder(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function snapshot(dir: string): string[] {
  return filesUnder(dir)
    .map((f) => {
      const s = statSync(f);
      return `${relative(dir, f)}|${s.size}|${s.mtimeMs}`;
    })
    .sort();
}

// v12-tier1.sav is the save "space elevator next day air_120826-225210", game build 502094.
const tier1 = 'space elevator next day air_120826-225210';
const smelterNearPlayer = {
  type: 'Smelter',
  at: { near: 'player', offset: { x: -20, y: 0 } },
  recipe: 'Iron Ingot',
};

/**
 * One call per tool that only reads, exercising it over the fixtures; with `build`, every tool
 * the server offers.
 */
const calls: [string, Record<string, unknown>][] = [
  ['list_saves', {}],
  ['choose_save', { save: 'grass_1.11' }],
  ['whats_built', {}],
  ['whats_built', { type: 'Smelter' }],
  ['production_rates', {}],
  ['stock', { save: 'early-later' }],
  ['compare_saves', { from: 'early', to: 'early-later' }],
  ['progression', { save: tier1 }],
  ['what_to_unlock', { save: tier1 }],
  ['game_info', { name: 'Iron Plate' }],
  ['unlock_path', { save: tier1 }],
  ['plan_next_step', { save: tier1, minutes: 1, reach: 10000 }],
  ['buildable_types', { save: tier1 }],
  ['plan_placements', { save: tier1, placements: [smelterNearPlayer] }],
  ['plan_power_plant', { save: tier1, loadMW: 90, location: { near: 'player', offset: { x: 60, y: 60 } } }],
  [
    'plan_goal',
    {
      save: tier1,
      item: 'Iron Plate',
      ratePerMin: 30,
      location: { near: 'player', offset: { x: 60, y: 60 } },
    },
  ],
  ['list_blueprints', {}],
  ['crash_sites', { save: tier1 }],
  ['sink_advice', { save: tier1 }],
  ['coupon_shop', { save: 'mid' }],
  ['nearest_nodes', { save: tier1, resource: 'Iron Ore' }],
  ['nearest_collectibles', { save: tier1 }],
  ['power_grids', { save: 'mid' }],
  ['bottlenecks', { save: 'mid' }],
  ['search_blueprints', { text: 'rotor', sortBy: 'costPerOutput' }],
  ['blueprint_details', { blueprint: '120 Iron Rod-Plate' }],
  ['can_build_blueprint', { save: tier1, blueprint: 'Bus 1' }],
  ['plan_production', { targets: [{ item: 'Iron Plate', ratePerMin: 10 }], unlockedIn: tier1 }],
  ['map_image', { save: tier1, highlight: { type: 'Smelter' }, view: 'side-east' }],
  ['map_data', { save: 'mid', floor: 1 }],
  ['transport_routes', { save: 'mid' }],
  [
    'plan_stamp',
    {
      save: tier1,
      blueprint: 'Bus 1',
      at: { near: 'player', offset: { x: 0, y: 80 } },
      leaveOut: ['Stackable Conveyor Pole'],
    },
  ],
];

describe('the server changes game data only by writing a builder copy', () => {
  let fixture: ReturnType<typeof fixtureEnv>;
  beforeAll(() => {
    fixture = fixtureEnv();
    writeWorld(fixture.env.SATISFACTORY_WORLD_DATA ?? '', 502094);
  });
  afterAll(() => {
    fixture.cleanup();
  });

  it('only the copy writer uses file-writing calls', () => {
    const writing =
      /\b(writeFile|appendFile|rm|unlink|rename|link|symlink|mkdir|copyFile|createWriteStream|truncate|utimes)(Sync)?\(/;
    const writers = filesUnder(srcDir).filter((f) => writing.test(readFileSync(f, 'utf8')));
    expect(writers.map((f) => relative(srcDir, f).replaceAll('\\', '/'))).toEqual(['build/copy.ts']);
  });

  it('a pass over every tool but build leaves the save and blueprint folders unchanged', async () => {
    const before = snapshot(fixturesDir);
    const server = await connect(fixture.env);
    try {
      const offered = await server.listTools();
      expect(offered.sort()).toEqual([...new Set([...calls.map(([name]) => name), 'build'])].sort());
      for (const [name, args] of calls) {
        const answer = await server.call(name, args);
        expect(answer.isError, `${name}: ${answer.text}`).toBe(false);
      }
    } finally {
      await server.close();
    }
    expect(snapshot(fixturesDir)).toEqual(before);
  });

  it('build adds exactly one file, its copy, and changes nothing else', async () => {
    const env = buildEnv({ 'v12-tier1.sav': `${tier1}.sav` });
    writeWorld(env.worldDir, 502094);
    const server = await connect(env.env);
    try {
      const before = snapshot(env.saveDir);
      const planned = await server.call('plan_placements', { save: tier1, placements: [smelterNearPlayer] });
      expect(planned.isError, planned.text).toBe(false);
      const built = await server.call('build', { layout: (planned.data as { layout: string }).layout });
      expect(built.isError, built.text).toBe(false);
      const after = snapshot(env.saveDir);
      const copy = 'space elevator next day air_ai_1.sav|';
      expect(after).toHaveLength(before.length + 1);
      expect(after.filter((f) => !f.startsWith(copy))).toEqual(before);
    } finally {
      await server.close();
      env.cleanup();
    }
  });
});
