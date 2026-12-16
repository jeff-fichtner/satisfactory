// The frame row, north of the electronics row and 3 m above it on the rise there: box-fed assemblers for
// Modular Frame, and for the Reinforced Iron Plate it takes. The hauler (haul.mjs) reads what each
// one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { HUB } from "./engine-hall.mjs";

const P = 137;
export const PLACE = { part: "assembler", x0: 746, row: -86, P };
export const FRAME = { recipe: "Modular Frame", alternate: "Steeled Frame", parts: [["Reinforced Iron Plate", 4, 12], ["Steel Pipe", 20, 60]] };
export const STITCHED = { recipe: "Reinforced Iron Plate", alternate: "Stitched Iron Plate", parts: [["Iron Plate", 40, 120], ["Wire", 80, 240]] };

export const ROW = boxFedRow([
  { id: "plate2", ...STITCHED },
  { id: "plate3", ...STITCHED },
  { id: "frame5", ...FRAME },
  { id: "frame6", ...FRAME },
  { id: "frame7", ...FRAME },
  { id: "frame8", ...FRAME },
], PLACE);

export default {
  name: "Frame row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(744, -118, 9, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  // From the pole between the electronics row's Cable maker and the edge (specs/electronics.mjs).
  wires: [{ id: "feed", a: { x: 802.3, y: -35, z: HUB.z }, b: "frame7_pole" }, ...ROW.wires],
};
