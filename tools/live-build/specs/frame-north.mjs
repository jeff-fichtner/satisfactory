// The second frame row, over the lake west of the north works: box-fed assemblers for Modular Frame, and
// one for the Reinforced Iron Plate they take. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { FRAME, STITCHED } from "./frame-row.mjs";

const P = 132;
export const PLACE = { part: "assembler", x0: 444, row: -236, P };

export const ROW = boxFedRow([
  { id: "plate8", ...STITCHED },
  { id: "frame9", ...FRAME },
  { id: "frame10", ...FRAME },
  { id: "frame11", ...FRAME },
  { id: "frame12", ...FRAME },
  { id: "frame13", ...FRAME },
], PLACE);

export default {
  name: "Frame row north",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(442, -264, 9, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  // From the last pole of the north works' motor row (specs/north-works.mjs).
  wires: [{ id: "feed", a: { x: 589.6, y: -236, z: 139 }, b: "frame12_pole" }, ...ROW.wires],
};
