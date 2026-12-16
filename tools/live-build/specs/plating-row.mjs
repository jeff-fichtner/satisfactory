// The plating row, over the lake south of the second frame row: box-fed assemblers for Rotors from copper
// and the Smart Plating that takes them. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { ROTOR } from "./north-works.mjs";
import { SMART } from "./parts-row.mjs";

const P = 132;
export const PLACE = { part: "assembler", x0: 444, row: -180, P };

export const ROW = boxFedRow([
  { id: "rotor3", ...ROTOR },
  { id: "rotor4", ...ROTOR },
  { id: "smart4", ...SMART },
  { id: "smart5", ...SMART },
], PLACE);

export default {
  name: "Plating row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(442, -208, 6, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  // From the first pole of the second frame row (specs/frame-north.mjs).
  wires: [{ id: "feed", a: { x: 450.3, y: -236, z: 139 }, b: "rotor3_pole" }, ...ROW.wires],
};
