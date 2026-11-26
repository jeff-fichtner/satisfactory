import { add, normalizeYaw } from './geometry.js';
import type { SplinePoint, Vec3 } from './props.js';

/**
 * Belts between ports. A belt is an entity at its start, with no rotation, whose spline points
 * are relative to that start. The game writes a straight belt with two points: each end's outer
 * tangent is the unit direction, and each inner tangent is half the belt's length, at most 6 m
 * (every straight belt in the user's saves). A belt that must turn to meet its ports is one
 * curved segment whose tangents follow the ports' facings, as the build gun's curve mode lays it.
 * End ConveyorAny0 takes items in from an output port; ConveyorAny1 gives them out into an input.
 */

/** The longest belt the build gun lays (the game's own headers: 5600.1 cm). */
export const maxBeltLength = 5600;
const maxInnerTangent = 600;

/** A port in world space and the way it faces (a unit vector, horizontal). */
export interface PortAt {
  position: Vec3;
  facing: Vec3;
}

/** The unit vector of a yaw in degrees. */
export function facingOf(yaw: number): Vec3 {
  const r = (normalizeYaw(yaw) * Math.PI) / 180;
  const x = Math.round(Math.cos(r) * 1e9) / 1e9;
  const y = Math.round(Math.sin(r) * 1e9) / 1e9;
  return { x: x + 0, y: y + 0, z: 0 };
}

const sub = (a: Vec3, b: Vec3): Vec3 => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z });
const scale = (v: Vec3, s: number): Vec3 => ({ x: v.x * s, y: v.y * s, z: v.z * s });
const length = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
const dot = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;

export interface BeltShape {
  /** The belt's position: its start, at the output port. */
  position: Vec3;
  points: SplinePoint[];
  /** Centimetres, along the spline. */
  length: number;
  straight: boolean;
}

/** The length of one Hermite segment, by sampling. */
function hermiteLength(p0: Vec3, m0: Vec3, p1: Vec3, m1: Vec3): number {
  let total = 0;
  let last = p0;
  const steps = 64;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    const point = add(add(scale(p0, h00), scale(m0, h10)), add(scale(p1, h01), scale(m1, h11)));
    total += length(sub(point, last));
    last = point;
  }
  return total;
}

/**
 * The belt from an output port to an input port: straight when the input lies dead ahead of the
 * output and faces back at it, otherwise one curved segment. Returns why not when the ports face
 * away from each other or the belt would be longer than the game allows.
 */
export function beltBetween(from: PortAt, to: PortAt): BeltShape | string {
  const run = sub(to.position, from.position);
  const distance = length(run);
  if (distance < 1) return 'the ports are at the same spot';
  const direction = scale(run, 1 / distance);
  const arriving = scale(to.facing, -1);
  const straight = dot(direction, from.facing) > 0.99999 && dot(direction, arriving) > 0.99999;
  if (straight) {
    const inner = Math.min(distance / 2, maxInnerTangent);
    if (distance > maxBeltLength)
      return `the belt would be ${(distance / 100).toFixed(1)} m long; the game lays belts up to 56 m`;
    return {
      position: { ...from.position },
      points: [
        {
          location: { x: 0, y: 0, z: 0 },
          arriveTangent: { ...direction },
          leaveTangent: scale(direction, inner),
        },
        { location: run, arriveTangent: scale(direction, inner), leaveTangent: { ...direction } },
      ],
      length: distance,
      straight: true,
    };
  }
  if (dot(direction, from.facing) <= 0) return 'the input is behind the output port';
  if (dot(direction, arriving) <= 0) return 'the input port faces away from the output';
  const m0 = scale(from.facing, distance);
  const m1 = scale(arriving, distance);
  const along = hermiteLength({ x: 0, y: 0, z: 0 }, m0, run, m1);
  if (along > maxBeltLength)
    return `the belt would be ${(along / 100).toFixed(1)} m long; the game lays belts up to 56 m`;
  return {
    position: { ...from.position },
    points: [
      { location: { x: 0, y: 0, z: 0 }, arriveTangent: { ...from.facing }, leaveTangent: m0 },
      { location: run, arriveTangent: m1, leaveTangent: { ...arriving } },
    ],
    length: along,
    straight: false,
  };
}
