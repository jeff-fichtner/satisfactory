// The unit works, on the flat ground south-east of the electronics row: three makers of Supercomputer, five assemblers for Automated Wiring, and behind them twelve constructors that
// make Cable from the wire works' stock. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { SUPER } from "./rocket-works.mjs";
import { WIRING } from "./electronics.mjs";

const P = 137;
const UNITS_AT = { part: "manufacturer", x0: 754, row: 40, P };
const WIRING_AT = { part: "assembler", x0: 811, row: 38, P };
export const CABLE = { recipe: "Cable", most: 60, parts: [["Wire", 150, 450]] };
const CABLE_AT = { part: "constructor", x0: 749, row: 86, P };
const units = boxFedRow([5, 6, 7].map((i) => ({ id: `super${i}`, ...SUPER })), UNITS_AT);
const wiring = boxFedRow([5, 6, 7, 8, 9].map((i) => ({ id: `wiring${i}`, ...WIRING })), WIRING_AT);
const cable = boxFedRow(Array.from({ length: 12 }, (_, i) => ({ id: `cable${i + 3}`, ...CABLE })), CABLE_AT);

export const ROWS = [[units, UNITS_AT], [wiring, WIRING_AT], [cable, CABLE_AT]];

const all = (key) => ROWS.flatMap(([row]) => row[key]);

export default {
  name: "Unit works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(748, 10, 15, 13), force: true }],
  // Rock comes through the floor here and there, so the poles stand at exact points.
  pieces: all("pieces").map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: all("belts"),
  wires: [
    // From the electronics row's last pole (specs/electronics.mjs).
    { id: "feed", a: { x: 802.3, y: -34.7, z: 141 }, b: "super5_pole" },
    { id: "toWiring", a: "super7_pole", b: "wiring5_pole" },
    { id: "toCable", a: "super7_pole", b: "cable3_pole" },
    ...all("wires"),
  ],
};
