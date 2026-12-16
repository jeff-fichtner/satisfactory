// The summit works, on the flat top of the rock east of the unit works: four makers of the elevator's Assembly
// Director System with two of Control Rods and a third maker of AI Limiters, and behind
// them three more makers of AI Limiters and two of Assembly Director System, beside the box that holds the
// Supercomputers bought in the AWESOME Shop. North of them six constructors make Quartz Crystal for the logic
// works' oscillators. The hauler (haul.mjs) reads what each
// one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { LIMITER, DIRECTOR } from "./systems-works.mjs";

const P = 162;
const FRONT_AT = { part: "assembler", x0: 912, row: 12, P };
const DIRECTORS_AT = { part: "assembler", x0: 912, row: 63, P };
const CRYSTALS_AT = { part: "constructor", x0: 968, row: -60, P };
const CRYSTAL = { recipe: "Quartz Crystal", most: 600, parts: [["Raw Quartz", 80, 240]] };
const ROD = { recipe: "Electromagnetic Control Rod", most: 100, parts: [["Stator", 12, 36], ["AI Limiter", 8, 24]] };

const front = boxFedRow([
  ...[8, 9, 10, 11].map((i) => ({ id: `director${i}`, ...DIRECTOR })),
  { id: "rod1", ...ROD },
  { id: "rod2", ...ROD },
  { id: "limiter3", ...LIMITER },
], FRONT_AT);
const directors = boxFedRow([
  ...[4, 5, 6].map((i) => ({ id: `limiter${i}`, ...LIMITER })),
  ...[6, 7].map((i) => ({ id: `director${i}`, ...DIRECTOR })),
], DIRECTORS_AT);

const crystals = boxFedRow([1, 2, 3, 4, 5, 6].map((i) => ({ id: `crystal${i}`, ...CRYSTAL })), CRYSTALS_AT);

export const SUPERCOMPUTER_BOX = [972, 38, P];
export const ROWS = [[front, FRONT_AT], [directors, DIRECTORS_AT], [crystals, CRYSTALS_AT]];

export default {
  name: "Summit works",
  P,
  pads: [
    { id: "front", t: 4, P, cells: cells(908, -15, 11, 6), force: true },
    { id: "directors", t: 4, P, cells: cells(908, 33, 8, 7), force: true },
    { id: "crystals", t: 4, P, cells: cells(964, -80, 8, 6), force: true },
    { id: "store", t: 4, P, cells: cells(972, 33, 1, 2), force: true },
  ],
  // Rock comes through the floor here and there, so the poles stand at exact points.
  pieces: [
    ...front.pieces,
    ...directors.pieces,
    ...crystals.pieces,
    { id: "supers", part: "box", x: SUPERCOMPUTER_BOX[0], y: SUPERCOMPUTER_BOX[1], yaw: 0, flatZ: P, force: true },
  ].map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: [...front.belts, ...directors.belts, ...crystals.belts],
  wires: [
    // From the unit works' last pole (specs/unit-works.mjs).
    { id: "feed", a: { x: 865.3, y: 38.3, z: 144 }, b: "limiter4_pole" },
    { id: "toFront", a: "limiter4_pole", b: "director8_pole" },
    ...front.wires,
    ...directors.wires,
    { id: "toCrystals", a: "limiter3_pole", b: "crystal1_pole" },
    ...crystals.wires,
  ],
};
