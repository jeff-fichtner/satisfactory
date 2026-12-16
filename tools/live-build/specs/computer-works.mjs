// The computer works, on the flat ground east of the eastern quickwire works: four makers of Computer and, north
// of them, seven of the Circuit Boards they take, with two makers of High-Speed Connector at the row's east end. Two
// makers of Supercomputer stand at the east end of the Computers' row. North of the boards eight constructors make
// 300 Silica a minute from the quartz outposts' surplus. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { COMPUTER } from "./engine-hall.mjs";
import { BOARD } from "./electronics.mjs";
import { CONNECTOR } from "./logic-works.mjs";
import { SUPER } from "./rocket-works.mjs";
import { SILICA } from "./silica-works.mjs";

const P = 104;
const COMPUTERS_AT = { part: "manufacturer", x0: 1214, row: 1192, P };
const SUPERS_AT = { part: "manufacturer", x0: 1294, row: 1192, P };
const BOARDS_AT = { part: "assembler", x0: 1217, row: 1136, P };
const CONNECTORS_AT = { part: "manufacturer", x0: 1308, row: 1136, P };
const SILICA_AT = { part: "constructor", x0: 1220, row: 1078, P };
const computers = boxFedRow([8, 9, 10, 11].map((i) => ({ id: `computer${i}`, ...COMPUTER })), COMPUTERS_AT);
const supers = boxFedRow([{ id: "super3", ...SUPER }, { id: "super4", ...SUPER }], SUPERS_AT);
const boards = boxFedRow([21, 22, 23, 24, 25, 26, 27].map((i) => ({ id: `board${i}`, ...BOARD })), BOARDS_AT);
const connectors = boxFedRow([2, 3].map((i) => ({ id: `connector${i}`, ...CONNECTOR })), CONNECTORS_AT);
const silica = boxFedRow([11, 12, 13, 14, 15, 16, 17, 18].map((i) => ({ id: `silica${i}`, ...SILICA })), SILICA_AT);

export const ROWS = [[computers, COMPUTERS_AT], [supers, SUPERS_AT], [boards, BOARDS_AT], [connectors, CONNECTORS_AT], [silica, SILICA_AT]];

const all = (key) => ROWS.flatMap(([row]) => row[key]);

export default {
  name: "Computer works",
  P,
  pads: [
    { id: "computers", t: 4, P, cells: cells(1207, 1161, 10, 7), force: true },
    { id: "supers", t: 4, P, cells: cells(1287, 1161, 5, 7), force: true },
    { id: "boards", t: 4, P, cells: cells(1213, 1109, 11, 6), force: true },
    { id: "connector", t: 4, P, cells: cells(1301, 1105, 5, 7), force: true },
    { id: "silica", t: 4, P, cells: cells(1217, 1061, 11, 5), force: true },
  ],
  pieces: all("pieces"),
  belts: all("belts"),
  wires: [
    // From the eastern quickwire works' south row (specs/quickwire-east.mjs).
    { id: "feed", a: { x: 1171, y: 1197, z: 111 }, b: "computer8_pole" },
    { id: "toSupers", a: "computer10_pole", b: "super3_pole" },
    { id: "toBoards", a: "computer8_pole", b: "board21_pole" },
    { id: "toConnector", a: "board27_pole", b: "connector2_pole" },
    { id: "toSilica", a: "board23_pole", b: "silica13_pole" },
    ...all("wires"),
  ],
};
