// The far copper mine, on the pure node by the eastern shore: a Mk.3 miner fills one box with 780 ore a minute for the upper
// powder works (specs/powder-upper.mjs). Three power towers bring its line from the eastern SAM mine.
const P = -13;
const NODE = { x: 2255.04, y: 557.73, z: -13.04 };
export const MINED = [NODE.x, NODE.y + 16, P];

const at = ({ x, y, z }, dz) => ({ x, y, z: z + dz });
const TOP = 27.7;
const FOOT = 12.1;
// From the last tower of the SAM works' line (specs/sam-works.mjs).
const FROM = { x: 1612, y: 690, z: 98 };
const TOWERS = [[1861, 760, 11.4], [2058, 600, -15], [2240, 575, -14]].map(([x, y, z], i) => ({ id: `tower${i}`, x, y, z }));

export default {
  name: "Far copper",
  P,
  pads: [],
  pieces: [
    { id: "miner", part: "miner3", ...NODE, yaw: 0, clock: 162, shards: true, force: true },
    { id: "mined", part: "box", x: MINED[0], y: MINED[1], z: P, yaw: 0, flatZ: P, force: true },
    ...TOWERS.map((t) => ({ ...t, part: "tower", flatZ: t.z, yaw: 0, force: true })),
  ],
  belts: [{ id: "toMined", from: "miner.Output0", to: "mined.Input0", query: "Conveyor Belt Mk.5", mode: "curve" }],
  wires: [
    ...TOWERS.map((t, i) => ({ id: `span${i}`, a: at(i ? TOWERS[i - 1] : FROM, TOP), b: at(t, TOP) })),
    { id: "wMiner", a: at(TOWERS[2], FOOT), b: "miner", rb: 3 },
  ],
};
