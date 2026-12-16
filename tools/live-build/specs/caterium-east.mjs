// The eastern caterium outpost, in the cave at the foot of the cliffs east of the wire works: a Mk.3
// miner on the pure node and Mk.2 miners on two normal ones each fill a box, 720 caterium ore a minute in all.
// haul.mjs brings the ore to the quickwire works (specs/quickwire-works.mjs, quickwire-north.mjs).
const miners = [
  { id: "pure", x: 2081.41, y: -239.83, z: 5.9, yaw: 0, part: "miner3", belt: "Conveyor Belt Mk.4" },
  { id: "west", x: 2080.12, y: -163.81, z: -0.6, yaw: 0 },
  { id: "east", x: 2118.4, y: -188.17, z: -0.3, yaw: 180 },
].map((m) => ({ part: "miner2", belt: "Conveyor Belt Mk.3", ...m, box: [m.x, m.y + (m.yaw ? -16 : 16), m.z + 1] }));
export const CATERIUM_BOXES = miners.map((m) => m.box);

// The last pole stands at the foot of the cliff, its line straight down the face.
const poles = [[1674, -25, 163.4], [1743, -55, 113.4], [1811, -85, 103.8], [1890, -120, 94.7], [1965, -152, 94.1], [2003, -165, 93.3], [2035, -168, 4]].map(([x, y, z], i) => ({ id: `e${i}`, part: "poleAt", x, y, z }));

export default {
  name: "Caterium east",
  P: 1,
  pads: [],
  pieces: [
    ...poles,
    ...miners.flatMap(({ id, part, x, y, z, yaw, box }) => [
      { id, part, x, y, z, yaw, force: true },
      { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw, flatZ: box[2], force: true },
    ]),
  ],
  belts: miners.map(({ id, belt }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: belt, mode: "curve" })),
  wires: [
    // From the wire works' easternmost pole (specs/wire-works.mjs).
    { id: "feed", a: { x: 1597, y: 1, z: 158.5 }, b: "e0" },
    ...poles.slice(1).map((p, i) => ({ id: `l${i + 1}`, a: `e${i}`, b: p.id })),
    ...miners.map(({ id }) => ({ id: `w_${id}`, a: poles.at(-1).id, b: id, rb: 3 })),
  ],
};
