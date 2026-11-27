import type { Catalog } from '../gamedata/catalog.js';
import type { Vec3 } from '../build/props.js';
import type { Collectible, World } from '../world/world.js';
import { buildModel } from './model.js';
import type { RawSave } from './parse.js';

/**
 * Resource nodes and collectibles as a save stands: a node is tapped when an extractor stands on
 * it; a collectible is collected when the save lists it as taken. The nearest are measured
 * straight, in metres, from a point.
 */

export type Purity = 'impure' | 'normal' | 'pure';

export interface NodeState {
  id: string;
  resource: string;
  purity: Purity;
  position: Vec3;
  tapped: boolean;
  /** Metres from the point asked, straight. */
  distance: number;
}

export interface CollectibleState {
  id: string;
  kind: Collectible['kind'];
  position: Vec3;
  /** Metres from the point asked, straight. */
  distance: number;
}

const metres = (a: Vec3, b: Vec3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z) / 100;

/** Resource nodes (not geysers or wells) nearest a point, untapped ones only unless asked otherwise. */
export function nearestNodes(
  save: RawSave,
  catalog: Catalog,
  world: World,
  options: {
    from: Vec3;
    resource?: string | undefined;
    purity?: Purity | undefined;
    tapped?: boolean | undefined;
    limit?: number | undefined;
  },
): NodeState[] {
  const tapped = new Set(
    buildModel(save, catalog)
      .buildings.map((b) => b.extractsFrom)
      .filter((n): n is string => n !== undefined),
  );
  return world.nodes
    .flatMap((n): NodeState[] => {
      if (n.kind !== 'node' || n.position === null) return [];
      if (n.purity !== 'impure' && n.purity !== 'normal' && n.purity !== 'pure') return [];
      if (options.resource !== undefined && n.resource !== options.resource) return [];
      if (options.purity !== undefined && n.purity !== options.purity) return [];
      const isTapped = tapped.has(n.id);
      if (isTapped && options.tapped !== true) return [];
      return [
        {
          id: n.id,
          resource: n.resource,
          purity: n.purity,
          position: n.position,
          tapped: isTapped,
          distance: metres(n.position, options.from),
        },
      ];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, options.limit ?? 10);
}

/** Collectibles the save has not taken, nearest a point. */
export function nearestCollectibles(
  save: RawSave,
  world: World,
  options: { from: Vec3; kind?: Collectible['kind'] | undefined; limit?: number | undefined },
): CollectibleState[] {
  return world.collectibles
    .flatMap((c): CollectibleState[] => {
      if (c.position === null || save.taken.has(c.id)) return [];
      if (options.kind !== undefined && c.kind !== options.kind) return [];
      return [{ id: c.id, kind: c.kind, position: c.position, distance: metres(c.position, options.from) }];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, options.limit ?? 10);
}
