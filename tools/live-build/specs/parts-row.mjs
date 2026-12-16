// The parts row on the engine hall's south side: box-fed assemblers for what the engines run short of,
// Motors with the Stators for them, and Smart Plating. The hauler (haul.mjs) reads what each one
// needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { HUB } from "./engine-hall.mjs";

const P = 134;
export const PLACE = { part: "assembler", x0: 666, row: 37, P };
export const STATOR = { recipe: "Stator", most: 40, parts: [["Steel Pipe", 20, 60], ["Wire", 60, 180]] };
export const MOTOR = { recipe: "Motor", parts: [["Rotor", 12, 36], ["Stator", 12, 36]] };
export const SMART = { recipe: "Smart Plating", most: 100, parts: [["Reinforced Iron Plate", 4, 12], ["Rotor", 4, 12]] };

export const ROW = boxFedRow([
  { id: "stator1", ...STATOR },
  { id: "stator2", ...STATOR },
  { id: "stator3", ...STATOR },
  { id: "motor1", ...MOTOR },
  { id: "smart2", ...SMART },
  { id: "smart3", ...SMART },
], PLACE);

export default {
  name: "Parts row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(664, 10, 9, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [{ id: "feed", a: HUB, b: "smart2_pole" }, ...ROW.wires],
};
