import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rateDifferences } from '../../../src/build/checks.js';
import { writeCopy } from '../../../src/build/copy.js';
import { layOutGoal, layOutLines, planProduction } from '../../../src/build/goal.js';
import { planPlacements, type RowRequest } from '../../../src/build/layout.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { parseSaveBytes, readSave } from '../../../src/save/parse.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav has not unlocked splitters and mergers, so these plans treat everything as
// unlocked. 30 iron plates a minute: 2 constructors at 75% (45 ingots) and 2 smelters at 75%
// (45 ore), within a Mk.1 belt's 60.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const location = { near: 'player', offset: { x: 60, y: 60 } };
let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sf-goal-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

function lineFor(ratePerMin: number, floor = true) {
  const plan = planProduction(sampleCatalog(), everything, { item: 'Iron Plate', ratePerMin });
  const line = layOutGoal(plan, sampleCatalog(), sampleWorld(), location, { floor, mark: 1 });
  const layout = planPlacements(
    { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
    line.placements,
    line.floor,
    { rows: line.rows, links: line.links },
  );
  return { plan, line, layout };
}

describe('a goal laid out as a line', () => {
  it('stands a row per stage west to east, each feeding the next, into a container, on one floor', () => {
    const { line, layout } = lineFor(30);
    expect(line.refusals).toEqual([]);
    expect(line.rows.map((r) => [r.ref, r.count, r.clockPercent, r.feeds])).toEqual([
      ['Iron Ingot line', 2, 75, undefined],
      ['Iron Plate line', 2, 75, ['Iron Ingot line 2 merger', undefined]],
    ]);
    expect(line.rawFeeds.map((f) => [f.row, f.splitter, f.item])).toEqual([
      ['Iron Ingot line', 'Iron Ingot line 1 splitter', 'Desc_OreIron_C'],
    ]);
    expect(layout.refusals).toEqual([]);
    expect(layout.floors).toHaveLength(1);
    expect(layout.counts.map((c) => [c.className, c.count])).toEqual(
      expect.arrayContaining([
        ['Build_SmelterMk1_C', 2],
        ['Build_ConstructorMk1_C', 2],
        ['Build_StorageContainerMk1_C', 1],
      ]),
    );
    const between = layout.belts.find(
      (b) => b.ref === 'belt Iron Ingot line 2 merger → Iron Plate line 1 splitter',
    );
    expect(between?.shape.points.length).toBe(6);
    const into = layout.belts.find((b) => b.ref === 'belt Iron Plate line 2 merger → output box');
    expect(into?.shape.straight).toBe(true);
  });

  it('refuses a line faster than its belts carry', () => {
    expect(lineFor(60).layout.refusals).toContain(
      'Iron Ingot line: its feed is 90 items a minute, more than a Conveyor Belt Mk.1 carries (60); use a faster belt or fewer machines.',
    );
  });

  it('gives each ingredient of a two-ingredient stage its own branch of rows, the second rising to the overhead feed', () => {
    const plan = planProduction(sampleCatalog(), everything, {
      item: 'Reinforced Iron Plate',
      ratePerMin: 5,
    });
    const line = layOutGoal(plan, sampleCatalog(), sampleWorld(), location, { floor: true, mark: 1 });
    expect(line.refusals).toEqual([]);
    const target = line.rows.at(-1);
    expect(target?.ref).toBe('Reinforced Iron Plate line');
    expect(target?.feeds?.map((f) => f?.replace(/ \d+ merger$/, ''))).toEqual([
      'Iron Plate line',
      'Screws line',
    ]);
    expect(new Set(line.rawFeeds.map((f) => f.item))).toEqual(new Set(['Desc_OreIron_C']));
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      line.placements,
      line.floor,
      { rows: line.rows, links: line.links },
    );
    expect(layout.refusals).toEqual([]);
    expect(layout.lifts).toHaveLength(1);
  });

  it('lays out smart plating, both of whose ingredients take two, with every belt straight or square, and builds it into a copy that makes what the plan says', () => {
    const plan = planProduction(sampleCatalog(), everything, { item: 'Smart Plating', ratePerMin: 1 });
    const line = layOutGoal(plan, sampleCatalog(), sampleWorld(), location, { floor: false, mark: 1 });
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      line.placements,
      line.floor,
      { rows: line.rows, links: line.links },
    );
    expect(layout.refusals).toEqual([]);
    expect(layout.lifts).toHaveLength(3);
    expect(layout.belts.filter((b) => !b.shape.straight && b.shape.points.length === 2)).toEqual([]);
    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer;
    const copy = writeCopy({
      baseBytes: bytes,
      folder,
      session: 'space elevator next day air',
      baseSaveName: 'base',
      baseSaveTime: new Date(0),
      saveNamesInFolder: [],
      apply: (save) => layout.apply(save),
    });
    expect(
      rateDifferences(
        parseSaveBytes('base', bytes.slice(0)),
        readSave(copy.path),
        layout,
        sampleCatalog(),
        undefined,
      ),
    ).toEqual({ produced: [], consumed: [] });
  });

  it('builds into a copy whose production beyond its base save matches the plan', () => {
    const { layout } = lineFor(30, false);
    expect(layout.refusals).toEqual([]);
    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer;
    writeFileSync(join(folder, 'base.sav'), new Uint8Array(bytes));
    const copy = writeCopy({
      baseBytes: bytes,
      folder,
      session: 'space elevator next day air',
      baseSaveName: 'base',
      baseSaveTime: new Date(0),
      saveNamesInFolder: [],
      apply: (save) => layout.apply(save),
    });
    const differences = rateDifferences(
      parseSaveBytes('base', bytes.slice(0)),
      readSave(copy.path),
      layout,
      sampleCatalog(),
      undefined,
    );
    expect(differences).toEqual({ produced: [], consumed: [] });
  });
});

describe('a large layout', () => {
  it('of 50 machines is planned in under 10 s and built, read back and checked in under a minute', () => {
    const rows: RowRequest[] = [0, 1, 2, 3, 4].map((i) => ({
      ref: `row ${String(i)}`,
      type: 'Smelter',
      count: 10,
      recipe: 'Iron Ingot',
      clockPercent: 10,
      at: { near: 'player', offset: { x: 100, y: 100 + i * 24 } },
    }));
    const started = Date.now();
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
      [],
      undefined,
      { rows },
    );
    const planned = Date.now() - started;
    expect(layout.refusals).toEqual([]);
    expect(layout.buildings.filter((b) => b.className === 'Build_SmelterMk1_C')).toHaveLength(50);
    expect(planned).toBeLessThan(10_000);

    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer;
    const building = Date.now();
    const copy = writeCopy({
      baseBytes: bytes,
      folder,
      session: 'space elevator next day air',
      baseSaveName: 'base',
      baseSaveTime: new Date(0),
      saveNamesInFolder: [],
      apply: (save) => layout.apply(save),
    });
    rateDifferences(
      parseSaveBytes('base', bytes.slice(0)),
      readSave(copy.path),
      layout,
      sampleCatalog(),
      undefined,
    );
    expect(Date.now() - building).toBeLessThan(60_000);
  });
});

describe('goal lines side by side', () => {
  it("stands parallel lines on one floor, each its share, none in another's way", () => {
    const unlockAll: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
    const share = planProduction(sampleCatalog(), unlockAll, { item: 'Desc_IronPlate_C', ratePerMin: 30 });
    const lines = layOutLines(
      share,
      sampleCatalog(),
      sampleWorld(),
      { near: 'player', offset: { x: 60, y: 60 } },
      {
        floor: true,
        mark: 1,
        lines: 2,
      },
    );
    expect(lines.refusals).toEqual([]);
    expect(new Set(lines.rows.map((r) => r.ref.slice(0, 'line 1: '.length)))).toEqual(
      new Set(['line 1: ', 'line 2: ']),
    );
    const layout = planPlacements(
      { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: unlockAll },
      lines.placements,
      lines.floor,
      { rows: lines.rows, links: lines.links },
    );
    expect(layout.refusals).toEqual([]);
    expect(lines.rawFeeds).toHaveLength(2);
  });
});
