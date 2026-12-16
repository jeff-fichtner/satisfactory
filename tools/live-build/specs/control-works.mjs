// The control works, north of the engine hall between it and the second fuel works: a maker of
// Crystal Oscillator and two of Radio Control Unit, with a row of assemblers on its west side for
// the Automated Wiring, Stators and Circuit Boards they take. The hauler (haul.mjs) reads what each
// one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { OSCILLATOR, RADIO } from "./logic-works.mjs";
import { BOARD, WIRING } from "./electronics.mjs";
import { STATOR } from "./parts-row.mjs";

const P = 133;
const PARTS_AT = { part: "assembler", x0: 598, row: -172, P };
const MAKERS_AT = { part: "manufacturer", x0: 650, row: -164, P };

const parts = boxFedRow([
  { id: "wiring3", ...WIRING },
  { id: "wiring4", ...WIRING },
  { id: "stator4", ...STATOR },
  { id: "board3", ...BOARD },
], PARTS_AT);
const makers = boxFedRow([
  { id: "oscillator4", ...OSCILLATOR },
  { id: "radio8", ...RADIO },
  { id: "radio9", ...RADIO },
], MAKERS_AT);

export const ROWS = [[makers, MAKERS_AT], [parts, PARTS_AT]];

export default {
  name: "Control works",
  P,
  pads: [
    { id: "parts", t: 4, P, cells: cells(596, -204, 6, 7), force: true },
    { id: "makers", t: 4, P, cells: cells(644, -194, 8, 7), force: true },
  ],
  pieces: [...parts.pieces, ...makers.pieces],
  belts: [...parts.belts, ...makers.belts],
  wires: [
    // From the second fuel works' pole between its generators (specs/fuel-north.mjs).
    { id: "feed", a: { x: 566.5, y: -183.7, z: 139 }, b: "wiring3_pole" },
    { id: "rows", a: "stator4_pole", b: "oscillator4_pole" },
    ...parts.wires,
    ...makers.wires,
  ],
};
