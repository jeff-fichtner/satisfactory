import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fixtureEnv, fixturesDir } from './helpers/env.js';

const root = join(import.meta.dirname, '..', '..');
const tsx = join(root, 'node_modules', 'tsx', 'dist', 'cli.mjs');
const entry = join(root, 'src', 'server.ts');
let fixture: ReturnType<typeof fixtureEnv>;

beforeEach(() => {
  fixture = fixtureEnv();
});

afterEach(() => {
  fixture.cleanup();
});

function baseEnv(): Record<string, string> {
  return { PATH: process.env.PATH ?? '', SYSTEMROOT: process.env.SYSTEMROOT ?? '' };
}

describe('server start', () => {
  it.each(['SATISFACTORY_INSTALL', 'SATISFACTORY_SAVE_DIRS', 'SATISFACTORY_WORLD_DATA'])(
    'exits with an error naming %s when it is missing',
    (name) => {
      const env = Object.fromEntries(
        Object.entries({ ...baseEnv(), ...fixture.env }).filter(([key]) => key !== name),
      );
      const result = spawnSync(process.execPath, [tsx, entry], { env, encoding: 'utf8', timeout: 60_000 });
      expect(result.status).toBe(1);
      expect(result.stderr).toContain(name);
    },
  );

  it('offers its tools over stdio when configured', async () => {
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [tsx, entry],
      env: { ...baseEnv(), ...fixture.env },
    });
    const client = new Client({ name: 'test', version: '0' });
    await client.connect(transport);
    try {
      const tools = (await client.listTools()).tools.map((t) => t.name);
      expect(tools).toEqual(expect.arrayContaining(['list_saves', 'choose_save']));
      const result = await client.callTool({ name: 'list_saves', arguments: {} });
      expect(result.isError).not.toBe(true);
      const data = result.structuredContent as { saves: unknown[] };
      const fixtureSaves = readdirSync(fixturesDir).filter((f) => f.endsWith('.sav'));
      expect(data.saves).toHaveLength(fixtureSaves.length);
    } finally {
      await client.close();
    }
  });
});
