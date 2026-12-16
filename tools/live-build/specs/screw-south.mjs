// The southern screw works, on the sand south of the southern sheet works: twelve makers of Screws, 480 a minute.
// The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { SCREWS } from "./screw-row.mjs";

const P = 129;
const PLACE = { part: "constructor", x0: 632, row: 882, P };
const row = boxFedRow(Array.from({ length: 12 }, (_, i) => ({ id: `screws${i}`, ...SCREWS })), PLACE);

export const ROWS = [[row, PLACE]];

export default {
  name: "Southern screw works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(628, 862, 16, 6), force: true }],
  pieces: row.pieces,
  belts: row.belts,
  wires: [
    // From the southern sheet works' last southern pole (specs/sheet-works-south.mjs).
    { id: "feed", a: { x: 713, y: 815, z: 136 }, b: "screws8_pole" },
    ...row.wires,
  ],
};
