import { statSync } from 'node:fs';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readSave } from '../../src/save/parse.js';
import { SaveStore, type SaveInfo } from '../../src/save/saves.js';
import { connect } from '../unit/helpers/client.js';
import { realConfig, realEnv } from './env.js';

// Every save is parsed when SATISFACTORY_REAL_ALL=1 (slow: several minutes); otherwise the
// newest save of each session and the largest save.
const parseAll = process.env.SATISFACTORY_REAL_ALL === '1';

let store: SaveStore;
let saves: SaveInfo[];

beforeAll(() => {
  store = new SaveStore(realConfig().saveDirs);
  saves = store.list().saves;
});

describe('real saves', () => {
  it('every save file has a readable header or is reported with a reason', () => {
    const { unreadable } = store.list();
    for (const u of unreadable) expect(u.reason).not.toBe('');
    expect(saves.length).toBeGreaterThan(0);
  });

  it('lists saves newest first', () => {
    const times = saves.map((s) => s.saveTime.getTime());
    expect(times).toEqual([...times].sort((x, y) => y - x));
  });

  it(
    `${parseAll ? 'every save' : 'the newest save of each session and the largest save'} parses`,
    { timeout: parseAll ? 3_600_000 : 300_000 },
    () => {
      const chosen = parseAll
        ? saves
        : [
            ...new Map(saves.map((s) => [s.session, s] as const)).values(),
            saves.reduce((a, b) => (statSync(a.path).size >= statSync(b.path).size ? a : b)),
          ];
      const failures: string[] = [];
      for (const info of chosen) {
        try {
          readSave(info.path);
        } catch (error) {
          failures.push(`${info.saveName}: ${error instanceof Error ? error.message : String(error)}`);
        }
      }
      expect(failures).toEqual([]);
    },
  );
});

describe('answer times on the largest real save', () => {
  let server: Awaited<ReturnType<typeof connect>>;
  let largest: SaveInfo;

  beforeAll(async () => {
    server = await connect(realEnv());
    largest = saves.reduce((a, b) => (statSync(a.path).size >= statSync(b.path).size ? a : b));
  });

  afterAll(async () => {
    await server.close();
  });

  it('answers what is built in under 20 seconds, and a follow-up in under 2', async () => {
    let start = Date.now();
    const first = await server.call('whats_built', { save: largest.fileName });
    const firstMs = Date.now() - start;
    expect(first.isError, first.text).toBe(false);
    expect(firstMs).toBeLessThan(20_000);

    start = Date.now();
    const followUp = await server.call('production_rates', {});
    const followUpMs = Date.now() - start;
    expect(followUp.isError, followUp.text).toBe(false);
    expect(followUpMs).toBeLessThan(2_000);
    console.log(`largest save ${largest.saveName}: first answer ${firstMs} ms, follow-up ${followUpMs} ms`);
  });
});
