// The coal outposts in the basin beside the east steel works: two Mk.3 miners that each fill a box. The
// hauler (haul.mjs) brings the pure node's 480 coal a minute to the beam works (specs/beam-works.mjs)
// and the normal node's 240 to the pipe works (specs/pipe-works.mjs).
const P = 94.1;
const LOW = 82.6;
export const PURE_BOX = [1388.1, -223.5, P];
export const NORMAL_BOX = [1264.6, -248.2, LOW];

export default {
  name: "Coal outposts",
  P,
  pads: [],
  pieces: [
    { id: "miner", part: "miner3", x: 1388.1, y: -239.5, z: P, yaw: 0, force: true },
    { id: "coal", part: "box", x: PURE_BOX[0], y: PURE_BOX[1], yaw: 0, flatZ: P, force: true },
    { id: "lowMiner", part: "miner3", x: 1280.6, y: -248.2, z: LOW, yaw: 90, force: true },
    { id: "lowCoal", part: "box", x: NORMAL_BOX[0], y: NORMAL_BOX[1], z: LOW, yaw: 90, flatZ: LOW, force: true },
  ],
  belts: [
    { id: "toBox", from: "miner.Output0", to: "coal.Input0", query: "Conveyor Belt Mk.4", mode: "curve" },
    { id: "toLowBox", from: "lowMiner.Output0", to: "lowCoal.Input0", query: "Conveyor Belt Mk.3", mode: "curve" },
  ],
  // From the east steel works' poles pa4 and pa0 (specs/east-steel.mjs).
  wires: [
    { id: "feed", a: { x: 1335, y: -203.5, z: 103 }, b: "miner" },
    { id: "lowFeed", a: { x: 1263, y: -203.5, z: 103 }, b: "lowMiner" },
  ],
};
