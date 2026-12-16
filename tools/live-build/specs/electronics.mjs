// The electronics row, on the engine hall's east side: box-fed assemblers for the Circuit Boards and
// Automated Wiring its machines take, and for Cable from a little wire and rubber. The hauler
// (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { HUB } from "./engine-hall.mjs";

const P = 134;
export const PLACE = { part: "assembler", x0: 748, row: -35, P };
export const BOARD = { recipe: "Circuit Board", alternate: "Caterium Circuit Board", most: 20, parts: [["Quickwire", 90, 270], ["Plastic", 30, 90]] };
export const WIRING = { recipe: "Automated Wiring", most: 60, parts: [["Stator", 3, 9], ["Cable", 100, 250]] };
export const INSULATED = { recipe: "Cable", alternate: "Insulated Cable", most: 60, parts: [["Wire", 100, 300], ["Rubber", 70, 200]] };

export const ROW = boxFedRow([
  { id: "board1", ...BOARD },
  { id: "board2", ...BOARD },
  { id: "wiring1", ...WIRING },
  { id: "wiring2", ...WIRING },
  { id: "cable1", ...INSULATED },
  { id: "cable2", ...INSULATED },
], PLACE);

export default {
  name: "Electronics row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(744, -62, 9, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    { id: "feed", a: HUB, b: "board1_pole" },
    ...ROW.wires,
  ],
};
