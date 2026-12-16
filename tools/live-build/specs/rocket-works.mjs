// The rocket works, on the plateau south of the nitrogen works: four makers of Thermal Propulsion Rocket and
// two of Supercomputer, and beside them six assemblers that make Cable from a little wire and rubber. The hauler (haul.mjs) reads what
// each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { INSULATED } from "./electronics.mjs";

const P = 107;
const ROCKETS_AT = { part: "manufacturer", x0: 972, row: 1195, P };
const CABLE_AT = { part: "assembler", x0: 950, row: 1250, P };
const ROCKET = {
  recipe: "Thermal Propulsion Rocket", most: 50,
  parts: [["Modular Engine", 10, 30], ["Turbo Motor", 4, 12], ["Cooling System", 12, 36], ["Fused Modular Frame", 4, 12]],
};
export const SUPER = { recipe: "Supercomputer", most: 200, parts: [["Computer", 8, 24], ["AI Limiter", 4, 12], ["High-Speed Connector", 6, 18], ["Plastic", 56, 168]] };
const rockets = boxFedRow([...[1, 2, 3, 4].map((i) => ({ id: `rocket${i}`, ...ROCKET })), ...[1, 2].map((i) => ({ id: `super${i}`, ...SUPER }))], ROCKETS_AT);
const cable = boxFedRow([3, 4, 5, 6, 7, 8].map((i) => ({ id: `insulated${i}`, ...INSULATED })), CABLE_AT);

export const TURBO_BOX = [952, 1166, P];
export const CABLE_ROW = [cable, CABLE_AT];
export const ROCKET_ROW = [rockets, ROCKETS_AT];

export default {
  name: "Rocket works",
  P,
  pads: [
    { id: "cable", t: 4, P, cells: cells(946, 1221, 10, 6), force: true },
    { id: "rockets", t: 4, P, cells: cells(950, 1163, 17, 7), force: true },
  ],
  pieces: [
    ...cable.pieces,
    ...rockets.pieces,
    { id: "turbos", part: "box", x: TURBO_BOX[0], y: TURBO_BOX[1], yaw: 0, flatZ: P, force: true },
  ],
  belts: [...cable.belts, ...rockets.belts],
  wires: [
    // From the nitrogen works' last pole (specs/nitrogen-works.mjs).
    { id: "feed", a: { x: 938.3, y: 1135.3, z: 109 }, b: "rocket1_pole" },
    { id: "toCable", a: "super1_pole", b: "insulated7_pole" },
    ...rockets.wires,
    ...cable.wires,
  ],
};
