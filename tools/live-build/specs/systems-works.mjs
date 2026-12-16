// The systems works, east of the logic works on both sides of the east power line: to the north makers of
// Radio Control Unit and Computer, to the south assemblers for AI Limiters and for the elevator's
// Assembly Director System. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { COMPUTER } from "./engine-hall.mjs";
import { RADIO } from "./logic-works.mjs";

const MAKERS_AT = { part: "manufacturer", x0: 890, row: -220, P: 139 };
const PARTS_AT = { part: "assembler", x0: 888, row: -104, P: 138 };
export const LIMITER = { recipe: "AI Limiter", most: 40, parts: [["Copper Sheet", 50, 150], ["Quickwire", 200, 500, "Conveyor Belt Mk.2"]] };
export const DIRECTOR = { recipe: "Assembly Director System", most: 40, parts: [["Adaptive Control Unit", 4, 8], ["Supercomputer", 2, 4]] };

const makers = boxFedRow([
  { id: "radio1", ...RADIO },
  { id: "radio2", ...RADIO },
  { id: "computer3", ...COMPUTER },
  { id: "computer4", ...COMPUTER },
], MAKERS_AT);
const parts = boxFedRow([
  { id: "limiter1", ...LIMITER },
  { id: "limiter2", ...LIMITER },
  { id: "director1", ...DIRECTOR },
  { id: "director2", ...DIRECTOR },
], PARTS_AT);

export const ROWS = [[makers, MAKERS_AT], [parts, PARTS_AT]];

export default {
  name: "Systems works",
  P: MAKERS_AT.P,
  pads: [
    { id: "makers", t: 4, P: MAKERS_AT.P, cells: cells(884, -250, 10, 7), force: true },
    { id: "parts", t: 4, P: PARTS_AT.P, cells: cells(884, -136, 8, 7), force: true },
  ],
  pieces: [...makers.pieces, ...parts.pieces],
  belts: [...makers.belts, ...parts.belts],
  wires: [
    // From the logic works' last pole (specs/logic-works.mjs) and the east line's pole t5 (specs/east-line.mjs).
    { id: "feedParts", a: { x: 858.3, y: -159.7, z: 145 }, b: "limiter1_pole" },
    { id: "feedMakers", a: { x: 925, y: -157, z: 140.7 }, b: "radio1_pole" },
    ...makers.wires,
    ...parts.wires,
  ],
};
