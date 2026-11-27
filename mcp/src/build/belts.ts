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

/** A spline's length, segment by segment. */
export function splineLength(points: SplinePoint[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    if (a !== undefined && b !== undefined)
      total += hermiteLength(a.location, a.leaveTangent, b.location, b.arriveTangent);
  }
  return total;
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

/** The game's belt bend: a quarter turn of 2 m radius, whose end tangents are 323 cm (every quarter turn in the user's saves). */
const bendRadius = 200;
const bendTangent = 323;
/** The steepest a belt climbs (the user's saves go to 34.8°). */
const maxIncline = 35;

/** A run of a square route: straight, or a quarter-turn bend from one heading to another. */
type Run =
  { kind: 'straight'; from: Vec3; to: Vec3 } | { kind: 'bend'; from: Vec3; to: Vec3; in: Vec3; out: Vec3 };

const horizontal = (v: Vec3): Vec3 => ({ x: v.x, y: v.y, z: 0 });

/**
 * The runs of a square route in plan from an output to an input at the same height: an L with one
 * bend when the input's approach is square to the output's facing and on its side, an S with two
 * when the input is ahead and off to one side. Undefined when no square route fits.
 */
function squareRuns(from: PortAt, to: PortAt): Run[] | undefined {
  const f = horizontal(from.facing);
  const a = scale(horizontal(to.facing), -1);
  const d = horizontal(sub(to.position, from.position));
  const along = dot(d, f);
  const side = sub(d, scale(f, along));
  const lateral = length(side);
  const at = (v: Vec3): Vec3 => ({ x: from.position.x + v.x, y: from.position.y + v.y, z: from.position.z });
  const runs: Run[] = [];
  const straight = (p: Vec3, q: Vec3): void => {
    if (length(sub(q, p)) >= 1) runs.push({ kind: 'straight', from: at(p), to: at(q) });
  };
  const bend = (p: Vec3, inDir: Vec3, outDir: Vec3): Vec3 => {
    const q = add(p, add(scale(inDir, bendRadius), scale(outDir, bendRadius)));
    runs.push({ kind: 'bend', from: at(p), to: at(q), in: inDir, out: outDir });
    return q;
  };
  const origin = { x: 0, y: 0, z: 0 };
  if (dot(a, f) > 0.99999 && lateral >= 2 * bendRadius && along >= 2 * bendRadius) {
    const s = scale(side, 1 / lateral);
    const first = scale(f, (along - 2 * bendRadius) / 2);
    straight(origin, first);
    const turned = bend(first, f, s);
    const across = add(turned, scale(s, lateral - 2 * bendRadius));
    straight(turned, across);
    const back = bend(across, s, f);
    straight(back, d);
    return runs;
  }
  if (Math.abs(dot(a, f)) < 1e-6 && lateral >= bendRadius && along >= bendRadius && dot(side, a) > 0) {
    const corner = scale(f, along - bendRadius);
    straight(origin, corner);
    const turned = bend(corner, f, a);
    straight(turned, d);
    return runs;
  }
  return undefined;
}

/** A square route as one belt: its runs as spline points, sloped evenly when the ports differ in height. */
function squareBelt(from: PortAt, to: PortAt, runs: Run[]): BeltShape | string {
  const lengths = runs.map((r) =>
    r.kind === 'bend' ? (Math.PI / 2) * bendRadius : length(sub(r.to, r.from)),
  );
  const total = lengths.reduce((s, l) => s + l, 0);
  const rise = to.position.z - from.position.z;
  if ((Math.atan2(Math.abs(rise), total) * 180) / Math.PI > maxIncline)
    return `the belt would climb ${(rise / 100).toFixed(1)} m in ${(total / 100).toFixed(1)} m, steeper than ${String(maxIncline)}°`;
  if (total > maxBeltLength)
    return `the belt would be ${(total / 100).toFixed(1)} m long; the game lays belts up to 56 m`;
  let walked = 0;
  const lift = (p: Vec3, distance: number): Vec3 => ({
    x: p.x - from.position.x,
    y: p.y - from.position.y,
    z: (rise * distance) / total,
  });
  const points: SplinePoint[] = [];
  runs.forEach((run, i) => {
    const runLength = lengths[i] ?? 0;
    const heading =
      run.kind === 'bend' ? run.in : scale(sub(horizontal(run.to), horizontal(run.from)), 1 / runLength);
    const leaving =
      run.kind === 'bend'
        ? scale(run.in, bendTangent)
        : scale(heading, Math.min(runLength / 2, maxInnerTangent));
    const start = lift(run.from, walked);
    const previous = points.at(-1);
    if (previous === undefined)
      points.push({ location: start, arriveTangent: heading, leaveTangent: leaving });
    else previous.leaveTangent = leaving;
    walked += runLength;
    const outHeading = run.kind === 'bend' ? run.out : heading;
    const arriving = run.kind === 'bend' ? scale(run.out, bendTangent) : leaving;
    points.push({ location: lift(run.to, walked), arriveTangent: arriving, leaveTangent: outHeading });
  });
  return { position: { ...from.position }, points, length: total, straight: false };
}

/**
 * The belt from an output port to an input port: straight when the input lies dead ahead of the
 * output in plan and faces back at it (sloping when they differ in height); square, with the
 * game's 2 m bends, when the input's approach is square to the output or it lies ahead and to one
 * side; otherwise one curved segment. Returns why not when the ports face away from each other,
 * the belt would climb too steeply, or it would be longer than the game allows.
 */
export function beltBetween(from: PortAt, to: PortAt): BeltShape | string {
  const run = sub(to.position, from.position);
  const distance = length(run);
  if (distance < 1) return 'the ports are at the same spot';
  const direction = scale(run, 1 / distance);
  const arriving = scale(to.facing, -1);
  const flat = horizontal(run);
  const flatDistance = length(flat);
  const ahead = flatDistance >= 1 ? scale(flat, 1 / flatDistance) : direction;
  const straight =
    flatDistance >= 1 &&
    dot(ahead, horizontal(from.facing)) > 0.99999 &&
    dot(ahead, horizontal(arriving)) > 0.99999;
  if (straight && (Math.atan2(Math.abs(run.z), flatDistance) * 180) / Math.PI > maxIncline) {
    return `the belt would climb ${(run.z / 100).toFixed(1)} m in ${(flatDistance / 100).toFixed(1)} m, steeper than ${String(maxIncline)}°`;
  }
  const runs = straight ? undefined : squareRuns(from, to);
  if (runs !== undefined) return squareBelt(from, to, runs);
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

/** Points along a belt in world space, `steps` to each segment of its spline. */
export function beltSamples(shape: BeltShape, steps = 24): Vec3[] {
  const samples: Vec3[] = [];
  shape.points.forEach((p, i) => {
    const q = shape.points[i + 1];
    if (q === undefined) return;
    for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
      const t = s / steps;
      const t2 = t * t;
      const t3 = t2 * t;
      const point = add(
        add(scale(p.location, 2 * t3 - 3 * t2 + 1), scale(p.leaveTangent, t3 - 2 * t2 + t)),
        add(scale(q.location, -2 * t3 + 3 * t2), scale(q.arriveTangent, t3 - t2)),
      );
      samples.push(add(shape.position, point));
    }
  });
  return samples;
}
