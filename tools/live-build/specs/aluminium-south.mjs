// The southern aluminium works, on a platform over the lake beside the nitrogen wells: a second line from
// bauxite to 180 Aluminum Ingot a minute (kit.mjs, aluminiumLine), and north of it four makers of Aluminum
// Casing and three of the Silica the foundries take. The bauxite comes from the plateau (specs/bauxite-plateau.mjs).
import { cells, boxFedRow, aluminiumLine } from "../kit.mjs";
import { CASING } from "./aluminium-works.mjs";
import { SILICA } from "./silica-works.mjs";

const P = 101;
const X0 = 606;
const Y = 1070;
const MAKERS_AT = { part: "constructor", x0: 612, row: 1018, P };
const line = aluminiumLine({ x0: X0, y: Y, P, pumps: [{ x: 570, y: 1085, z: 98, yaw: 90, to: "lake.Connection0" }, { x: 570, y: 1062, z: 98, yaw: 90, to: "lake.Connection3" }] });
const makers = boxFedRow([
  ...[2, 3, 4, 5].map((i) => ({ id: `casing${i}`, ...CASING })),
  ...[4, 5, 6].map((i) => ({ id: `silica_${i}`, ...SILICA })),
], MAKERS_AT);

export const ROWS = [line.row, [makers, MAKERS_AT]];
export const { boxes: BOXES } = line;

export default {
  name: "Southern aluminium works",
  P,
  pads: [
    { id: "refineries", t: 4, P, cells: cells(600, 1042, 6, 8), force: true },
    { id: "foundries", t: 4, P, cells: cells(648, 1042, 5, 7), force: true },
    { id: "makers", t: 4, P, cells: cells(608, 1002, 9, 5), force: true },
  ],
  // The shore comes through the floor's south edge, so the poles stand at exact points.
  pieces: [
    { id: "lake", part: "junction", x: 588, y: 1090, z: P + 1.8, yaw: 0, force: true },
    { id: "shore", part: "poleAt", x: 700, y: 1040, z: 105 },
    ...line.pieces,
    ...makers.pieces,
  ].map((p) => (p.part === "pole" ? { ...p, part: "poleAt", z: P } : p)),
  belts: [...line.belts, ...makers.belts],
  pipes: [...line.pipes, { id: "lakeIn", from: "lake.Connection1", to: "fresh.Connection0", mode: "curve", force: true }],
  wires: [
    // From the south line's last pole but one (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 985, z: 110.4 }, b: "shore" },
    { id: "toLine", a: "shore", b: "poleE" },
    { id: "toMakers", a: "shore", b: "silica_6_pole" },
    ...line.wires,
    ...makers.wires,
  ],
};
