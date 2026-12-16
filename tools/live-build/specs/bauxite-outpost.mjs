// The bauxite outpost, on the pure node beside the north power line: a Mk.2 miner fills a box with 240
// bauxite a minute, which haul.mjs brings to the aluminium works (specs/aluminium-works.mjs).
const NODE = { x: -593.2, y: 145.9, z: 240 };
export const BAUXITE_BOX = [NODE.x, NODE.y + 16, NODE.z + 1];

export default {
  name: "Bauxite outpost",
  P: BAUXITE_BOX[2],
  pads: [],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: 0, force: true },
    { id: "bauxite", part: "box", x: BAUXITE_BOX[0], y: BAUXITE_BOX[1], z: BAUXITE_BOX[2], yaw: 0, flatZ: BAUXITE_BOX[2], force: true },
  ],
  belts: [{ id: "toBox", from: "miner.Output0", to: "bauxite.Input0", query: "Conveyor Belt Mk.3", mode: "curve" }],
  // From the north line's pole n16 (specs/north-line.mjs).
  wires: [{ id: "feed", a: { x: -536, y: 202, z: 235.8 }, b: "miner" }],
};
