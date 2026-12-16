// Two bauxite outposts on the plateau west of the basin: a Mk.2 miner on each of two normal nodes fills a box
// with 120 bauxite a minute, which haul.mjs brings to the aluminium works (specs/aluminium-south.mjs).
const OUTPOSTS = [
  // From the geysers' pole nearest it (specs/geysers.mjs).
  { id: "south", x: 394.8, y: 521.2, z: 236, from: { x: 458, y: 510, z: 248.3 } },
  // From the north line's pole n23 (specs/north-line.mjs).
  { id: "north", x: 25.7, y: 98.3, z: 240, from: { x: -12, y: 21, z: 254.1 } },
].map((o) => ({ ...o, box: [o.x, o.y + 16, o.z + 1] }));
export const BAUXITE_BOXES = OUTPOSTS.map((o) => o.box);

export default {
  name: "Plateau bauxite",
  P: 237,
  pads: [],
  pieces: OUTPOSTS.flatMap(({ id, x, y, z, box }) => [
    { id, part: "miner2", x, y, z, yaw: 0, force: true },
    { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
  ]),
  belts: OUTPOSTS.map(({ id }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: "Conveyor Belt Mk.2", mode: "curve" })),
  wires: OUTPOSTS.map(({ id, from }) => ({ id: `w_${id}`, a: from, b: id, rb: 3 })),
};
