// The southern sheet works, on the sand north of the nuclear works. Two Mk.2 miners on normal copper nodes, one beside
// the floor and one at the foot of the far southern caterium mine's tower, each fill a box with 120 ore a minute, which
// haul.mjs brings to eight smelters and sixteen makers of Copper Sheet (kit.mjs, smeltery): 120 sheets a minute, half
// into each box, for the Heat Sinks.
import { cells, smeltery } from "../kit.mjs";

const P = 129;
const X0 = 654;
const ORE_Y = 808;
const NEAR = { x: 580.3, y: 823, z: 118 };
const FAR = { x: 1081.2, y: 1522.8, z: 33.9 };
const sheets = { recipe: "Copper Sheet", rate: 7.5 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 240, ingot: "Copper Ingot", south: sheets, north: sheets });
const boxAt = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

export const MINED = [NEAR, FAR].map(({ x, y, z }) => [x, y - 16, z + 1]);
export const ORE_BOX = [X0 - 14, ORE_Y, P];
export const SHEET_BOXES = [boxAt("boxN"), boxAt("boxS")];

export default {
  name: "Southern sheet works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(X0 - 22, ORE_Y - 30, 13, 9), force: true }],
  pieces: [
    ...[NEAR, FAR].flatMap((node, i) => [
      { id: `miner${i}`, part: "miner2", ...node, yaw: 180, force: true },
      { id: `mined${i}`, part: "box", x: MINED[i][0], y: MINED[i][1], z: MINED[i][2], yaw: 180, flatZ: MINED[i][2], force: true },
    ]),
    { id: "ore", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: P, force: true },
    ...works.pieces,
  ],
  belts: [
    ...[0, 1].map((i) => ({ id: `toMined${i}`, from: `miner${i}.Output0`, to: `mined${i}.Input0`, query: "Conveyor Belt Mk.2", mode: "curve" })),
    { id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: "Conveyor Belt Mk.3" },
    ...works.belts,
  ],
  wires: [
    // From the south line's pole east of the floor (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 828, z: 133.7 }, b: "npb3" },
    { id: "wNear", a: "spa0", b: "miner0", rb: 3 },
    // From the foot of the caterium mine's tower (specs/caterium-far.mjs).
    { id: "wFar", a: { x: 1082, y: 1534, z: 54.1 }, b: "miner1", rb: 3 },
    ...works.wires,
  ],
};
