// The concrete works in the hollow north of the summit works: a Mk.2 miner on the pure limestone node at
// 200% fills a box with 480 a minute, which go to the diamond makers (specs/pasta-works.mjs) first; four makers turn the rest into 200 Concrete a minute by the Fine Concrete recipe. The hauler (haul.mjs)
// reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 106;
const NODE = { x: 1200.8, y: -99.6, z: 104.5 };
const PLACE = { part: "assembler", x0: 1146, row: -62, P };
const row = boxFedRow([1, 2, 3, 4].map((i) => ({
  id: `concrete${i}`, recipe: "Concrete", alternate: "Fine Concrete", most: 500, parts: [["Limestone", 100, 400], ["Silica", 30, 100]],
})), PLACE);

export const MINED = [NODE.x - 16, NODE.y, NODE.z + 1];
export const ROWS = [[row, PLACE]];

export default {
  name: "Hollow concrete works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1144, -90, 6, 7), force: true }],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: 90, clock: 200, shards: true, force: true },
    { id: "mined", part: "box", x: MINED[0], y: MINED[1], z: MINED[2], yaw: 90, flatZ: MINED[2], force: true },
    { id: "between", part: "poleAt", x: 1130, y: -122, z: 128.5 },
    ...row.pieces,
  ],
  belts: [{ id: "toMined", from: "miner.Output0", to: "mined.Input0", query: "Conveyor Belt Mk.4", mode: "curve" }, ...row.belts],
  wires: [
    // From the caterium outpost's northern pole (specs/caterium-outpost.mjs).
    { id: "feed", a: { x: 1122.4, y: -181.5, z: 147.5 }, b: "between" },
    { id: "down", a: "between", b: "concrete1_pole" },
    ...row.wires,
    { id: "wMiner", a: "concrete3_pole", b: "miner", rb: 3 },
  ],
};
