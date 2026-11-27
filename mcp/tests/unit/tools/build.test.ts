import { copyFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readSave } from '../../../src/save/parse.js';
import { connect } from '../helpers/client.js';
import { buildEnv, fixturesDir } from '../helpers/env.js';
import { writeWorld } from '../helpers/world.js';

// v12-tier1.sav is "space elevator next day air_120826-225210" (build 502094, Tier 1). Its
// player holds 164 iron rods, 298 wire, 21 iron plates and 1 reinforced plate; a constructor
// costs 2 reinforced plates, a smelter 5 rods and 8 wire, a storage container 10 iron plates and
// 10 iron rods (the game data).
const tier1 = 'space elevator next day air_120826-225210';
const near = (x: number, y = 0): { near: string; offset: { x: number; y: number } } => ({
  near: 'player',
  offset: { x, y },
});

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

interface PlannedAnswer {
  layout: string;
  buildable: boolean;
  buildings: { ref: string; name: string; position: { x: number; y: number; z: number }; recipe?: string }[];
  shortfalls: { item: string; short: number }[];
  refusals: string[];
}

describe('build tools', () => {
  it('list the types the builder can place, marked unlocked or locked, with footprint and cost', async () => {
    const answer = await server.call('buildable_types', { save: tier1 });
    expect(answer.isError, answer.text).toBe(false);
    const types = (
      answer.data as {
        types: { className: string; unlocked: boolean; footprint: unknown; buildCost: unknown }[];
      }
    ).types;
    expect(types.find((t) => t.className === 'Build_SmelterMk1_C')).toEqual({
      className: 'Build_SmelterMk1_C',
      type: 'Smelter',
      unlocked: true,
      footprint: { width: 5, depth: 10, height: 8.5 },
      buildCost: [
        { item: 'Desc_IronRod_C', amount: 5 },
        { item: 'Desc_Wire_C', amount: 8 },
      ],
    });
    expect(types.find((t) => t.className === 'Build_AssemblerMk1_C')?.unlocked).toBe(false);
    expect(types.some((t) => t.className === 'Build_ConveyorBeltMk1_C')).toBe(false);
  });

  it('plan a layout with pictures, and refuse to build one the player cannot pay for', async () => {
    const planned = await server.call('plan_placements', {
      save: tier1,
      placements: [
        { type: 'Smelter', at: near(-20), recipe: 'Iron Ingot' },
        { type: 'Smelter', at: near(-26), recipe: 'Iron Ingot' },
        { type: 'Constructor', at: near(-34), recipe: 'Iron Plate' },
      ],
    });
    expect(planned.isError, planned.text).toBe(false);
    const data = planned.data as unknown as PlannedAnswer;
    expect(data.buildable).toBe(false);
    // Their slab takes more concrete than the player holds, too.
    expect(data.shortfalls).toEqual([
      expect.objectContaining({ item: 'Desc_IronPlateReinforced_C', short: 1 }),
      expect.objectContaining({ item: 'Desc_Cement_C' }),
    ]);
    expect(planned.text).toContain('cannot be built: short 1 Reinforced Iron Plate');

    const built = await server.call('build', { layout: data.layout });
    expect(built.isError).toBe(true);
    expect(built.text).toContain('short 1 Reinforced Iron Plate');
  });

  it('build a layout into a copy that the advisor then reads with the buildings, recipes and cost taken', async () => {
    const planned = await server.call('plan_placements', {
      save: tier1,
      placements: [
        { ref: 'west smelter', type: 'Smelter', at: near(-20), recipe: 'Iron Ingot' },
        { ref: 'east smelter', type: 'Smelter', at: near(-26), recipe: 'Iron Ingot', yaw: 180 },
      ],
    });
    const data = planned.data as unknown as PlannedAnswer;
    expect(data.buildable, planned.text).toBe(true);

    const built = await server.call('build', { layout: data.layout });
    expect(built.isError, built.text).toBe(false);
    expect(built.text).toContain(
      'Built "space elevator next day air AI 1" (space elevator next day air_ai_1.sav)',
    );
    expect(built.text).toContain(`on "${tier1}"`);
    const copy = built.data as { copy: { saveName: string }; objects: unknown[]; newerSave: unknown };
    expect(copy.objects).toHaveLength(2);
    expect(copy.newerSave).toBeNull();

    const smelters = await server.call('whats_built', { save: copy.copy.saveName, type: 'Smelter' });
    const found = (
      smelters.data as { buildings: { id: string; recipe?: string; position: { x: number } }[] }
    ).buildings.filter((b) => b.id.endsWith('Build_SmelterMk1_C_1') || b.id.endsWith('Build_SmelterMk1_C_2'));
    expect(found.map((b) => b.recipe)).toEqual(['Recipe_IngotIron_C', 'Recipe_IngotIron_C']);
    expect(found[0]?.position.x).toBeCloseTo((data.buildings[0]?.position.x ?? 0) * 100, 0);

    const before = await server.call('stock', { save: tier1, item: 'Iron Rod' });
    const after = await server.call('stock', { save: copy.copy.saveName, item: 'Iron Rod' });
    const rods = (answer: typeof before): number =>
      (answer.data as { stock: { inventory: number }[] }).stock[0]?.inventory ?? 0;
    expect(rods(after)).toBe(rods(before) - 10);
  });

  it('list a copy after the save it was built on', async () => {
    const answer = await server.call('list_saves', { session: 'space elevator next day air' });
    const names = (answer.data as { saves: { saveName: string }[] }).saves.map((s) => s.saveName);
    expect(names.indexOf(tier1)).toBeLessThan(names.indexOf('space elevator next day air AI 1'));
  });

  it('build a slab on the grid with a smelter standing flush on it', async () => {
    // One 8 m cell of 4 m foundation (5 concrete) with its top at 30 m, no walls; the player
    // holds 34 concrete.
    const planned = await server.call('plan_placements', {
      save: tier1,
      placements: [{ ref: 'on the slab', type: 'Smelter', at: { onFloor: 1, x: 4, y: 4 } }],
      floor: { corner: near(80, 80), size: { x: 1, y: 1 }, top: 30, walls: false },
    });
    const data = planned.data as unknown as PlannedAnswer & { floors: { level: number; top: number }[] };
    expect(data.buildable, planned.text).toBe(true);
    expect(data.floors).toEqual([{ level: 1, top: 30 }]);

    const built = await server.call('build', { layout: data.layout });
    expect(built.isError, built.text).toBe(false);
    const fileName = (built.data as { copy: { fileName: string } }).copy.fileName;
    const copy = readSave(join(env.saveDir, fileName));
    const original = readSave(join(env.saveDir, `${tier1}.sav`));
    const foundations = (save: typeof copy) =>
      save.lightweight.filter((l) => l.className === 'Build_Foundation_8x4_01_C');
    expect(foundations(copy)).toHaveLength(foundations(original).length + 1);
    const slab = foundations(copy).at(-1);
    const t = slab?.transform.translation ?? { x: 1, y: 1, z: 0 };
    expect([Math.abs(t.x % 800), Math.abs(t.y % 800)]).toEqual([0, 0]);
    expect(slab?.transform.translation.z).toBe(2800);
    const smelter = copy.objects.find((o) =>
      o.instanceName.endsWith(data.buildings[0]?.name ?? '?'),
    ) as unknown as {
      transform: { translation: { z: number } };
    };
    expect(Math.abs(smelter.transform.translation.z - 3000)).toBeLessThan(1);
  });

  it('build a powered smelter feeding a container by belt, whose production in the copy matches the plan', async () => {
    // The pole Build_PowerPoleMk1_C_2147376392 has a wire to spare, on a grid with a 30 MW burner.
    // The smelter's output is 2 m south of it, facing south; the container's input 4 m north of
    // the container, so with the container 11 m south a 5 m belt runs straight between them, and
    // their clearance boxes (3 m past the output, 1.5 m past the input) just clear.
    const pole = 'Build_PowerPoleMk1_C_2147376392';
    const planned = await server.call('plan_placements', {
      save: tier1,
      placements: [
        {
          ref: 'smelter',
          type: 'Smelter',
          at: { near: pole, offset: { x: 15, y: 15 } },
          recipe: 'Iron Ingot',
        },
        { ref: 'box', type: 'Storage Container', at: { near: pole, offset: { x: 15, y: 26 } } },
      ],
      links: [{ from: 'smelter', to: 'box' }],
      power: { from: pole },
    });
    const data = planned.data as unknown as PlannedAnswer & {
      belts: { length: number; straight: boolean }[];
      poles: number;
      wires: number;
      power: { suppliedMW: number; addedMW: number; shortMW: number };
    };
    expect(data.buildable, planned.text).toBe(true);
    expect(data.belts).toEqual([expect.objectContaining({ length: 5, straight: true })]);
    expect([data.poles, data.wires]).toEqual([1, 2]);
    expect(data.power).toMatchObject({ suppliedMW: 30, addedMW: 4, shortMW: 0 });

    const built = await server.call('build', { layout: data.layout });
    expect(built.isError, built.text).toBe(false);
    const result = built.data as { copy: { saveName: string }; checks: { rates: unknown } };
    expect(result.checks.rates).toBe('match the plan');

    const ingots = async (save: string): Promise<number> => {
      const answer = await server.call('production_rates', { save, item: 'Iron Ingot' });
      return (answer.data as { rates: { producedPerMin: number }[] }).rates[0]?.producedPerMin ?? 0;
    };
    expect((await ingots(result.copy.saveName)) - (await ingots(tier1))).toBeCloseTo(30, 6);
  });

  it('work out a goal with the production math, and lay it out where splitters are unlocked', async () => {
    const answer = await server.call('plan_goal', {
      save: tier1,
      item: 'Iron Plate',
      ratePerMin: 30,
      location: near(60, 60),
    });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as {
      math: {
        stages: { item: string; machines: number; clockPercent: number }[];
        raw: { item: string; perMinute: number }[];
      };
      buildable: boolean;
      refusals: string[];
    };
    expect(data.math.stages.map((s) => [s.item, s.machines, s.clockPercent])).toEqual([
      ['Iron Plate', 2, 75],
      ['Iron Ingot', 2, 75],
    ]);
    expect(data.math.raw).toEqual([{ item: 'Iron Ore', perMinute: 45 }]);
    // This save has not unlocked splitters, so the line is laid out but refused.
    expect(data.buildable).toBe(false);
    expect(data.refusals).toContain(
      'Iron Ingot line 1 splitter: Conveyor Splitter is not unlocked in this save.',
    );
  });

  it('lay a goal out as parallel lines when one belt cannot carry its busiest flow', async () => {
    // 60 plates a minute takes 90 ingots a minute; this save has only Mk.1 belts (60 a minute).
    const answer = await server.call('plan_goal', {
      save: tier1,
      item: 'Iron Plate',
      ratePerMin: 60,
      location: near(60, 60),
    });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as { beltMark: number; lines: number; linesNote: string; refusals: string[] };
    expect([data.beltMark, data.lines]).toEqual([1, 2]);
    expect(data.linesNote).toContain('2 lines side by side, each making 30 a minute');
    expect(data.refusals.some((r) => r.startsWith('line 2: '))).toBe(true);
  });

  it('size a power plant of the best burner the save can feed by belt, with what it burns', async () => {
    const answer = await server.call('plan_power_plant', {
      save: tier1,
      loadMW: 75,
      location: near(60, 120),
    });
    expect(answer.isError, answer.text).toBe(false);
    const plant = (
      answer.data as {
        plant: {
          type: string;
          count: number;
          MW: number;
          fuelPerMinute: { item: string; perMinute: number }[];
        };
      }
    ).plant;
    expect([plant.type, plant.count, plant.MW]).toEqual(['Biomass Burner', 3, 90]);
    expect(plant.fuelPerMinute).toContainEqual(
      expect.objectContaining({ item: 'Solid Biofuel', perMinute: 12 }),
    );
  });

  it("list the user's blueprints by place and name", async () => {
    const answer = await server.call('list_blueprints', { match: 'iron' });
    expect(answer.isError, answer.text).toBe(false);
    expect(answer.data).toMatchObject({
      count: 2,
      blueprints: ['grass_1.1/120 Iron Rod-Plate', 'grass_1.11/120 Iron Rod-Plate'],
    });
  });

  it('stamp a blueprint near the player, leaving out what the builder cannot make', async () => {
    const refused = await server.call('plan_stamp', { save: tier1, blueprint: 'Bus 1', at: near(40) });
    expect((refused.data as unknown as PlannedAnswer).refusals[0]).toMatch(
      /^the blueprint holds 6 Stackable Conveyor Pole \(Build_ConveyorPoleStackable_C\)/,
    );
    expect((refused.data as unknown as PlannedAnswer).buildable).toBe(false);
    const answer = await server.call('plan_stamp', {
      save: tier1,
      blueprint: 'Bus 1',
      at: near(0, 80),
      yaw: 90,
      leaveOut: ['Stackable Conveyor Pole'],
    });
    expect(answer.isError, answer.text).toBe(false);
    const data = answer.data as unknown as PlannedAnswer & {
      blueprint: string;
      leftOut: { type: string; count: number }[];
      counts: { className: string; count: number }[];
    };
    expect([data.blueprint, data.leftOut, data.refusals]).toEqual([
      'grass_1.11/Bus 1',
      [{ type: 'Stackable Conveyor Pole', count: 6 }],
      [],
    ]);
    expect(data.counts.map((c) => [c.className, c.count])).toEqual(
      expect.arrayContaining([
        ['Build_Foundation_8x1_01_C', 16],
        ['Build_ConveyorBeltMk1_C', 3],
      ]),
    );
  });

  it('take a name found in several places with the same contents as one blueprint, and ask which when they differ', async () => {
    const same = await server.call('plan_stamp', {
      save: tier1,
      blueprint: '120 Iron Rod-Plate',
      at: near(0, 80),
    });
    expect(same.isError, same.text).toBe(false);
    expect((same.data as { blueprint: string }).blueprint).toBe('grass_1.1/120 Iron Rod-Plate');
    const library = join(env.env.SATISFACTORY_REPO_BLUEPRINTS ?? '', 'library');
    mkdirSync(library);
    for (const ext of ['sbp', 'sbpcfg'])
      copyFileSync(
        join(fixturesDir, 'blueprints', 'grass_1.11', `4x4 Rotor 5pm.${ext}`),
        join(library, `Assembler LTR mk3.${ext}`),
      );
    const differ = await server.call('plan_stamp', {
      save: tier1,
      blueprint: 'Assembler LTR mk3',
      at: near(0, 80),
    });
    expect(differ.isError).toBe(true);
    expect(differ.text).toContain(
      '"Assembler LTR mk3" is in several places with different contents: grass_1.11/Assembler LTR mk3, library/Assembler LTR mk3. Name one as place/name.',
    );
  });

  it('name an unknown layout', async () => {
    const answer = await server.call('build', { layout: 'layout-99' });
    expect(answer.isError).toBe(true);
    expect(answer.text).toBe('No layout "layout-99" in this session; plan it again.');
  });
});
