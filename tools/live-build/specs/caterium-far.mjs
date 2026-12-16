// Two far caterium mines, each a Mk.2 miner on a normal node that fills a box, 120 ore a minute: one in the woods
// north-east of the pipe works, one in the valley south of the rocket works. A pair of power towers joins each to
// the grid. haul.mjs brings the ore to the northern quickwire works (specs/quickwire-north.mjs).
const MINES = [
  { id: "north", x: 1038.5, y: -948.5, z: 126.5, near: { x: 860, y: -884, z: 97 }, far: { x: 1026, y: -936, z: 126 }, feed: { x: 834, y: -885, z: 104 } },
  { id: "south", x: 1096.2, y: 1558, z: 41.8, near: { x: 1032, y: 1256, z: 107 }, far: { x: 1082, y: 1534, z: 42 }, feed: { x: 1020, y: 1224, z: 114 } },
].map((m) => ({ ...m, box: [m.x, m.y + 16, m.z + 1] }));
export const ORE_BOXES = MINES.map((m) => m.box);
const at = ({ x, y, z }, dz) => ({ x, y, z: z + dz });
const TOP = 27.7;
const FOOT = 12.1;

export default {
  name: "Far caterium",
  P: 107,
  pads: [{ id: "tower", t: 4, P: 107, cells: [[1028, 1252], [1036, 1252], [1028, 1260], [1036, 1260]], force: true }],
  pieces: MINES.flatMap(({ id, x, y, z, box, near, far }) => [
    { id, part: "miner2", x, y, z, yaw: 0, force: true },
    { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
    { id: `${id}Near`, part: "tower", ...near, flatZ: near.z, yaw: 0, force: true },
    { id: `${id}Far`, part: "tower", ...far, flatZ: far.z, yaw: 0, force: true },
  ]),
  belts: MINES.map(({ id }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: "Conveyor Belt Mk.2", mode: "curve" })),
  wires: MINES.flatMap(({ id, near, far, feed }) => [
    { id: `${id}Feed`, a: feed, b: at(near, FOOT) },
    { id: `${id}Span`, a: at(near, TOP), b: at(far, TOP) },
    { id: `${id}Miner`, a: at(far, FOOT), b: id, rb: 3 },
  ]),
};
