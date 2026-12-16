// The logic works, east of the heavy works: three makers of Crystal Oscillator and one of High-Speed
// Connector, for the Radio Control Units and Supercomputers of tiers 7 and 8. The hauler (haul.mjs)
// reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 138;
export const PLACE = { part: "manufacturer", x0: 808, row: -160, P };
export const OSCILLATOR = { recipe: "Crystal Oscillator", most: 60, parts: [["Quartz Crystal", 72, 180], ["Cable", 56, 150], ["Reinforced Iron Plate", 10, 30]] };
export const RADIO = { recipe: "Radio Control Unit", most: 200, parts: [["Aluminum Casing", 120, 300], ["Crystal Oscillator", 4, 10], ["Computer", 8, 20]] };
export const CONNECTOR = { recipe: "High-Speed Connector", alternate: "Silicon High-Speed Connector", most: 12, parts: [["Quickwire", 180, 450, "Conveyor Belt Mk.3"], ["Silica", 75, 200], ["Circuit Board", 6, 18]] };
export const ROW = boxFedRow([
  { id: "oscillator1", ...OSCILLATOR },
  { id: "oscillator2", ...OSCILLATOR },
  { id: "oscillator3", ...OSCILLATOR },
  { id: "connector1", ...CONNECTOR },
], PLACE);

export default {
  name: "Logic works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(802, -190, 10, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    // From the heavy works' last pole (specs/heavy-works.mjs).
    { id: "feed", a: { x: 790.3, y: -160, z: 146 }, b: "oscillator1_pole" },
    ...ROW.wires,
  ],
};
