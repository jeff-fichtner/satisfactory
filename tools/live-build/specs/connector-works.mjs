// The connector works, on the sand north of the nitrogen well's water pipe: five makers of High-Speed Connector,
// 15 a minute together, for the Supercomputers, two of Turbo Motor for the rockets, and two of Radio Control Unit,
// five a minute, for those and for tier 9, whose SAM Fluctuators the last two make, 20 a minute. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { CONNECTOR, RADIO } from "./logic-works.mjs";

const P = 107;
const MAKERS_AT = { part: "manufacturer", x0: 842, row: 955, P };
export const TURBO = { recipe: "Turbo Motor", most: 40, parts: [["Cooling System", 8, 24], ["Radio Control Unit", 4, 12], ["Motor", 8, 24], ["Rubber", 48, 144]] };
const FLUCTUATOR = { recipe: "SAM Fluctuator", most: 1000, parts: [["Reanimated SAM", 60, 240], ["Wire", 50, 200], ["Steel Pipe", 30, 120]] };
const makers = boxFedRow([
  ...[4, 5, 6, 7, 8].map((i) => ({ id: `connector${i}`, ...CONNECTOR })),
  ...[1, 2].map((i) => ({ id: `turbo${i}`, ...TURBO })),
  ...[3, 4].map((i) => ({ id: `radio${i}`, ...RADIO })),
  ...[1, 2].map((i) => ({ id: `fluctuator${i}`, ...FLUCTUATOR })),
], MAKERS_AT);

export const ROWS = [[makers, MAKERS_AT]];

export default {
  name: "Connector works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(835, 924, 28, 7), force: true }],
  // Sand comes near the floor's top, so the poles stand at exact points.
  pieces: makers.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: makers.belts,
  wires: [
    // From the south line's last pole but one (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 985, z: 110.4 }, b: "connector4_pole" },
    ...makers.wires,
  ],
};
