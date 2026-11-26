import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { writeCopy } from '../../src/build/copy.js';
import { readSave } from '../../src/save/parse.js';
import { SaveStore, type SaveInfo } from '../../src/save/saves.js';
import { WorldStore } from '../../src/world/world.js';
import { connect } from '../unit/helpers/client.js';
import { realConfig, realEnv } from './env.js';

// The builder against this machine's own saves. Copies are written into a temporary folder that
// holds a copy of the real save; the real save folders are only read, and are compared before
// and after.

function folderState(dirs: string[]): string[] {
  return dirs
    .flatMap((dir) =>
      readdirSync(dir).map((f) => {
        const s = statSync(join(dir, f));
        return `${join(dir, f)}|${String(s.size)}|${String(s.mtimeMs)}`;
      }),
    )
    .sort();
}

let saveDirs: string[];
let before: string[];
let base: SaveInfo;
let temp: string;

beforeAll(() => {
  const config = realConfig();
  saveDirs = config.saveDirs;
  before = folderState(saveDirs);
  const world = new WorldStore(config.worldData);
  const withWorld = new SaveStore(saveDirs).list().saves.filter((s) => world.has(s.buildVersion));
  const newest = withWorld[0];
  if (newest === undefined)
    throw new Error('No real save is on a game build that has world data; extract it first.');
  base = newest;
  temp = mkdtempSync(join(tmpdir(), 'sf-real-build-'));
  copyFileSync(base.path, join(temp, base.fileName));
});

afterAll(() => {
  rmSync(temp, { recursive: true, force: true });
  expect(folderState(saveDirs)).toEqual(before);
});

describe('building on the real newest save', () => {
  it('writes a copy that reads back whole beside a copy of the save', () => {
    const baseBytes = new Uint8Array(readFileSync(join(temp, base.fileName))).buffer;
    const copy = writeCopy({
      baseBytes,
      folder: temp,
      session: base.session,
      baseSaveName: base.saveName,
      baseSaveTime: base.saveTime,
      saveNamesInFolder: [base.saveName],
      apply: () => ({ objects: [], lightweight: [] }),
    });
    const original = readSave(join(temp, base.fileName));
    const written = readSave(copy.path);
    expect(written.header.saveName).toBe(copy.saveName);
    expect(written.header.session).toBe(base.session);
    expect(written.objects.length).toBe(original.objects.length);
    expect(written.lightweight.length).toBe(original.lightweight.length);
  });

  it('plans two smelters, building them when the save has smelters unlocked and naming the lock when not', async () => {
    const server = await connect({ ...realEnv(), SATISFACTORY_SAVE_DIRS: temp });
    try {
      const types = await server.call('buildable_types', { save: base.saveName });
      expect(types.isError, types.text).toBe(false);
      const smelter = (types.data as { types: { className: string; unlocked: boolean }[] }).types.find(
        (t) => t.className === 'Build_SmelterMk1_C',
      );
      // Search a few spots west of the player for one clear of what is built.
      let planned: Awaited<ReturnType<typeof server.call>> | undefined;
      for (const x of [-20, -40, -60, 20, 40, 60]) {
        planned = await server.call('plan_placements', {
          save: base.saveName,
          placements: [
            { type: 'Smelter', at: { near: 'player', offset: { x, y: 0 } } },
            { type: 'Smelter', at: { near: 'player', offset: { x: x - 6, y: 0 } } },
          ],
        });
        const refusals = (planned.data as { refusals: string[] }).refusals;
        if (!refusals.some((r) => r.includes('overlaps'))) break;
      }
      if (planned === undefined) throw new Error('nothing planned');
      expect(planned.isError, planned.text).toBe(false);
      const data = planned.data as { layout: string; buildable: boolean; refusals: string[] };
      if (smelter?.unlocked !== true) {
        console.log(`${base.saveName} has no smelter unlocked; checked the refusal instead of a build.`);
        expect(data.refusals).toEqual([
          'Smelter 1: Smelter is not unlocked in this save.',
          'Smelter 2: Smelter is not unlocked in this save.',
        ]);
        expect(readdirSync(temp)).toHaveLength(2);
        return;
      }
      expect(data.buildable, planned.text).toBe(true);
      const built = await server.call('build', { layout: data.layout });
      expect(built.isError, built.text).toBe(false);
      const copy = (built.data as { copy: { saveName: string } }).copy;
      const smelters = await server.call('whats_built', { save: copy.saveName, type: 'Smelter' });
      expect((smelters.data as { buildings: unknown[] }).buildings.length).toBeGreaterThanOrEqual(2);
    } finally {
      await server.close();
    }
  });
});
