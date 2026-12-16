// The engine hall, on the flat ground east of the oil works: box-fed manufacturers for Crystal
// Oscillator, Computer, Radio Control Unit and Heavy Modular Frame. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { OSCILLATOR, RADIO } from "./logic-works.mjs";

const P = 134;
const X0 = 670;
export const PLACES = [
  { part: "manufacturer", x0: X0, row: -72, P },
  { part: "manufacturer", x0: X0, row: -16.5, P },
];
export const HUB = { x: 737, y: 3, z: P + 7 };
export const ENGINE = { recipe: "Modular Engine", most: 60, parts: [["Motor", 4, 8], ["Rubber", 30, 90], ["Smart Plating", 4, 8]] };
export const HEAVY = { recipe: "Heavy Modular Frame", most: 1000, parts: [["Modular Frame", 10, 20], ["Steel Pipe", 80, 160], ["Encased Industrial Beam", 10, 20], ["Screws", 360, 720, "Conveyor Belt Mk.3"]] };
export const COMPUTER = { recipe: "Computer", alternate: "Caterium Computer", most: 200, parts: [["Circuit Board", 24, 60], ["Quickwire", 120, 300], ["Rubber", 50, 120]] };
export const CONTROL = { recipe: "Adaptive Control Unit", most: 60, parts: [["Automated Wiring", 10, 20], ["Circuit Board", 10, 20], ["Heavy Modular Frame", 2, 4], ["Computer", 4, 8]] };

export const ROWS = [
  boxFedRow([
    { id: "frame1", ...HEAVY },
    { id: "computer1", ...COMPUTER },
    { id: "oscillator5", ...OSCILLATOR },
    { id: "oscillator7", ...OSCILLATOR },
  ], PLACES[0]),
  boxFedRow([
    { id: "oscillator8", ...OSCILLATOR },
    { id: "radio5", ...RADIO },
    { id: "radio6", ...RADIO },
    { id: "radio7", ...RADIO },
  ], PLACES[1]),
];

export default {
  name: "Engine hall",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(X0 - 6, -102, 10, 14), force: true }],
  pieces: [
    ...ROWS.flatMap((r) => r.pieces),
    // Hands power on to the electronics row and the parts row beside the hall.
    { id: "hub", part: "pole", x: HUB.x, y: HUB.y },
  ],
  belts: ROWS.flatMap((r) => r.belts),
  wires: [
    // From the east line's pole t2 (specs/east-line.mjs).
    { id: "feed", a: { x: 689, y: -126, z: 138.1 }, b: "frame1_pole" },
    { id: "rows", a: "oscillator5_pole", b: "radio6_pole" },
    { id: "toHub", a: "oscillator8_pole", b: "hub" },
    ...ROWS.flatMap((r) => r.wires),
  ],
};
