import { utimesSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { loadCatalog } from '../../../src/gamedata/catalog.js';
import { nowHandler, nowPort } from '../../../src/now/server.js';
import { SaveStore } from '../../../src/save/saves.js';
import { WorldStore } from '../../../src/world/world.js';
import { buildEnv, fixturesDir } from '../helpers/env.js';
import { writeWorld } from '../helpers/world.js';

describe('the port setting', () => {
  it('is required and must be a port number', () => {
    expect(() => nowPort({})).toThrow('SATISFACTORY_NOW_PORT');
    expect(() => nowPort({ SATISFACTORY_NOW_PORT: 'eighty' })).toThrow('must be a port number');
    expect(() => nowPort({ SATISFACTORY_NOW_PORT: '70000' })).toThrow('must be a port number');
    expect(nowPort({ SATISFACTORY_NOW_PORT: '8890' })).toBe(8890);
  });
});

describe('the page server', () => {
  const env = buildEnv({ 'new-run.sav': 'bot_test_251126-210940.sav' });
  const saves = new SaveStore([env.saveDir]);
  let server: Server;
  let base: string;

  beforeAll(async () => {
    const newest = saves.list().saves[0];
    if (newest === undefined) throw new Error('no fixture save');
    writeWorld(env.worldDir, newest.buildVersion);
    const handler = nowHandler({
      catalog: loadCatalog(join(fixturesDir, 'docs-sample.json')),
      saves,
      world: new WorldStore(env.worldDir),
    });
    server = createServer((req, res) => {
      void handler(req, res);
    });
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    base = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  });

  afterAll(async () => {
    await new Promise((resolve) => server.close(resolve));
    env.cleanup();
  });

  it('answers the page from the newest save', async () => {
    const response = await fetch(`${base}/`);
    expect(response.status).toBe(200);
    const html = await response.text();
    expect(html).toContain('Do now');
    expect(html).toContain('HUB Upgrade 1');
  });

  it('changes its stamp when the game saves again', async () => {
    const before = await (await fetch(`${base}/stamp`)).text();
    expect(before).toContain('bot_test_251126-210940.sav');
    const later = new Date(Date.now() + 60_000);
    utimesSync(join(env.saveDir, 'bot_test_251126-210940.sav'), later, later);
    const after = await (await fetch(`${base}/stamp`)).text();
    expect(after).not.toBe(before);
  });

  it('answers nothing else', async () => {
    expect((await fetch(`${base}/other`)).status).toBe(404);
  });
});
