// The summit's sulfur: the normal node under the floor of the summit works (specs/summit-works.mjs). Its Mk.3 miner stands
// in the aisle between two rows of boxes and fills one with 240 Sulfur a minute, for the nuclear works' acid.
const P = 162;
const NODE = { x: 920.7, y: 31.6, z: 163.5 };
const held = { yaw: -90, force: true };
export const SULFUR_MINED = [NODE.x + 17, NODE.y, P];

export default {
  name: "Summit sulfur",
  P,
  pads: [],
  pieces: [
    { id: "miner", part: "miner3", ...NODE, ...held },
    { id: "mined", part: "box", x: SULFUR_MINED[0], y: SULFUR_MINED[1], flatZ: P, ...held },
  ],
  belts: [{ id: "toMined", from: "miner.Output0", to: "mined.Input0", query: "Conveyor Belt Mk.3", mode: "curve" }],
  // From the pole between the summit works' boxes.
  wires: [{ id: "wMiner", a: { x: 918.3, y: 12.3, z: 169 }, b: "miner", rb: 3 }],
};
