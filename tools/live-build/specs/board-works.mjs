// The board works, south of the unit works: two rows of assemblers, six and seven, that make Circuit Boards from
// Quickwire and Plastic. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { BOARD } from "./electronics.mjs";

const P = 137;
const NORTH_AT = { part: "assembler", x0: 736, row: 144, P };
const SOUTH_AT = { part: "assembler", x0: 736, row: 195, P };
const boards = (ids, at) => boxFedRow(ids.map((i) => ({ id: `board${i}`, ...BOARD })), at);
const north = boards([4, 5, 6, 7, 8, 9], NORTH_AT);
const south = boards([10, 11, 12, 13, 14, 15, 16], SOUTH_AT);

export const ROWS = [[north, NORTH_AT], [south, SOUTH_AT]];

export default {
  name: "Board works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: cells(732, 117, 10, 7), force: true },
    { id: "south", t: 4, P, cells: cells(732, 173, 11, 6), force: true },
  ],
  // Rock comes through the southern floor here and there, so its poles stand at exact points.
  pieces: [...north.pieces, ...south.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p))],
  belts: [...north.belts, ...south.belts],
  wires: [
    // From the unit works' first cable pole (specs/unit-works.mjs).
    { id: "feed", a: { x: 754.3, y: 86.3, z: 144 }, b: "board4_pole" },
    { id: "toSouth", a: "board8_pole", b: "board16_pole" },
    ...north.wires,
    ...south.wires,
  ],
};
