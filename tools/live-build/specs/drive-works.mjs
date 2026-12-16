// The drive works, a storey over the rocket works: two makers each of Adaptive Control Unit and Modular Engine, one of
// Singularity Cell and one of Ballistic Warp Drive, and over the cable row two of Magnetic Field Generator. These are the
// parts of the last elevator phase. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { CONTROL, ENGINE } from "./engine-hall.mjs";

const P = 125;
const MAKERS_AT = { part: "manufacturer", x0: 972, row: 1195, P };
const FIELDS_AT = { part: "assembler", x0: 950, row: 1250, P };
const CELL = {
  recipe: "Singularity Cell", most: 1000,
  parts: [["Nuclear Pasta", 2, 4], ["Dark Matter Crystal", 40, 100], ["Iron Plate", 200, 500, "Conveyor Belt Mk.3"], ["Concrete", 400, 1000, "Conveyor Belt Mk.3"]],
};
const DRIVE = {
  recipe: "Ballistic Warp Drive", most: 200,
  parts: [["Thermal Propulsion Rocket", 2, 4], ["Singularity Cell", 10, 30], ["Superposition Oscillator", 4, 12], ["Dark Matter Crystal", 80, 200]],
};
const FIELD = { recipe: "Magnetic Field Generator", most: 130, parts: [["Versatile Framework", 10, 30], ["Electromagnetic Control Rod", 4, 12]] };
const makers = boxFedRow([
  ...[1, 2].map((i) => ({ id: `control${i}`, ...CONTROL })),
  ...[1, 2].map((i) => ({ id: `engine${i}`, ...ENGINE })),
  { id: "cell", ...CELL },
  { id: "drive", ...DRIVE },
], MAKERS_AT);
const fields = boxFedRow([1, 2].map((i) => ({ id: `field${i}`, ...FIELD })), FIELDS_AT);

export const ROWS = [[makers, MAKERS_AT], [fields, FIELDS_AT]];

export default {
  name: "Drive works",
  P,
  pads: [
    { id: "makers", t: 2, P, cells: cells(958, 1163, 16, 7), force: true },
    { id: "fields", t: 2, P, cells: cells(946, 1221, 4, 6), force: true },
  ],
  pieces: [...makers.pieces, ...fields.pieces],
  belts: [...makers.belts, ...fields.belts],
  wires: [
    // From the first pole of the cable row below (specs/rocket-works.mjs).
    { id: "feed", a: { x: 956.3, y: 1250.3, z: 114 }, b: "field1_pole" },
    { id: "toMakers", a: "field1_pole", b: "control1_pole" },
    ...makers.wires,
    ...fields.wires,
  ],
};
