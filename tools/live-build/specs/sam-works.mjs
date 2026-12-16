// The SAM works, for tier 9 and the elevator's last phase: Mk.2 miners on the pure node by the eastern lake (240 ore a
// minute), on the normal node in the cave under the quartz outpost's power line (120) and on the pure node on top of
// the pillar south-east of the western coal (240), each into a box, and six makers of Reanimated SAM, 30 a minute each, south of the southern silica works. The hauler (haul.mjs) reads what each
// one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 121;
const PLACE = { part: "constructor", x0: 790, row: 914, P };
const row = boxFedRow([1, 2, 3, 4, 5, 6].map((i) => ({ id: `fold${i}`, recipe: "Reanimated SAM", most: 2000, parts: [["SAM", 120, 480, "Conveyor Belt Mk.2"]] })), PLACE);

const MINES = [
  { id: "lake", x: 1629, y: 654.1, z: 97.8, belt: "Conveyor Belt Mk.3" },
  { id: "cave", x: 154.6, y: -8, z: 146.7, belt: "Conveyor Belt Mk.2" },
  { id: "pillar", x: -483.8, y: 1289.4, z: 236.1, belt: "Conveyor Belt Mk.3" },
].map((m) => ({ ...m, box: [m.x, m.y + 16, m.z + 1] }));
export const MINED = MINES.map((m) => m.box);
export const ROWS = [[row, PLACE]];

const line = (id, points) => points.map(([x, y, z], i) => ({ id: `${id}${i}`, x, y, z }));
const TOWERS = line("tower", [[1302, 940, 94], [1465, 800, 112], [1612, 690, 98]]);
const WEST = line("west", [[-660, 1016, 208], [-575, 1117, 206], [-504, 1289, 236]]);
const at = ({ x, y, z }, dz) => ({ x, y, z: z + dz });
const TOP = 27.7;
const FOOT = 12.1;

export default {
  name: "SAM works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(786, 902, 8, 5), force: true }],
  pieces: [
    ...MINES.flatMap(({ id, x, y, z, box }) => [
      { id, part: "miner2", x, y, z, yaw: 0, force: true },
      { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
    ]),
    ...[...TOWERS, ...WEST].map((t) => ({ ...t, part: "tower", flatZ: t.z, yaw: 0, force: true })),
    ...row.pieces,
  ],
  belts: [
    ...MINES.map(({ id, belt }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: belt, mode: "curve" })),
    ...row.belts,
  ],
  wires: [
    // From the northern board works' last pole (specs/board-north.mjs).
    { id: "towerFeed", a: { x: 1274.3, y: 950.3, z: 111 }, b: at(TOWERS[0], FOOT) },
    ...TOWERS.slice(1).map((t, i) => ({ id: `span${i}`, a: at(TOWERS[i], TOP), b: at(t, TOP) })),
    // From the north line's pole on the plateau (specs/north-line.mjs).
    { id: "westFeed", a: { x: -675, y: 1007, z: 215 }, b: at(WEST[0], FOOT) },
    ...WEST.slice(1).map((t, i) => ({ id: `westSpan${i}`, a: at(WEST[i], TOP), b: at(t, TOP) })),
    { id: "pillarMiner", a: at(WEST[2], FOOT), b: "pillar", rb: 3 },
    { id: "lakeMiner", a: at(TOWERS[2], FOOT), b: "lake", rb: 3 },
    // Straight down from the quartz line's pole above the cave (specs/quartz-outpost.mjs).
    { id: "caveMiner", a: { x: 161, y: -8, z: 237.3 }, b: "cave", rb: 3 },
    // From the southern silica works' last pole (specs/silica-south.mjs).
    { id: "feed", a: { x: 835.3, y: 874.3, z: 128 }, b: "fold1_pole" },
    ...row.wires,
  ],
};
