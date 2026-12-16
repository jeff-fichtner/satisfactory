// The western heavy works, on the flat shore west of the oil works: two makers of Heavy Modular Frame with four
// assemblers for their Encased Industrial Beams, and nine constructors for their Screws. The hauler (haul.mjs)
// reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { HEAVY } from "./engine-hall.mjs";
import { CASED } from "./beam-works.mjs";
import { SCREWS } from "./screw-row.mjs";

const P = 136;
const HEAVY_AT = { part: "manufacturer", x0: 414, row: -90, P };
const CASED_AT = { part: "assembler", x0: 452, row: -95, P };
const SCREWS_AT = { part: "constructor", x0: 404, row: -45, P };
const heavy = boxFedRow([5, 6].map((i) => ({ id: `heavy${i}`, ...HEAVY })), HEAVY_AT);
const cased = boxFedRow([1, 2, 3, 4].map((i) => ({ id: `cased${i}`, ...CASED, most: 200 })), CASED_AT);
const screws = boxFedRow(Array.from({ length: 9 }, (_, i) => ({ id: `screws${i}`, ...SCREWS })), SCREWS_AT);

export const ROWS = [[heavy, HEAVY_AT], [cased, CASED_AT], [screws, SCREWS_AT]];

const all = (key) => ROWS.flatMap(([row]) => row[key]);

export default {
  name: "Western heavy works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(402, -123, 12, 13), force: true }],
  // Rock comes through the floor here and there, so the poles stand at exact points.
  pieces: all("pieces").map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: all("belts"),
  wires: [
    // From the north line's pole beside the works (specs/north-line.mjs).
    { id: "feed", a: { x: 381, y: -38, z: 148 }, b: "heavy5_pole" },
    { id: "toCased", a: "heavy5_pole", b: "cased1_pole" },
    { id: "toScrews", a: "cased1_pole", b: "screws4_pole" },
    ...all("wires"),
  ],
};
