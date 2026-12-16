// The silica works, south of the systems works: three makers for the raw quartz the quartz outpost's own two
// leave over (75 a minute), 112 Silica a minute. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 138;
export const PLACE = { part: "constructor", x0: 887, row: -60, P };
export const SILICA = { recipe: "Silica", most: 800, parts: [["Raw Quartz", 60, 180]] };
export const ROW = boxFedRow([1, 2, 3].map((i) => ({ id: `silica${i}`, ...SILICA })), PLACE);

export default {
  name: "Silica works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(884, -80, 5, 6), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    // From the systems works' second assembler pole (specs/systems-works.mjs).
    { id: "feed", a: { x: 918.3, y: -103.7, z: 145 }, b: "silica1_pole" },
    ...ROW.wires,
  ],
};
