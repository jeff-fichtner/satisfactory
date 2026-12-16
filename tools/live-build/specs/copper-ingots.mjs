// Copper Ingots for the Alclad makers: a Mk.2 miner on the impure node south-west of the basin fills a box with 60 ore
// a minute, and two smelters at the east end of the nitrogen works' Heat Sink makers turn them into ingots. The hauler
// (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 102;
const NODE = { x: -716.7, y: 1065.1, z: 84.7 };
const PLACE = { part: "smelter", x0: 1034, row: 1135, P };
const row = boxFedRow([2, 3].map((i) => ({ id: `copper${i}`, recipe: "Copper Ingot", most: 300, parts: [["Copper Ore", 60, 200]] })), PLACE);

export const MINED = [NODE.x, NODE.y + 16, NODE.z + 1];
export const ROWS = [[row, PLACE]];

export default {
  name: "Copper ingots",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1032, 1108, 3, 6), force: true }],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: 0, force: true },
    { id: "mined", part: "box", x: MINED[0], y: MINED[1], z: MINED[2], yaw: 0, flatZ: MINED[2], force: true },
    ...row.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  ],
  belts: [{ id: "toMined", from: "miner.Output0", to: "mined.Input0", mode: "curve" }, ...row.belts],
  wires: [
    // From the power line that passes the node.
    { id: "wMiner", a: { x: -690, y: 1070, z: 94.5 }, b: "miner", rb: 3 },
    // From the last pole of the Heat Sink makers (specs/nitrogen-works.mjs).
    { id: "feed", a: { x: 1022.3, y: 1135.3, z: 109 }, b: "copper2_pole" },
    ...row.wires,
  ],
};
