// The western coal outposts, on two pure nodes beyond the plateau: two Mk.3 miners that each fill a box
// with 480 coal a minute for the steel mill (specs/steel-mill.mjs), and their power line from the north
// line's pole n17 (specs/north-line.mjs).
const held = { force: true };

// No ground height can be read this far from a player, so the poles' heights are read off pictures.
const line = [
  [-589, 39, 232],
  [-648, -29, 225],
  [-707, -96, 215],
  [-766, -163, 200],
  [-825, -231, 190],
  [-884, -298, 180],
  [-943, -366, 172],
  [-1002, -433, 168],
  [-1060, -500, 164],
].map(([x, y, z], i) => ({ id: `w${i}`, part: "poleAt", x, y, z }));

const outposts = [
  { id: "east", node: [-1076.4, -523.8, 161.9] },
  { id: "west", node: [-1136.2, -504.5, 162.7] },
].map(({ id, node: [x, y, z] }) => ({ id, x, y, z, box: [x, Math.round((y + 16) * 10) / 10, z + 1] }));

export const COAL_BOXES = outposts.map((o) => o.box);

export default {
  name: "Western coal outposts",
  P: 163,
  pads: [],
  pieces: [
    ...line,
    ...outposts.flatMap(({ id, x, y, z, box }) => [
      { id: `${id}Miner`, part: "miner3", x, y, z, yaw: 0, ...held },
      { id: `${id}Coal`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], ...held },
    ]),
  ],
  belts: outposts.map(({ id }) => ({ id: `${id}ToBox`, from: `${id}Miner.Output0`, to: `${id}Coal.Input0`, query: "Conveyor Belt Mk.4", mode: "curve" })),
  wires: [
    { id: "start", a: { x: -530, y: 106, z: 240 }, b: "w0" },
    ...line.slice(1).map((p, i) => ({ id: `lw${i + 1}`, a: `w${i}`, b: p.id })),
    ...outposts.map(({ id }) => ({ id: `${id}Power`, a: `w${line.length - 1}`, b: `${id}Miner` })),
  ],
};
