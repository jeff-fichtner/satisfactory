// The plate row, north of the second fuel works: box-fed assemblers that make Reinforced Iron Plate from
// Iron Plates and wire. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { STITCHED } from "./frame-row.mjs";

const P = 133;
export const PLACE = { part: "assembler", x0: 598, row: -228, P };

export const ROW = boxFedRow([
  { id: "plate4", ...STITCHED },
  { id: "plate5", ...STITCHED },
  { id: "plate6", ...STITCHED },
  { id: "plate7", ...STITCHED },
], PLACE);

export default {
  name: "Plate row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(596, -260, 6, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  // From the second fuel works' hub pole (specs/fuel-north.mjs).
  wires: [{ id: "feed", a: { x: 545, y: -149.5, z: 139 }, b: "plate4_pole" }, ...ROW.wires],
};
