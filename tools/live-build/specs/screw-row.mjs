// The screw row on the engine hall's west side: box-fed constructors for the Screws the Heavy Modular
// Frames take. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 134;
export const PLACE = { part: "constructor", x0: 634, row: -70, P };
export const SCREWS = { recipe: "Screws", most: 600, parts: [["Iron Rod", 20, 60]] };

export const ROW = boxFedRow([{ id: "screw1", ...SCREWS }, { id: "screw2", ...SCREWS }, { id: "screw3", ...SCREWS }], PLACE);

export default {
  name: "Screw row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(632, -86, 4, 5), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    // From the east line's pole t1 (specs/east-line.mjs).
    { id: "feed", a: { x: 610, y: -115, z: 137 }, b: "screw1_pole" },
    ...ROW.wires,
  ],
};
