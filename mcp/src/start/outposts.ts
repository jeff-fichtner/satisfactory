import type { Catalog } from '../gamedata/catalog.js';
import { cell, foundations, walls, type Piece, type Side, type Slab } from '../build/floors.js';
import { footprint, placeBox, type QuarterTurn } from '../build/geometry.js';
import type { PlacementRequest } from '../build/layout.js';
import type { Unlocks } from '../build/unlocks.js';
import type { Vec3 } from '../build/props.js';
import type { World } from '../world/world.js';
import type { NodeGroup } from './nodes.js';

/**
 * An outpost: one building for a node or a group of nodes. A miner stands on one node of each
 * resource the site needs, its output facing the site's production; a floor of foundations on
 * the world grid reaches round the miners with a 4 m walkway, its top 1 m below them so their legs
 * meet it; walls round its edge once walls are unlocked, open where each miner's belt leaves and
 * beside it to walk in; a flat roof of thin foundations clearing the tallest miner by 1 m.
 */

export interface OutpostRequest {
  ref: string;
  group: NodeGroup;
  /** The resources to mine here; one miner on the best node of each. */
  resources: string[];
  /** Where the site's production stands: exits face it. */
  toward: Vec3;
  minerClass: string;
}

export interface OutpostPlan {
  ref: string;
  placements: PlacementRequest[];
  structures: Piece[];
  /** Where each resource leaves: the miner its belt starts at, and the side it leaves by. */
  exits: { resource: string; miner: string; side: Side }[];
  /** The floor's top (cm), when it has a floor. */
  floorTop: number | null;
  /** What the outpost gains once more is unlocked. */
  gainsLater: string[];
  refusals: string[];
}

const foundationClass = 'Build_Foundation_8x4_01_C';
const wallClass = 'Build_Wall_8x4_01_C';
const roofClass = 'Build_Foundation_8x1_01_C';
const walkway = 400;
const wallHeight = 400;
const minerRise = 100;

const facingYaw: Record<Side, number> = { east: 0, south: 90, west: 180, north: 270 };

/** The side of a place that faces a point, by the larger of the two horizontal distances. */
function sideToward(from: { x: number; y: number }, to: { x: number; y: number }): Side {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'east' : 'west';
  return dy >= 0 ? 'south' : 'north';
}

export function planOutpost(
  request: OutpostRequest,
  ctx: { catalog: Catalog; world: World; unlocks: Unlocks },
): OutpostPlan {
  const { catalog, world, unlocks } = ctx;
  const plan: OutpostPlan = {
    ref: request.ref,
    placements: [],
    structures: [],
    exits: [],
    floorTop: null,
    gainsLater: [],
    refusals: [],
  };
  const miner = world.buildable(request.minerClass);
  const box = miner === undefined ? undefined : footprint(miner);
  const output = miner?.components.find((c) => c.kind === 'port' && c.direction === 'out');
  if (miner === undefined || box === undefined || output?.position == null) {
    plan.refusals.push(
      `${request.ref}: the world data has no parts for ${catalog.displayName(request.minerClass)}.`,
    );
    return plan;
  }
  const outputAt = output.position;
  const centre = {
    x: request.group.nodes.reduce((s, n) => s + n.position.x, 0) / request.group.nodes.length,
    y: request.group.nodes.reduce((s, n) => s + n.position.y, 0) / request.group.nodes.length,
  };
  const side = sideToward(centre, request.toward);
  // A miner's output is ahead of it (+y at yaw 0); turned so it faces the exit side.
  const outputYaw = (Math.atan2(outputAt.y, outputAt.x) * 180) / Math.PI;
  const yaw = (((facingYaw[side] - outputYaw) % 360) + 360) % 360;
  const minerYaw = ((Math.round(yaw / 90) * 90) % 360) as QuarterTurn;

  // One miner on the first (best) node of each resource the site needs.
  const placed: { ref: string; position: Vec3; resource: string }[] = [];
  for (const resource of request.resources) {
    const node = request.group.nodes.find((n) => n.resource === resource);
    if (node === undefined) {
      plan.refusals.push(`${request.ref}: it has no node of ${catalog.displayName(resource)}.`);
      continue;
    }
    const ref = `${request.ref} ${catalog.displayName(resource)} miner`;
    plan.placements.push({ ref, type: request.minerClass, node: node.id, yaw: minerYaw });
    plan.exits.push({ resource, miner: ref, side });
    placed.push({ ref, position: { ...node.position, z: node.position.z + minerRise }, resource });
  }
  if (placed.length === 0) return plan;

  // The floor: the grid cells round every miner and its walkway.
  const floorOpen = unlocks.building(foundationClass);
  const wallsOpen = unlocks.building(wallClass);
  const roofOpen = unlocks.building(roofClass);
  if (!floorOpen) {
    plan.gainsLater.push('a floor', 'walls', 'a roof');
    return plan;
  }
  const boxes = placed.map((p) => placeBox(p.position, minerYaw, box));
  const minX = Math.min(...boxes.map((b) => b.min.x)) - walkway;
  const maxX = Math.max(...boxes.map((b) => b.max.x)) + walkway;
  const minY = Math.min(...boxes.map((b) => b.min.y)) - walkway;
  const maxY = Math.max(...boxes.map((b) => b.max.y)) + walkway;
  const first = (v: number): number => Math.floor((v + 1 + cell / 2) / cell);
  const last = (v: number): number => Math.ceil((v - 1 - cell / 2) / cell);
  const slab: Slab = {
    origin: { x: first(minX) * cell + 0, y: first(minY) * cell + 0 },
    size: { x: last(maxX) - first(minX) + 1, y: last(maxY) - first(minY) + 1 },
    thickness: 400,
  };
  const top = Math.min(...placed.map((p) => p.position.z)) - minerRise;
  plan.floorTop = top;
  plan.structures.push(...foundations(slab, top, foundationClass));

  // Walls with an opening where each belt leaves and one beside it to walk in; a flat roof.
  const tallest = Math.max(...boxes.map((b) => b.max.z)) - top;
  const height = Math.ceil((tallest + 100) / wallHeight) * wallHeight;
  if (wallsOpen) {
    const along = side === 'north' || side === 'south' ? 'x' : 'y';
    const origin = along === 'x' ? slab.origin.x : slab.origin.y;
    const count = along === 'x' ? slab.size.x : slab.size.y;
    const exitCells = placed.map((p) => {
      const facing = {
        x: Math.cos((facingYaw[side] * Math.PI) / 180),
        y: Math.sin((facingYaw[side] * Math.PI) / 180),
      };
      const reach = Math.hypot(outputAt.x, outputAt.y);
      const at = along === 'x' ? p.position.x + facing.x * reach : p.position.y + facing.y * reach;
      return Math.min(count - 1, Math.max(0, Math.round((at - origin) / cell)));
    });
    const walkIn = exitCells
      .map((c) => (c + 1 < count ? c + 1 : c - 1))
      .find((c) => c >= 0 && !exitCells.includes(c));
    const openings = [...exitCells, ...(walkIn === undefined ? [] : [walkIn])].map((c) => ({
      side,
      cell: c,
    }));
    plan.structures.push(...walls(slab, top, height, wallClass, openings));
  } else {
    plan.gainsLater.push('walls');
  }
  if (roofOpen) {
    plan.structures.push(...foundations({ ...slab, thickness: 100 }, top + height + 100, roofClass));
  } else {
    plan.gainsLater.push('a roof');
  }
  return plan;
}
