// The heavy works, east of the control works: two more makers of Heavy Modular Frame and one of
// Crystal Oscillator. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { HEAVY } from "./engine-hall.mjs";
import { OSCILLATOR } from "./logic-works.mjs";

const P = 139;
export const PLACE = { part: "manufacturer", x0: 740, row: -160, P };
export const ROW = boxFedRow([{ id: "heavy3", ...HEAVY }, { id: "oscillator6", ...OSCILLATOR }, { id: "heavy4", ...HEAVY }], PLACE);

export default {
  name: "Heavy works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(734, -190, 8, 7), force: true }],
  pieces: ROW.pieces,
  belts: ROW.belts,
  wires: [
    // From the control works' pole beside its last engine maker (specs/control-works.mjs).
    { id: "feed", a: { x: 700.3, y: -164, z: 140 }, b: "heavy3_pole" },
    ...ROW.wires,
  ],
};
