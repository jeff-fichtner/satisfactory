import { beltBetween, facingOf, type BeltShape, type PortAt } from './belts.js';
import { normalizeYaw, type QuarterTurn } from './geometry.js';
import type { Vec3 } from './props.js';

/**
 * Lifts between ports at different heights. A lift is an entity at its input end, its output end
 * a transform relative to it (up or down, with its own turn). Its input joins 2 m out from its
 * origin along its own +X and faces that way; its output joins at the output end and faces the
 * output end's +X. (Every lift in the user's saves fed by a belt at its origin end.)
 *
 * The builder stands a lift 4 m out along the output it is fed from, turned to face back at it, so
 * a 2 m belt runs straight into it; its output turns toward the input it feeds, and a belt runs on
 * from there. Its height is the difference in whole metres, from 2 m to 48 m (the user's saves
 * have lifts from 1.5 m to 48 m in half-metre steps).
 *
 * A belt that would cross a walkway goes over it: up through a lift by the output, across at a
 * height, and down through a lift standing 4 m out along the input it feeds, its foot turned to
 * face that input.
 */

/** A link whose ends differ in height by this much (cm) or more goes through a lift. */
export const liftFrom = 200;
const minHeight = 200;
const maxHeight = 4800;
const inputReach = 200;
const standOut = 400;

export interface LiftShape {
  /** The lift's origin, at its input end. */
  position: Vec3;
  yaw: QuarterTurn;
  /** Centimetres from the input end to the output end: up when positive, down when negative. */
  height: number;
  /** The output end's turn relative to the lift. */
  topYaw: QuarterTurn;
}

export interface LiftRoute {
  lift: LiftShape;
  /** The belt from the output port into the lift, and from the lift on to the input port. */
  into: BeltShape;
  out: BeltShape;
}

export interface OverRoute {
  up: LiftShape;
  down: LiftShape;
  /** Into the first lift, across between the two, and from the second into the input port. */
  into: BeltShape;
  across: BeltShape;
  out: BeltShape;
}

const quarter = (yaw: number): QuarterTurn | undefined => {
  const n = normalizeYaw(Math.round(yaw));
  return Math.abs(normalizeYaw(yaw) - n) < 0.5 && n % 90 === 0 ? (n as QuarterTurn) : undefined;
};

/** A lift and the belts on either side of it from an output port to an input at another height, or why not. */
export function liftBetween(from: PortAt, to: PortAt): LiftRoute | string {
  const facingYaw = (Math.atan2(from.facing.y, from.facing.x) * 180) / Math.PI;
  const yaw = quarter(facingYaw + 180);
  if (yaw === undefined) return 'a lift is placed only from an output port facing a quarter turn';
  const rise = to.position.z - from.position.z;
  const height = Math.sign(rise) * Math.max(minHeight, Math.round(Math.abs(rise) / 100) * 100);
  if (Math.abs(height) > maxHeight)
    return `the lift would be ${String(Math.abs(height) / 100)} m tall; lifts go up to ${String(maxHeight / 100)} m`;
  const along = (d: number): Vec3 => ({
    x: from.position.x + from.facing.x * d,
    y: from.position.y + from.facing.y * d,
    z: from.position.z,
  });
  const position = along(standOut);
  const input: PortAt = { position: along(standOut - inputReach), facing: facingOf(yaw) };
  const top = { x: position.x, y: position.y, z: position.z + height };
  // The output turns to whichever side of the lift faces the input it feeds most squarely.
  const toward = { x: to.position.x - top.x, y: to.position.y - top.y };
  const topYaw =
    ([0, 90, 180, 270] as const)
      .map((t) => ({ t, f: facingOf(yaw + t) }))
      .sort((a, b) => b.f.x * toward.x + b.f.y * toward.y - (a.f.x * toward.x + a.f.y * toward.y))[0]?.t ??
    180;
  const output: PortAt = { position: top, facing: facingOf(yaw + topYaw) };
  const into = beltBetween(from, input);
  if (typeof into === 'string') return `into the lift, ${into}`;
  const out = beltBetween(output, to);
  if (typeof out === 'string') return `out of the lift, ${out}`;
  return { lift: { position, yaw, height, topYaw }, into, out };
}

/** A route from an output port up to `height` (cm), across, and down into an input port, or why not. */
export function overBetween(from: PortAt, to: PortAt, height: number): OverRoute | string {
  const up = liftBetween(from, { position: { ...to.position, z: height }, facing: to.facing });
  if (typeof up === 'string') return up;
  const top: PortAt = {
    position: { x: up.lift.position.x, y: up.lift.position.y, z: up.lift.position.z + up.lift.height },
    facing: facingOf(up.lift.yaw + up.lift.topYaw),
  };
  const intoYaw = quarter((Math.atan2(to.facing.y, to.facing.x) * 180) / Math.PI);
  if (intoYaw === undefined) return 'a lift feeds only an input port facing a quarter turn';
  const foot = {
    x: to.position.x + to.facing.x * standOut,
    y: to.position.y + to.facing.y * standOut,
    z: to.position.z,
  };
  const drop = Math.max(minHeight, Math.round((top.position.z - foot.z) / 100) * 100);
  if (drop > maxHeight)
    return `the lift down would be ${String(drop / 100)} m tall; lifts go up to ${String(maxHeight / 100)} m`;
  const origin = { x: foot.x, y: foot.y, z: foot.z + drop };
  // Its input faces the lift coming up; its foot faces the input it feeds.
  const toward = { x: top.position.x - origin.x, y: top.position.y - origin.y };
  const yaw =
    ([0, 90, 180, 270] as const)
      .map((t) => ({ t, f: facingOf(t) }))
      .sort((a, b) => b.f.x * toward.x + b.f.y * toward.y - (a.f.x * toward.x + a.f.y * toward.y))[0]?.t ?? 0;
  const topYaw = normalizeYaw(intoYaw + 180 - yaw) as QuarterTurn;
  const input: PortAt = {
    position: {
      x: origin.x + facingOf(yaw).x * inputReach,
      y: origin.y + facingOf(yaw).y * inputReach,
      z: origin.z,
    },
    facing: facingOf(yaw),
  };
  const across = beltBetween(top, input);
  if (typeof across === 'string') return `across, ${across}`;
  const out = beltBetween({ position: foot, facing: facingOf(yaw + topYaw) }, to);
  if (typeof out === 'string') return `out of the lift down, ${out}`;
  return {
    up: up.lift,
    down: { position: origin, yaw, height: -drop, topYaw },
    into: up.into,
    across,
    out,
  };
}
