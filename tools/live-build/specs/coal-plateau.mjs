// Two coal outposts on the plateau west of the basin: a Mk.3 miner on each of two normal nodes fills a box with
// 240 coal a minute, which haul.mjs brings to the aluminium works.
const OUTPOSTS = [
  // From the geysers' pole nearest it (specs/geysers.mjs).
  { id: "south", x: 576.2, y: 454.6, z: 249, from: { x: 485, y: 452, z: 247.7 } },
  // From the pole on the plateau's edge south of it.
  { id: "north", x: 330.2, y: 0.7, z: 230.8, from: { x: 340, y: 50, z: 248 } },
].map((o) => ({ ...o, box: [o.x, o.y + 16, o.z + 1] }));
export const COAL_BOXES = OUTPOSTS.map((o) => o.box);

export default {
  name: "Plateau coal",
  P: 231,
  pads: [],
  pieces: OUTPOSTS.flatMap(({ id, x, y, z, box }) => [
    { id, part: "miner3", x, y, z, yaw: 0, force: true },
    { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
  ]),
  belts: OUTPOSTS.map(({ id }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: "Conveyor Belt Mk.3", mode: "curve" })),
  wires: OUTPOSTS.map(({ id, from }) => ({ id: `w_${id}`, a: from, b: id, rb: 3 })),
};
