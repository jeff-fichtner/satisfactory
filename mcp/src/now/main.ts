import { createServer } from 'node:http';
import { join } from 'node:path';
import { loadConfig } from '../config.js';
import { loadCatalog } from '../gamedata/catalog.js';
import { SaveStore } from '../save/saves.js';
import { WorldStore } from '../world/world.js';
import { nowHandler, nowPort } from './server.js';

let port: number;
let handler: ReturnType<typeof nowHandler>;
try {
  const config = loadConfig();
  port = nowPort();
  handler = nowHandler({
    catalog: loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json')),
    saves: new SaveStore(config.saveDirs),
    world: new WorldStore(config.worldData),
  });
} catch (error) {
  // A missing setting or unreadable game data ends the process before the page is served.
  console.error(error instanceof Error ? `${error.name}: ${error.message}` : String(error));
  process.exit(1);
}

createServer((req, res) => {
  void handler(req, res);
}).listen(port, '127.0.0.1', () => {
  console.log(`What to do now: http://localhost:${String(port)}/`);
});
