import type { Config } from '../config.js';
import type { Catalog } from '../gamedata/catalog.js';
import type { SaveStore } from '../save/saves.js';
import type { WorldStore } from '../world/world.js';
import type { LayoutStore } from './build.js';

/** What every tool handler works with. */
export interface ToolContext {
  config: Config;
  catalog: Catalog;
  saves: SaveStore;
  world: WorldStore;
  layouts: LayoutStore;
}
