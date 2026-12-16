// The parts hall, on the flat ground north of the motor works: box-fed assemblers for the parts the
// elevator's last pieces take in number. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 83;
export const PLACE = { part: "assembler", x0: 1198, row: -378, P };
const FRAME = { recipe: "Modular Frame", alternate: "Steeled Frame", parts: [["Reinforced Iron Plate", 4, 12], ["Steel Pipe", 20, 60]] };
const ROTOR = { recipe: "Rotor", alternate: "Steel Rotor", most: 20, parts: [["Steel Pipe", 20, 60], ["Wire", 60, 180]] };
const STITCHED = { recipe: "Reinforced Iron Plate", alternate: "Stitched Iron Plate", parts: [["Iron Plate", 40, 120], ["Wire", 80, 240]] };

export const ROW = boxFedRow([
  { id: "smart1", recipe: "Smart Plating", parts: [["Reinforced Iron Plate", 4, 12], ["Rotor", 4, 12]] },
  { id: "rotor1", ...ROTOR },
  { id: "rotor2", ...ROTOR },
  { id: "frame1", ...FRAME },
  { id: "frame2", ...FRAME },
  { id: "frame3", ...FRAME },
  { id: "frame4", ...FRAME },
  { id: "plate1", ...STITCHED },
], PLACE);

export default {
  name: "Parts hall",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1192, PLACE.row - 32, 13, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    // From the motor makers' pole (specs/motor-works.mjs).
    { id: "feed", a: { x: 1317, y: -304, z: 90 }, b: "frame4_pole" },
    ...ROW.wires,
  ],
};
