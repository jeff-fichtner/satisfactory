import { join } from 'node:path';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { loadConfig } from './config.js';
import { loadCatalog } from './gamedata/catalog.js';
import { SaveStore } from './save/saves.js';
import { registerBlueprintTools } from './tools/blueprints.js';
import { LayoutStore, registerBuildTools } from './tools/build.js';
import type { ToolContext } from './tools/context.js';
import { registerFactoryTools } from './tools/factory.js';
import { registerFindTools } from './tools/finds.js';
import { registerHealthTools } from './tools/health.js';
import { registerMapTools } from './tools/map.js';
import { registerPlannerTools } from './tools/planner.js';
import { registerTransportTools } from './tools/transport.js';
import { registerProgressionTools } from './tools/progression.js';
import { registerStartTools } from './tools/start.js';
import { registerSaveTools } from './tools/saves.js';
import { WorldStore } from './world/world.js';

/** Builds the server and its tools. Throws when configuration or game data is unusable. */
export function createServer(env: Record<string, string | undefined> = process.env): McpServer {
  const config = loadConfig(env);
  const catalog = loadCatalog(join(config.install, 'CommunityResources', 'Docs', 'en-US.json'));
  const ctx: ToolContext = {
    config,
    catalog,
    saves: new SaveStore(config.saveDirs),
    world: new WorldStore(config.worldData),
    layouts: new LayoutStore(),
  };

  const server = new McpServer({ name: 'satisfactory', version: '0.1.0' });
  registerSaveTools(server, ctx);
  registerFactoryTools(server, ctx);
  registerProgressionTools(server, ctx);
  registerStartTools(server, ctx);
  registerFindTools(server, ctx);
  registerHealthTools(server, ctx);
  registerBlueprintTools(server, ctx);
  registerPlannerTools(server, ctx);
  registerMapTools(server, ctx);
  registerTransportTools(server, ctx);
  registerBuildTools(server, ctx);
  return server;
}
