// The southern unit works, on two terraces below the quickwire works: on the upper one six makers of Automated
// Wiring and ten of Cable, on the lower one three of Turbo Motor and six of Computer. The hauler
// (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { COMPUTER } from "./engine-hall.mjs";
import { TURBO } from "./connector-works.mjs";
import { WIRING } from "./electronics.mjs";
import { CABLE } from "./unit-works.mjs";

const UPPER = 90;
const LOWER = 80;
const WIRING_AT = { part: "assembler", x0: 704, row: 1222, P: UPPER };
const CABLE_AT = { part: "constructor", x0: 788, row: 1210, P: UPPER };
const UNITS_AT = { part: "manufacturer", x0: 704, row: 1278, P: LOWER };
const wiring = boxFedRow(Array.from({ length: 6 }, (_, i) => ({ id: `wiring${i + 10}`, ...WIRING })), WIRING_AT);
const cable = boxFedRow(Array.from({ length: 10 }, (_, i) => ({ id: `cable${i + 15}`, ...CABLE })), CABLE_AT);
const units = boxFedRow([...[3, 4].map((i) => ({ id: `turbo${i}`, ...TURBO })), ...[5, 6, 7].map((i) => ({ id: `computer${i}`, ...COMPUTER })), { id: "turbo5", ...TURBO }, ...[12, 13, 14].map((i) => ({ id: `computer${i}`, ...COMPUTER }))], UNITS_AT);

export const ROWS = [[units, UNITS_AT], [wiring, WIRING_AT], [cable, CABLE_AT]];

const all = (key) => ROWS.flatMap(([row]) => row[key]);

export default {
  name: "Southern unit works",
  P: UPPER,
  pads: [
    { id: "wiring", t: 4, P: UPPER, cells: cells(700, 1195, 10, 6), force: true },
    { id: "cable", t: 4, P: UPPER, cells: cells(780, 1195, 13, 5), force: true },
    { id: "units", t: 4, P: LOWER, cells: cells(697, 1247, 13, 7), force: true },
    { id: "unitsEast", t: 4, P: LOWER, cells: cells(801, 1247, 9, 7), force: true },
  ],
  // Rock comes through the lower floor's east end, so the poles stand at exact points.
  pieces: all("pieces").map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: all("belts"),
  wires: [
    // From the two free poles on the quickwire works' south side (specs/quickwire-works.mjs).
    { id: "toCable", a: { x: 849, y: 1147, z: 109 }, b: "cable15_pole" },
    { id: "toWiring", a: { x: 785, y: 1147, z: 109 }, b: "wiring14_pole" },
    { id: "toUnits", a: "wiring10_pole", b: "turbo3_pole" },
    ...all("wires"),
  ],
};
