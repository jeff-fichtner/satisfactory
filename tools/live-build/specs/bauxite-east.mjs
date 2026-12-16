// The eastern bauxite outposts, among the rocks east of the south line: a Mk.2 miner on a normal node (120 ore a
// minute) and one on the pure node on the ledge beyond it (240), each into a box the hauler (haul.mjs) draws from.
const MINES = [
  { id: "normal", x: 1060.5, y: 504.8, z: 97.7, belt: "Conveyor Belt Mk.2" },
  { id: "pure", x: 1168.8, y: 515.1, z: 173.6, belt: "Conveyor Belt Mk.3" },
].map((m) => ({ ...m, box: [m.x, m.y + 16, m.z + 1] }));
export const BAUXITE_BOXES = MINES.map((m) => m.box);

const TOWERS = [[778, 518, 111], [1042, 506, 97.7], [1150, 516, 173.6]].map(([x, y, z], i) => ({ id: `tower${i}`, x, y, z }));
const at = ({ x, y, z }, dz) => ({ x, y, z: z + dz });
const TOP = 27.7;
const FOOT = 12.1;

export default {
  name: "Eastern bauxite outposts",
  P: 98,
  pads: [],
  pieces: [
    ...MINES.flatMap(({ id, x, y, z, box }) => [
      { id, part: "miner2", x, y, z, yaw: 0, force: true },
      { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
    ]),
    ...TOWERS.map((t) => ({ ...t, part: "tower", flatZ: t.z, yaw: 0, force: true })),
  ],
  belts: MINES.map(({ id, belt }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: belt, mode: "curve" })),
  wires: [
    // From the south line (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 515, z: 118 }, b: at(TOWERS[0], FOOT) },
    ...TOWERS.slice(1).map((t, i) => ({ id: `span${i}`, a: at(TOWERS[i], TOP), b: at(t, TOP) })),
    ...MINES.map(({ id }, i) => ({ id: `${id}Miner`, a: at(TOWERS[i + 1], FOOT), b: id, rb: 3 })),
  ],
};
