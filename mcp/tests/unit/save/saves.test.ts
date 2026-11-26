import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  utimesSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { readSave, type RawSave } from '../../../src/save/parse.js';
import { SaveBeingWrittenError, SaveStore, UnreadableSaveError } from '../../../src/save/saves.js';

const fixtures = join(import.meta.dirname, '..', '..', 'fixtures');
let root: string;
let dirA: string;
let dirB: string;

// Save times from the fixtures' headers: early 2026-03-11, early-later 2026-03-13,
// mid 2026-03-16 (all session grass_1.11), v12-start 2026-08-20 (another session).
function place(fixture: string, dir: string, as = fixture, ageSeconds = 3600): string {
  const target = join(dir, as);
  copyFileSync(join(fixtures, fixture), target);
  const when = new Date(Date.now() - ageSeconds * 1000);
  utimesSync(target, when, when);
  return target;
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'sf-saves-'));
  dirA = join(root, 'a');
  dirB = join(root, 'b');
  mkdirSync(dirA);
  mkdirSync(dirB);
  place('early.sav', dirA);
  place('early-later.sav', dirA);
  place('v12-start.sav', dirB);
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('listing', () => {
  it('lists saves across folders, newest first, with header details', () => {
    const { saves, unreadable } = new SaveStore([dirA, dirB]).list();
    expect(saves.map((s) => s.saveName)).toEqual([
      'space elevator next day air 1.2_autosave_0',
      'grass_1.11_120326-224904',
      'grass_1.11_100326-212854',
    ]);
    expect(saves[1]).toMatchObject({ session: 'grass_1.11', saveVersion: 52 });
    expect(unreadable).toEqual([]);
  });

  it('lists a builder copy after the save it was built on, which has the same save time', () => {
    // new-run.sav is session bot_test; a copy keeps its base's save time.
    place('new-run.sav', dirA, 'bot_test_ai_1.sav');
    place('new-run.sav', dirB, 'bot_test_251126-210940.sav');
    const store = new SaveStore([dirA, dirB]);
    expect(store.list('bot_test').saves.map((s) => s.fileName)).toEqual([
      'bot_test_251126-210940.sav',
      'bot_test_ai_1.sav',
    ]);
    expect(store.choose('bot_test').path).toBe(join(dirB, 'bot_test_251126-210940.sav'));
  });

  it('reports an unreadable file with a reason and still lists the rest', () => {
    writeFileSync(join(dirA, 'broken.sav'), 'not a save');
    const { saves, unreadable } = new SaveStore([dirA, dirB]).list();
    expect(saves).toHaveLength(3);
    expect(unreadable).toHaveLength(1);
    expect(unreadable[0]?.fileName).toBe('broken.sav');
    expect(unreadable[0]?.reason).not.toBe('');
  });

  it('filters by session', () => {
    const { saves } = new SaveStore([dirA, dirB]).list('grass_1.11');
    expect(saves.map((s) => s.session)).toEqual(['grass_1.11', 'grass_1.11']);
  });
});

describe('choosing and following', () => {
  it('follows the newest save of a session when a session is chosen', () => {
    const store = new SaveStore([dirA, dirB]);
    expect(store.choose('grass_1.11')).toMatchObject({
      followMode: 'session',
      saveName: 'grass_1.11_120326-224904',
    });
    place('mid.sav', dirA);
    expect(store.current()).toMatchObject({ followMode: 'session', saveName: 'grass_1.11_150326-232600' });
  });

  it('stays on a save chosen by name', () => {
    const store = new SaveStore([dirA, dirB]);
    expect(store.choose('grass_1.11_100326-212854')).toMatchObject({ followMode: 'pinned' });
    place('mid.sav', dirA);
    expect(store.current().saveName).toBe('grass_1.11_100326-212854');
  });

  it('accepts a file name for a save', () => {
    const store = new SaveStore([dirA, dirB]);
    expect(store.choose('early.sav').saveName).toBe('grass_1.11_100326-212854');
  });

  it('follows the session of the newest save overall for "latest"', () => {
    const store = new SaveStore([dirA, dirB]);
    expect(store.choose('latest')).toMatchObject({
      followMode: 'session',
      session: 'space elevator next day air 1.2',
    });
  });

  it('rejects a name that is neither a save nor a session', () => {
    expect(() => new SaveStore([dirA, dirB]).choose('nonexistent')).toThrow(/nonexistent/);
  });

  it('asks for a choice when none has been made', () => {
    expect(() => new SaveStore([dirA, dirB]).current()).toThrow(/choose/i);
  });
});

describe('loading', () => {
  it('caches a parsed save by path and modification time', async () => {
    const read = vi.fn(readSave);
    const store = new SaveStore([dirA, dirB], { read });
    const ref = store.choose('early.sav');
    await store.load(ref);
    await store.load(ref);
    expect(read).toHaveBeenCalledTimes(1);
    const later = new Date();
    utimesSync(ref.path, later, later);
    await store.load(store.current());
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('retries once when a recently written save fails to parse', async () => {
    const path = place('early.sav', dirA, 'fresh.sav', 0);
    let calls = 0;
    const read = vi.fn((p: string): RawSave => {
      calls++;
      if (calls === 1) throw new Error('truncated');
      return readSave(p);
    });
    const store = new SaveStore([dirA], { read, retryDelayMs: 1 });
    const { save } = await store.load(store.choose('fresh.sav'));
    expect(save.header.session).toBe('grass_1.11');
    expect(read).toHaveBeenCalledTimes(2);
    expect(path).toContain('fresh.sav');
  });

  it('reports a save as being written when it fails twice right after being modified', async () => {
    place('early.sav', dirA, 'fresh.sav', 0);
    const read = vi.fn((): RawSave => {
      throw new Error('truncated');
    });
    const store = new SaveStore([dirA], { read, retryDelayMs: 1 });
    await expect(store.load(store.choose('fresh.sav'))).rejects.toThrow(SaveBeingWrittenError);
    expect(read).toHaveBeenCalledTimes(2);
  });

  it('reports an older save that fails to parse as unreadable, with the reason, without retrying', async () => {
    const read = vi.fn((): RawSave => {
      throw new Error('bad property');
    });
    const store = new SaveStore([dirA], { read, retryDelayMs: 1 });
    await expect(store.load(store.choose('early.sav'))).rejects.toThrow(UnreadableSaveError);
    await expect(store.load(store.choose('early.sav'))).rejects.toThrow(/bad property/);
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe('snapshot', () => {
  it("gives the save's bytes and their parse from one read", async () => {
    const store = new SaveStore([dirA, dirB]);
    const ref = store.find('grass_1.11_120326-224904');
    const { bytes, save } = await store.snapshot(ref);
    expect(Buffer.from(bytes)).toEqual(readFileSync(ref.path));
    expect(save.header.saveName).toBe('grass_1.11_120326-224904');
  });

  it('names a save that will not parse', async () => {
    const path = join(dirA, 'broken.sav');
    writeFileSync(path, 'not a save');
    const old = new Date(Date.now() - 3_600_000);
    utimesSync(path, old, old);
    const ref = { ...new SaveStore([dirA]).find('grass_1.11_120326-224904'), path, saveName: 'broken' };
    await expect(new SaveStore([dirA]).snapshot(ref)).rejects.toThrow(/Cannot read save broken/);
  });
});
