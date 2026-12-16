// The matter works, on the flat ground north of the connector works: the Converters tier 9 opens, one for Ficsite
// Ingot from Reanimated SAM and aluminium, 30 a minute, and one for Time Crystal from Diamonds, 6 a minute. North of
// them stand the three makers of Ficsite Trigon that take all the ingots. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 107;
const CONVERTERS_AT = { part: "converter", x0: 866, row: 880, P };
const TRIGONS_AT = { part: "constructor", x0: 866, row: 826, P };
const FICSITE = { recipe: "Ficsite Ingot", alternate: "Ficsite Ingot (Aluminum)", most: 1000, parts: [["Reanimated SAM", 120, 400, "Conveyor Belt Mk.2"], ["Aluminum Ingot", 240, 600, "Conveyor Belt Mk.3"]] };
const TRIGON = { recipe: "Ficsite Trigon", most: 3000, parts: [["Ficsite Ingot", 24, 60]] };
const CRYSTAL = { recipe: "Time Crystal", most: 600, parts: [["Diamonds", 60, 180]] };
const converters = boxFedRow([{ id: "ficsite1", ...FICSITE }, { id: "crystal1", ...CRYSTAL }], CONVERTERS_AT);
const trigons = boxFedRow([1, 2, 3].map((i) => ({ id: `trigon${i}`, ...TRIGON })), TRIGONS_AT);

export const ROWS = [[converters, CONVERTERS_AT], [trigons, TRIGONS_AT]];

export default {
  name: "Matter works",
  P,
  pads: [
    { id: "converters", t: 4, P, cells: cells(860, 850, 5, 7), force: true },
    { id: "trigons", t: 4, P, cells: cells(864, 810, 4, 5), force: true },
  ],
  pieces: [...converters.pieces, ...trigons.pieces],
  belts: [...converters.belts, ...trigons.belts],
  wires: [
    // From the southern silica works' last pole (specs/silica-south.mjs).
    { id: "feed", a: { x: 835.3, y: 874.3, z: 128 }, b: "ficsite1_pole" },
    { id: "toTrigons", a: "ficsite1_pole", b: "trigon1_pole" },
    ...converters.wires,
    ...trigons.wires,
  ],
};
