// The aluminium works, on the lake's north-east shore: a line from bauxite to 180 Aluminum Ingot a minute
// (kit.mjs, aluminiumLine), and beside it one maker each of Aluminum Casing, Alclad Aluminum Sheet and the
// Copper Ingot it takes. The bauxite comes from its outpost (specs/bauxite-outpost.mjs).
import { cells, boxFedRow, aluminiumLine } from "../kit.mjs";

const P = 137;
const Y = -372;
const line = aluminiumLine({ x0: 514, y: Y, P, pumps: [
  { x: 480, y: -320, z: 131.1, yaw: 0, to: "fresh.Connection0" },
  { x: 500, y: -300, z: 131.1, yaw: 0, to: "fresh.Connection2" },
] });

export const ALCLAD = { recipe: "Alclad Aluminum Sheet", parts: [["Aluminum Ingot", 60, 200], ["Copper Ingot", 20, 60]] };
export const CASING = { recipe: "Aluminum Casing", most: 100, parts: [["Aluminum Ingot", 180, 400, "Conveyor Belt Mk.2"]] };
const place = (part, x0) => ({ part, x0, row: Y, P });
const MAKERS = [
  // The Casing maker takes all the ingots it can get, so the hauler serves the sheets' maker before it.
  [[{ id: "alclad", ...ALCLAD }], place("assembler", 606)],
  // A Somersloop in it doubles what it makes, to 120 a minute.
  [[{ id: "casing", ...CASING, put: "Conveyor Belt Mk.3" }], place("constructor", 595)],
  [[{ id: "copper", recipe: "Copper Ingot", parts: [["Copper Ore", 60, 200]], most: 300 }], place("smelter", 617)],
].map(([list, at]) => [boxFedRow(list, at), at]);

export const ROWS = [line.row, ...MAKERS];
export const { boxes: BOXES } = line;

const makers = (key) => MAKERS.flatMap(([row]) => row[key]);

export default {
  name: "Aluminium works",
  P,
  pads: [
    { id: "refineries", t: 4, P, cells: cells(508, -400, 6, 8), force: true },
    { id: "makers", t: 4, P, cells: cells(556, -400, 9, 7), force: true },
  ],
  pieces: [...line.pieces, ...makers("pieces")],
  belts: [...line.belts, ...makers("belts")],
  pipes: line.pipes,
  wires: [
    // From the framework row's second pole (specs/framework-row.mjs).
    { id: "feed", a: { x: 628.3, y: -291.7, z: 140 }, b: "poleE" },
    ...line.wires,
    ...makers("wires"),
    { id: "rows1", a: "ingot3_pole", b: "casing_pole" },
    { id: "rows2", a: "casing_pole", b: "alclad_pole" },
    { id: "rows3", a: "alclad_pole", b: "copper_pole" },
  ],
};
