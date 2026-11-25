import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { connect } from './helpers/client.js';
import { fixtureEnv, fixturesDir } from './helpers/env.js';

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

/** One call per tool, exercising it over the fixtures. Every tool the server offers is listed here. */
const calls: [string, Record<string, unknown>][] = [
  ['list_saves', {}],
  ['choose_save', { save: 'grass_1.11' }],
  ['whats_built', {}],
  ['whats_built', { type: 'Smelter' }],
  ['production_rates', {}],
  ['stock', { save: 'early-later' }],
  ['compare_saves', { from: 'early', to: 'early-later' }],
];

describe('the server never changes game data', () => {
  let fixture: ReturnType<typeof fixtureEnv>;
  beforeAll(() => {
    fixture = fixtureEnv();
  });
  afterAll(() => {
    fixture.cleanup();
  });

  it('source files use no file-writing calls', () => {
    const writing =
      /\b(writeFile|appendFile|rmSync|rm\(|unlink|rename|mkdir|copyFile|createWriteStream|truncate|utimes)\w*\(/;
    const offenders = filesUnder(srcDir).filter((f) => writing.test(readFileSync(f, 'utf8')));
    expect(offenders.map((f) => relative(srcDir, f))).toEqual([]);
  });

  it('a pass over every tool leaves the save and blueprint folders unchanged', async () => {
    const before = snapshot(fixturesDir);
    const server = await connect(fixture.env);
    try {
      const offered = await server.listTools();
      expect(offered.sort()).toEqual([...new Set(calls.map(([name]) => name))].sort());
      for (const [name, args] of calls) {
        const answer = await server.call(name, args);
        expect(answer.isError, `${name}: ${answer.text}`).toBe(false);
      }
    } finally {
      await server.close();
    }
    expect(snapshot(fixturesDir)).toEqual(before);
  });
});
