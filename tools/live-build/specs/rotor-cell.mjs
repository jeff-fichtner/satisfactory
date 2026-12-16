// The rotor cell: Copper Sheet and Screws from boxes become Rotors (Copper Rotor: 6 sheets and
// 52 screws make 3, up to 11 rotors a minute), on the meadow east of the frame works. haul.mjs
// brings the sheets from the sheet press and the screws from the yard.
import { cells } from "../kit.mjs";

const P = -37;
const X = -606;

export default {
  name: "Rotor cell",
  P,
  pads: [{ id: "floor", t: 4, cells: cells(X - 10, 2448, 3, 10) }],
  pieces: [
    { id: "copper", part: "box", x: X, y: 2452, yaw: 0 },
    { id: "screws", part: "box", x: X + 4, y: 2485, yaw: 0 },
    { id: "rotor", part: "assembler", x: X + 2, y: 2500, yaw: 0, recipe: "Rotor", alternate: "Copper Rotor" },
    { id: "rotors", part: "box", x: X + 2, y: 2513, yaw: 0 },
    { id: "poleN", part: "pole", x: X - 4.5, y: 2463 },
    { id: "poleS", part: "pole", x: X - 5, y: 2490 },
  ],
  belts: [
    { id: "sheets", from: "copper.Output1", to: "rotor.Input1" },
    // Copper Rotor takes 195 screws a minute; a Mk.2 belt carries 120.
    { id: "screwsIn", from: "screws.Output1", to: "rotor.Input0", query: "Conveyor Belt Mk.3" },
    { id: "out", from: "rotor.Output0", to: "rotors.Input0" },
  ],
  wires: [
    { id: "feed", a: { x: -634, y: 2480, z: -30.5 }, b: "poleS" },
    { id: "NS", a: "poleN", b: "poleS" },
    { id: "wR", a: "poleS", b: "rotor" },
  ],
};
