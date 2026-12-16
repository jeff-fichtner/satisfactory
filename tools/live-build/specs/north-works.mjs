// The north works, on the flat north of the second fuel works: a second maker of Heavy Modular Frame
// and of Computer, with a row of assemblers behind them for Circuit Boards and Stators and one beside
// them for Motors and Rotors from copper, which need no Steel Pipe. The hauler (haul.mjs) reads what each one needs
// from here.
import { cells, boxFedRow } from "../kit.mjs";
import { COMPUTER, HEAVY } from "./engine-hall.mjs";
import { BOARD } from "./electronics.mjs";
import { STATOR, MOTOR } from "./parts-row.mjs";

const MAKERS_AT = { part: "manufacturer", x0: 520, row: -234, P: 132 };
const MOTORS_AT = { part: "assembler", x0: 560, row: -236, P: 132 };
const PARTS_AT = { part: "assembler", x0: 516, row: -288, P: 133 };
export const ROTOR = { recipe: "Rotor", alternate: "Copper Rotor", most: 40, parts: [["Copper Sheet", 30, 90], ["Screws", 200, 600, "Conveyor Belt Mk.3"]] };

const makers = boxFedRow([
  { id: "frame2", ...HEAVY },
  { id: "computer2", ...COMPUTER },
], MAKERS_AT);
const motors = boxFedRow([
  { id: "rotor1", ...ROTOR },
  { id: "rotor2", ...ROTOR },
  { id: "motor2", ...MOTOR },
], MOTORS_AT);
const parts = boxFedRow([
  { id: "board4", ...BOARD },
  { id: "board5", ...BOARD },
  { id: "stator5", ...STATOR },
  { id: "stator6", ...STATOR },
  { id: "stator7", ...STATOR },
  { id: "stator8", ...STATOR },
], PARTS_AT);

export const ROWS = [[makers, MAKERS_AT], [parts, PARTS_AT], [motors, MOTORS_AT]];

export default {
  name: "North works",
  P: MAKERS_AT.P,
  pads: [
    { id: "makers", t: 4, P: MAKERS_AT.P, cells: cells(514, -264, 10, 7), force: true },
    { id: "parts", t: 4, P: PARTS_AT.P, cells: cells(514, -320, 9, 7), force: true },
  ],
  pieces: [
    ...makers.pieces,
    ...parts.pieces,
    // The last pole would stand just past the floor's edge, over the lake.
    ...motors.pieces.map((p) => (p.id === "motor2_pole" ? { ...p, x: 589.6 } : p)),
  ],
  belts: [...makers.belts, ...parts.belts, ...motors.belts],
  wires: [
    // From the second fuel works' pole between its generators (specs/fuel-north.mjs).
    { id: "feed", a: { x: 566.5, y: -183.7, z: 139 }, b: "frame2_pole" },
    { id: "rows", a: "frame2_pole", b: "board4_pole" },
    { id: "toMotors", a: "stator7_pole", b: "rotor1_pole" },
    ...motors.wires,
    ...makers.wires,
    ...parts.wires,
  ],
};
