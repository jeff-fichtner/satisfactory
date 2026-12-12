import { statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { ConfigError, required } from '../config.js';
import type { Catalog } from '../gamedata/catalog.js';
import type { SaveStore } from '../save/saves.js';
import type { WorldStore } from '../world/world.js';
import { nowBrief } from './brief.js';
import { renderPage } from './page.js';

/**
 * The local "what to do now" page. Every request answers from the newest save in the save
 * folders, whichever session it belongs to: the run being played is the one the game saved last.
 * `/stamp` names that save and its last write, so the page can reload when the game saves.
 */

export interface NowDeps {
  catalog: Catalog;
  saves: SaveStore;
  world: WorldStore;
}

/** The port the page is served on, from SATISFACTORY_NOW_PORT. */
export function nowPort(env: Record<string, string | undefined> = process.env): number {
  const text = required('SATISFACTORY_NOW_PORT', env);
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new ConfigError(`SATISFACTORY_NOW_PORT must be a port number (1-65535), not "${text}".`);
  }
  return port;
}

/** The newest save and its last write, or the reason there is none. */
function newestStamp(saves: SaveStore): string {
  try {
    const ref = saves.choose('latest');
    const stat = statSync(ref.path);
    return `${ref.path}|${String(stat.mtimeMs)}|${String(stat.size)}`;
  } catch (error) {
    return `none|${error instanceof Error ? error.message : String(error)}`;
  }
}

export function nowHandler(deps: NowDeps): (req: IncomingMessage, res: ServerResponse) => Promise<void> {
  return async (req, res) => {
    const path = new URL(req.url ?? '/', 'http://localhost').pathname;
    if (path === '/stamp') {
      res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
      res.end(newestStamp(deps.saves));
      return;
    }
    if (path !== '/') {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }
    const stamp = newestStamp(deps.saves);
    let content: Parameters<typeof renderPage>[0];
    try {
      const { ref, save } = await deps.saves.load(deps.saves.choose('latest'));
      content = { brief: nowBrief(save, ref, deps.catalog, deps.world.forBuild(ref.buildVersion)) };
    } catch (error) {
      content = { error: error instanceof Error ? error.message : String(error) };
    }
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' });
    res.end(renderPage(content, stamp));
  };
}
