// The eastern quartz outpost, beside the power line to the eastern caterium (specs/caterium-east.mjs): a Mk.3
// miner on each of one pure and two normal nodes fills a box, 960 raw quartz a minute in all, which
// haul.mjs brings to the silica makers.
const LINE = { e3: { x: 1890, y: -120, z: 101.7 }, e4: { x: 1965, y: -152, z: 101.1 } };
const MINERS = [
  { id: "pure", x: 1939.8, y: -54.7, z: 102.6, from: LINE.e3 },
  { id: "west", x: 1901, y: -172.8, z: 94.6, from: LINE.e3 },
  { id: "east", x: 1966.7, y: -139.6, z: 94, from: LINE.e4 },
].map((m) => ({ ...m, box: [m.x, m.y + 16, m.z + 1] }));
export const QUARTZ_BOXES = MINERS.map((m) => m.box);

export default {
  name: "Eastern quartz",
  P: 95,
  pads: [],
  pieces: MINERS.flatMap(({ id, x, y, z, box }) => [
    { id, part: "miner3", x, y, z, yaw: 0, force: true },
    { id: `${id}Box`, part: "box", x: box[0], y: box[1], z: box[2], yaw: 0, flatZ: box[2], force: true },
  ]),
  belts: MINERS.map(({ id }) => ({ id: `${id}Ore`, from: `${id}.Output0`, to: `${id}Box.Input0`, query: "Conveyor Belt Mk.4", mode: "curve" })),
  wires: MINERS.map(({ id, from }) => ({ id: `w_${id}`, a: from, b: id, rb: 3 })),
};
