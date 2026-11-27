import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { listBlueprints, readBlueprint } from '../../../src/build/blueprints.js';
import { blueprintCopies, canBuild } from '../../../src/blueprints/copies.js';
import { indexBlueprints, searchBlueprints } from '../../../src/blueprints/index.js';
import { blueprintDetails, rankBlueprints } from '../../../src/blueprints/scores.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';

// The fixture blueprints: five in session grass_1.11, and "120 Iron Rod-Plate" again, identical,
// in grass_1.1. "120 Iron Rod-Plate": 10 smelters and 14 constructors, 300 iron ore in, 120 rods
// and 120 plates out, on a 4 by 4 designer.
const game = join(fixturesDir, 'blueprints');
let repo: string;

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'sf-repo-'));
});

afterEach(() => {
  rmSync(repo, { recursive: true, force: true });
});

function place(from: string, to: string, files = ['sbp', 'sbpcfg']): void {
  const library = join(repo, 'library');
  mkdirSync(library, { recursive: true });
  for (const ext of files)
    copyFileSync(join(game, 'grass_1.11', `${from}.${ext}`), join(library, `${to}.${ext}`));
}

describe('the blueprint library', () => {
  it('indexes every blueprint by name with every place it is, its description and what it makes', () => {
    const index = indexBlueprints(game, repo, sampleCatalog());
    expect(index.map((e) => e.key)).toEqual([
      '120 Iron Rod-Plate',
      '4x4 Reinforced Plates 5pm',
      '4x4 Rotor 5pm',
      'Assembler LTR mk3',
      'Bus 1',
    ]);
    const rodPlate = index[0];
    expect(rodPlate).toMatchObject({
      locations: ['grass_1.1/120 Iron Rod-Plate', 'grass_1.11/120 Iron Rod-Plate'],
      identical: true,
      complete: true,
    });
    expect(rodPlate?.description).toMatch(/^Input requires 300 Iron Ore per minute/);
    expect(rodPlate?.produces).toEqual(expect.arrayContaining(['Desc_IronRod_C', 'Desc_IronPlate_C']));
  });

  it('finds blueprints by a word in the name or description, or by an item they make', () => {
    const index = indexBlueprints(game, repo, sampleCatalog());
    expect(searchBlueprints(index, { text: 'ROTOR' }).map((e) => e.key)).toEqual(['4x4 Rotor 5pm']);
    expect(searchBlueprints(index, { text: 'iron ore per minute' }).map((e) => e.key)).toEqual([
      '120 Iron Rod-Plate',
    ]);
    expect(searchBlueprints(index, { produces: 'Desc_IronPlateReinforced_C' }).map((e) => e.key)).toContain(
      '4x4 Reinforced Plates 5pm',
    );
  });

  it('marks a blueprint missing its description file incomplete, and copies that differ', () => {
    place('Bus 1', 'Lonely', ['sbp']);
    place('4x4 Rotor 5pm', 'Bus 1');
    const index = indexBlueprints(game, repo, sampleCatalog());
    expect(index.find((e) => e.key === 'Lonely')).toMatchObject({
      complete: false,
      locations: ['library/Lonely'],
      incomplete: ['library/Lonely'],
    });
    expect(index.find((e) => e.key === 'Bus 1')).toMatchObject({
      identical: false,
      locations: ['grass_1.11/Bus 1', 'library/Bus 1'],
    });
    const copies = blueprintCopies(
      listBlueprints(game, repo).filter((b) => b.name === 'Bus 1'),
      sampleCatalog(),
    );
    expect(copies.identical).toBe(false);
    expect(copies.differences).toContain(
      `buildings ${sampleCatalog().displayName('Build_ConstructorMk1_C')}: grass_1.11/Bus 1 0, library/Bus 1 6`,
    );
  });

  it('reads what a blueprint holds, makes and takes a minute, its cost and its scores', () => {
    const file = listBlueprints(game, repo).find((b) => b.key === 'grass_1.11/120 Iron Rod-Plate');
    if (file === undefined) throw new Error('no blueprint');
    const d = blueprintDetails(readBlueprint(file), sampleCatalog());
    const count = (c: string) => d.buildings.find((b) => b.className === c)?.count;
    expect([count('Build_SmelterMk1_C'), count('Build_ConstructorMk1_C')]).toEqual([10, 14]);
    expect(d.designerSize).toEqual({ x: 4, y: 4, z: 4 });
    const amount = (list: { item: string; amount: number }[], item: string) =>
      list.find((i) => i.item === item)?.amount;
    expect([
      amount(d.outputsPerMin, 'Desc_IronRod_C'),
      amount(d.outputsPerMin, 'Desc_IronPlate_C'),
      amount(d.inputsPerMin, 'Desc_OreIron_C'),
    ]).toEqual([120, 120, 300]);
    expect(d.buildCost.length).toBeGreaterThan(0);
    expect(amount(d.scores.outputPerFoundation, 'Desc_IronRod_C')).toBe(7.5);
    const cost = d.buildCost.reduce((s, c) => s + c.amount, 0);
    expect(d.scores.buildCostPerOutput).toBeCloseTo(cost / 240, 6);
    expect(d.scores.unusedCapacityShare).toBeGreaterThanOrEqual(0);
  });

  it('ranks blueprints by any of the three scores', () => {
    const details = listBlueprints(game, repo)
      .filter((b) => b.key.startsWith('grass_1.11/4x4'))
      .map((b) => blueprintDetails(readBlueprint(b), sampleCatalog()));
    for (const by of ['outputPerFoundation', 'unusedCapacity', 'costPerOutput'] as const) {
      const ranked = rankBlueprints(details, by);
      expect(ranked).toHaveLength(2);
      expect(new Set(ranked.map((d) => d.key)).size).toBe(2);
    }
    const cheap = rankBlueprints(details, 'costPerOutput');
    expect((cheap[0]?.scores.buildCostPerOutput ?? 0) <= (cheap[1]?.scores.buildCostPerOutput ?? 0)).toBe(
      true,
    );
  });

  it("checks a blueprint's cost against the player's inventory and depot", () => {
    const file = listBlueprints(game, repo).find((b) => b.key === 'grass_1.11/Bus 1');
    if (file === undefined) throw new Error('no blueprint');
    const cost = blueprintDetails(readBlueprint(file), sampleCatalog()).buildCost;
    const checks = canBuild(cost, fixtureSave('v12-tier1'), sampleCatalog());
    expect(checks.map((c) => c.item)).toEqual(cost.map((c) => c.item));
    expect(checks.every((c) => c.short === Math.max(0, c.needed - c.have))).toBe(true);
  });
});
