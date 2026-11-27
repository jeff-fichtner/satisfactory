import type { Box } from './geometry.js';
import type { Vec3 } from './props.js';

/**
 * Where a layout's power poles stand. Machines side by side form a row, and a row's poles stand
 * in the row's own line, never beside a machine where a walkway runs: one past each end, and one
 * in a gap between machines only where the end poles cannot reach every machine. Each pole passes
 * the line on to the next and feeds the machines nearest it.
 */

/** A machine on power, as the poles see it. */
export interface PoweredMachine {
  ref: string;
  /** Its socket's object path. */
  connection: string;
  /** Its socket's place in the world. */
  socket: Vec3;
  position: Vec3;
  /** The height a pole beside it stands at. */
  groundZ: number;
  /** Its footprint in the world. */
  box: Box;
  /** The axis its row runs along: across the way it faces. */
  axis: 'x' | 'y';
}

/** A pole's place and the machines it feeds. */
export interface PoleSlot {
  position: Vec3;
  machines: PoweredMachine[];
}

/** Machines further apart than this (cm), or off each other's line or height by more than the tolerance, are separate rows. */
const rowGap = 300;
const lineTolerance = 50;
/** A pole stands this far (cm) past a row's end, the middle of a 1 m gap. */
const endClearance = 50;

const across = (axis: 'x' | 'y'): 'x' | 'y' => (axis === 'x' ? 'y' : 'x');

/** The machines grouped into rows, each row ordered along its axis. */
export function rowsOf(machines: PoweredMachine[]): PoweredMachine[][] {
  const sorted = [...machines].sort(
    (a, b) =>
      a.axis.localeCompare(b.axis) ||
      a.position[across(a.axis)] - b.position[across(b.axis)] ||
      a.position.z - b.position.z ||
      a.position[a.axis] - b.position[b.axis],
  );
  const rows: PoweredMachine[][] = [];
  for (const machine of sorted) {
    const row = rows.at(-1);
    const last = row?.at(-1);
    const axis = machine.axis;
    const joins =
      last !== undefined &&
      last.axis === axis &&
      Math.abs(last.position[across(axis)] - machine.position[across(axis)]) <= lineTolerance &&
      Math.abs(last.position.z - machine.position.z) <= lineTolerance &&
      machine.box.min[axis] - last.box.max[axis] <= rowGap;
    if (joins) row?.push(machine);
    else rows.push([machine]);
  }
  return rows;
}

/**
 * A row's poles in order along its axis, each feeding at most `perPole` machines: a short row has
 * one pole, at the end nearer `toward`; a longer one has a pole past each end and, where those
 * cannot reach every machine, a pole in the gap between machines of each middle group. A gap too
 * narrow for a pole is refused.
 */
export function poleSlots(
  row: PoweredMachine[],
  perPole: number,
  poleWidth: number,
  toward: Vec3,
): PoleSlot[] | string {
  const first = row[0];
  const last = row.at(-1);
  if (first === undefined || last === undefined) return [];
  const axis = first.axis;
  const line = first.position[across(axis)];
  const at = (along: number, machine: PoweredMachine): Vec3 => {
    const point = { x: 0, y: 0, z: machine.groundZ };
    point[axis] = along;
    point[across(axis)] = line;
    return point;
  };
  const minEnd = at(first.box.min[axis] - endClearance, first);
  const maxEnd = at(last.box.max[axis] + endClearance, last);
  if (row.length <= perPole) {
    const distance = (p: Vec3): number => Math.hypot(p.x - toward.x, p.y - toward.y);
    return [{ position: distance(minEnd) <= distance(maxEnd) ? minEnd : maxEnd, machines: row }];
  }
  const slots: PoleSlot[] = [{ position: minEnd, machines: row.slice(0, perPole) }];
  const middle = row.slice(perPole, Math.max(perPole, row.length - perPole));
  for (let i = 0; i < middle.length; i += perPole) {
    const group = middle.slice(i, i + perPole);
    const pivot = group[Math.floor((group.length - 1) / 2)];
    const next = pivot === undefined ? undefined : row[row.indexOf(pivot) + 1];
    if (pivot === undefined || next === undefined) continue;
    const gap = next.box.min[axis] - pivot.box.max[axis];
    if (gap < poleWidth) {
      return `${pivot.ref} and ${next.ref} stand ${String(Math.round(gap))} cm apart, too close for a pole between them; leave a 1 m gap`;
    }
    slots.push({ position: at((pivot.box.max[axis] + next.box.min[axis]) / 2, pivot), machines: group });
  }
  slots.push({ position: maxEnd, machines: row.slice(Math.max(perPole, row.length - perPole)) });
  return slots;
}
