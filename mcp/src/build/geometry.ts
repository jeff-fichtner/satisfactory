import type { Buildable, ClearanceBox } from '../world/world.js';
import type { Quat, Vec3 } from './props.js';

/**
 * Places and turns in the game's frame: centimetres, +X east, +Y south, +Z up, and yaw turning
 * +X toward +Y. The builder turns what it places in quarter turns only, so positions and boxes
 * turn exactly; buildings already in a save may stand at any rotation.
 */

export type QuarterTurn = 0 | 90 | 180 | 270;

/** An axis-aligned box in world space. */
export interface Box {
  min: Vec3;
  max: Vec3;
}

export function isQuarterTurn(yaw: number): yaw is QuarterTurn {
  return yaw === 0 || yaw === 90 || yaw === 180 || yaw === 270;
}

const half = Math.SQRT1_2;

/** The rotation the game stores for a quarter turn of yaw. */
export function yawRotation(yaw: QuarterTurn): Quat {
  switch (yaw) {
    case 0:
      return { x: 0, y: 0, z: 0, w: 1 };
    case 90:
      return { x: 0, y: 0, z: half, w: half };
    case 180:
      return { x: 0, y: 0, z: 1, w: 0 };
    case 270:
      return { x: 0, y: 0, z: -half, w: half };
  }
}

/** A vector turned by a quarter turn of yaw, exactly. */
export function turn(v: Vec3, yaw: QuarterTurn): Vec3 {
  switch (yaw) {
    case 0:
      return { ...v };
    case 90:
      return { x: -v.y, y: v.x, z: v.z };
    case 180:
      return { x: -v.x, y: -v.y, z: v.z };
    case 270:
      return { x: v.y, y: -v.x, z: v.z };
  }
}

export function add(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

/** A point given relative to a building, in world space. */
export function placePoint(origin: Vec3, yaw: QuarterTurn, local: Vec3): Vec3 {
  return add(origin, turn(local, yaw));
}

/** A yaw in degrees, normalized to [0, 360). */
export function normalizeYaw(yaw: number): number {
  const r = ((yaw % 360) + 360) % 360;
  return Math.abs(r - 360) < 1e-6 ? 0 : r;
}

function corners(box: { min: Vec3; max: Vec3 }): Vec3[] {
  const out: Vec3[] = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) out.push({ x, y, z });
    }
  }
  return out;
}

function enclose(points: Vec3[]): Box {
  return {
    min: {
      x: Math.min(...points.map((p) => p.x)),
      y: Math.min(...points.map((p) => p.y)),
      z: Math.min(...points.map((p) => p.z)),
    },
    max: {
      x: Math.max(...points.map((p) => p.x)),
      y: Math.max(...points.map((p) => p.y)),
      z: Math.max(...points.map((p) => p.z)),
    },
  };
}

/** A box given relative to a building turned by a quarter turn, in world space. */
export function placeBox(origin: Vec3, yaw: QuarterTurn, box: { min: Vec3; max: Vec3 }): Box {
  return enclose(corners(box).map((c) => placePoint(origin, yaw, c)));
}

/** A vector rotated by a stored rotation, as the game applies it. */
export function rotate(q: Quat, v: Vec3): Vec3 {
  const tx = 2 * (q.y * v.z - q.z * v.y);
  const ty = 2 * (q.z * v.x - q.x * v.z);
  const tz = 2 * (q.x * v.y - q.y * v.x);
  return {
    x: v.x + q.w * tx + (q.y * tz - q.z * ty),
    y: v.y + q.w * ty + (q.z * tx - q.x * tz),
    z: v.z + q.w * tz + (q.x * ty - q.y * tx),
  };
}

/** The world box enclosing a relative box on a building at any stored rotation. */
export function boxAt(origin: Vec3, rotation: Quat, box: { min: Vec3; max: Vec3 }): Box {
  return enclose(corners(box).map((c) => add(origin, rotate(rotation, c))));
}

/**
 * Whether two boxes share space deeper than the tolerance (cm) on every axis. Boxes that only
 * touch, as neighbours placed edge to edge do, do not overlap.
 */
export function overlaps(a: Box, b: Box, tolerance = 1): boolean {
  return (
    Math.min(a.max.x, b.max.x) - Math.max(a.min.x, b.min.x) > tolerance &&
    Math.min(a.max.y, b.max.y) - Math.max(a.min.y, b.min.y) > tolerance &&
    Math.min(a.max.z, b.max.z) - Math.max(a.min.z, b.min.z) > tolerance
  );
}

/** The boxes other buildings may not overlap. */
export function solidBoxes(buildable: Buildable): ClearanceBox[] {
  return buildable.clearance.filter((b) => b.kind === 'solid');
}

/**
 * The box enclosing the space a buildable takes, relative to its origin: its solid boxes, or for
 * pieces with only soft boxes (foundations, walls) those; undefined when it has none.
 */
export function footprint(buildable: Buildable): { min: Vec3; max: Vec3 } | undefined {
  const solid = solidBoxes(buildable);
  const boxes = solid.length > 0 ? solid : buildable.clearance;
  if (boxes.length === 0) return undefined;
  return enclose(boxes.flatMap((b) => [b.min, b.max]));
}
