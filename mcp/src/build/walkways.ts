import type { Buildable } from '../world/world.js';
import { beltSamples, type BeltShape } from './belts.js';
import { footprint, overlaps, placeBox, type Box, type QuarterTurn } from './geometry.js';
import type { LiftShape } from './lifts.js';
import type { Vec3 } from './props.js';

/**
 * Walkways: every row of machines keeps a lane 4 m wide clear along one side, spanning its
 * machines, so each machine can be reached on foot. Nothing may stand, run or hang in a lane
 * below head height: no building, pole or lift, and no belt at walking height. The lane is the
 * space only; on a slab or floor it is part of the floor.
 */

/** A lane is this wide (cm), this far clear of the row's splitters or mergers, and kept clear to this height. */
const laneWidth = 400;
const laneGap = 50;
export const headroom = 300;

/** Which side of a row its walkway runs along: its feed (front), its output (back), or none. */
export type WalkwaySide = 'front' | 'back' | 'none';

export interface Walkway {
  ref: string;
  /** The lane in world space, from the floor up to head height. */
  box: Box;
}

/** A planned building, as walkways see it. */
export interface Member {
  ref: string;
  position: Vec3;
  yaw: QuarterTurn;
  buildable: Buildable;
  /** Its solid boxes in world space. */
  boxes: Box[];
}

/**
 * The walkway of a row named `row` (machines `<row> 1`, `<row> 2`… with `… splitter` and
 * `… merger` beside them, facing north): along the north of its splitters for the front, the
 * south of its mergers for the back, from its first machine's west edge to its last's east edge.
 */
export function walkwayOf(row: string, side: 'front' | 'back', members: Member[]): Walkway | undefined {
  const own = members.filter((m) => m.ref.startsWith(`${row} `));
  const machines = own.filter((m) => /^\d+$/.test(m.ref.slice(row.length + 1)));
  const edges = (suffix: string): Box[] =>
    own
      .filter((m) => m.ref.endsWith(` ${suffix}`))
      .flatMap((m) => {
        const box = footprint(m.buildable);
        return box === undefined ? [] : [placeBox(m.position, m.yaw, box)];
      });
  const first = machines[0];
  if (first === undefined) return undefined;
  const machineBoxes = machines.flatMap((m) => m.boxes);
  const base = first.position.z;
  const west = Math.min(...machineBoxes.map((b) => b.min.x));
  const east = Math.max(...machineBoxes.map((b) => b.max.x));
  const beside = side === 'front' ? edges('splitter') : edges('merger');
  const reach = beside.length > 0 ? beside : machineBoxes;
  const [south, north] =
    side === 'front'
      ? [
          Math.min(...reach.map((b) => b.min.y)) - laneGap,
          Math.min(...reach.map((b) => b.min.y)) - laneGap - laneWidth,
        ]
      : [
          Math.max(...reach.map((b) => b.max.y)) + laneGap + laneWidth,
          Math.max(...reach.map((b) => b.max.y)) + laneGap,
        ];
  return {
    ref: `walkway of ${row}`,
    box: { min: { x: west, y: north, z: base }, max: { x: east, y: south, z: base + headroom } },
  };
}

const inLane = (lane: Box, p: Vec3): boolean =>
  p.x > lane.min.x &&
  p.x < lane.max.x &&
  p.y > lane.min.y &&
  p.y < lane.max.y &&
  p.z >= lane.min.z - 100 &&
  p.z < lane.max.z;

/** Whether a belt runs through a lane at walking height. */
export function crossesLane(shape: BeltShape, lane: Box): boolean {
  return beltSamples(shape).some((p) => inLane(lane, p));
}

/** What blocks each walkway: buildings, poles and lifts in it, belts through it at walking height, and what is already built there. */
export function walkwayProblems(
  walkways: Walkway[],
  planned: {
    buildings: { ref: string; boxes: Box[] }[];
    poles: { ref: string; position: Vec3 }[];
    lifts: { ref: string; shape: LiftShape }[];
    belts: { ref: string; shape: BeltShape }[];
    existing: { name: string; box: Box }[];
  },
): string[] {
  const problems: string[] = [];
  for (const { ref, box: lane } of walkways) {
    for (const b of planned.buildings) {
      if (b.boxes.some((box) => overlaps(box, lane))) problems.push(`${b.ref} stands in the ${ref}.`);
    }
    for (const p of planned.poles) {
      if (inLane(lane, p.position)) problems.push(`${p.ref} stands in the ${ref}.`);
    }
    for (const l of planned.lifts) {
      const { position, height } = l.shape;
      const low = Math.min(position.z, position.z + height);
      const high = Math.max(position.z, position.z + height);
      const overLane =
        position.x > lane.min.x &&
        position.x < lane.max.x &&
        position.y > lane.min.y &&
        position.y < lane.max.y;
      if (overLane && low < lane.max.z && high > lane.min.z) problems.push(`${l.ref} stands in the ${ref}.`);
    }
    for (const belt of planned.belts) {
      if (crossesLane(belt.shape, lane)) problems.push(`${belt.ref} crosses the ${ref} at walking height.`);
    }
    const hit = planned.existing.find((e) => overlaps(e.box, lane));
    if (hit !== undefined) problems.push(`the ${ref} runs into ${hit.name}, already in the save.`);
  }
  return problems;
}
