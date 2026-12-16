// The northern board works, on the sand north of the northern quickwire works: seven makers of Circuit Board, 61 a
// minute together, for the Connectors and Computers. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { BOARD } from "./electronics.mjs";

const P = 104;
const BOARDS_AT = { part: "assembler", x0: 1196, row: 950, P };
const boards = boxFedRow([28, 29, 30, 31, 32, 33, 34].map((i) => ({ id: `board${i}`, ...BOARD })), BOARDS_AT);

export const ROWS = [[boards, BOARDS_AT]];

export default {
  name: "Northern board works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1192, 923, 12, 6), force: true }],
  // Sand comes near the floor's top, so the poles stand at exact points.
  pieces: boards.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: boards.belts,
  wires: [
    // From the last pole on the quickwire works' north side (specs/quickwire-north.mjs).
    { id: "feed", a: { x: 1293, y: 1005, z: 111 }, b: "board34_pole" },
    ...boards.wires,
  ],
};
