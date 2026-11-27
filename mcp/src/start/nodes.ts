import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import { playerGround, takenNodes } from '../build/layout.js';
import type { Vec3 } from '../build/props.js';
import type { RawSave } from '../save/parse.js';
import type { World } from '../world/world.js';

/**
 * Where a run's base is, and which resource nodes its outposts take: free nodes of a resource
 * within reach of the base, nearest first and the purer first among nodes within 10 m of each
 * other's distance; nodes within the grouping distance of any node of a group join that group.
 */

export interface Base {
  position: Vec3;
  from: 'HUB' | 'player';
}

export interface NodeChoice {
  id: string;
  resource: string;
  purity: 'impure' | 'normal' | 'pure';
  position: Vec3;
  /** Metres from the base, straight. */
  distance: number;
}

export interface NodeGroup {
  nodes: NodeChoice[];
  /** The resources its nodes give, each once. */
  resources: string[];
}

const purityRank = { pure: 0, normal: 1, impure: 2 } as const;

/** The HUB's place, or the player's when no HUB stands. */
export function baseOf(save: RawSave): Base | undefined {
  const hub = save.byClass('Build_TradingPost_C')[0] as
    (SaveObject & { transform?: { translation: Vec3 } }) | undefined;
  if (hub?.transform !== undefined) return { position: hub.transform.translation, from: 'HUB' };
  const player = playerGround(save);
  return player === undefined ? undefined : { position: player.position, from: 'player' };
}

/** Free nodes of a resource within reach of the base, in the order outposts take them. */
export function freeNodes(
  save: RawSave,
  world: World,
  resource: string,
  base: Base,
  reachMetres = 300,
): NodeChoice[] {
  const taken = takenNodes(save);
  return world.nodes
    .flatMap((n): NodeChoice[] => {
      if (n.kind !== 'node' || n.resource !== resource || n.position === null || taken.has(n.id)) return [];
      if (n.purity !== 'impure' && n.purity !== 'normal' && n.purity !== 'pure') return [];
      const distance = Math.hypot(n.position.x - base.position.x, n.position.y - base.position.y) / 100;
      return distance <= reachMetres
        ? [{ id: n.id, resource, purity: n.purity, position: n.position, distance }]
        : [];
    })
    .sort((a, b) =>
      Math.abs(a.distance - b.distance) <= 10
        ? purityRank[a.purity] - purityRank[b.purity] || a.distance - b.distance
        : a.distance - b.distance,
    );
}

/** Nodes grouped for outposts: a node joins a group when it lies within the distance of any of its nodes. */
export function groupNodes(nodes: NodeChoice[], withinMetres = 40): NodeGroup[] {
  const groups: NodeChoice[][] = [];
  for (const node of nodes) {
    const near = groups.filter((g) =>
      g.some(
        (m) =>
          Math.hypot(m.position.x - node.position.x, m.position.y - node.position.y) / 100 <= withinMetres,
      ),
    );
    const merged = [...near.flat(), node];
    for (const g of near) groups.splice(groups.indexOf(g), 1);
    groups.push(merged);
  }
  return groups.map((g) => ({ nodes: g, resources: [...new Set(g.map((n) => n.resource))] }));
}
