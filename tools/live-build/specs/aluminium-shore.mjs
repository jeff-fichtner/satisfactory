// The shore works, east of the southern aluminium works' foundries: four more makers of Aluminum Ingot, on the scrap the
// three aluminium lines leave over, and four of the Aluminum Casing the Radio Control Units take. The hauler
// (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow, ALUMINUM_INGOT } from "../kit.mjs";
import { CASING } from "./aluminium-works.mjs";

const P = 101;
const INGOTS_AT = { part: "foundry", x0: 698, row: 1076, P };
const CASINGS_AT = { part: "constructor", x0: 702, row: 1018, P };
const ingots = boxFedRow([10, 11, 12, 13].map((i) => ({ id: `ingot${i}`, ...ALUMINUM_INGOT })), INGOTS_AT);
const casings = boxFedRow([6, 7, 8, 9].map((i) => ({ id: `casing${i}`, ...CASING })), CASINGS_AT);

export const ROWS = [[ingots, INGOTS_AT], [casings, CASINGS_AT]];

export default {
  name: "Shore works",
  P,
  pads: [
    { id: "ingots", t: 4, P, cells: cells(694, 1050, 6, 6), force: true },
    { id: "casings", t: 4, P, cells: cells(700, 1002, 5, 5), force: true },
  ],
  // The shore may come through the floor, so the poles stand at exact points.
  pieces: [...ingots.pieces, ...casings.pieces].map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: [...ingots.belts, ...casings.belts],
  wires: [
    // From the southern aluminium works' pole on the shore.
    { id: "feed", a: { x: 700, y: 1040, z: 112 }, b: "ingot10_pole" },
    { id: "toCasings", a: "ingot10_pole", b: "casing6_pole" },
    ...ingots.wires,
    ...casings.wires,
  ],
};
