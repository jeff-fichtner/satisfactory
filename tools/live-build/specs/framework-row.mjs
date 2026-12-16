// The framework row, over the lake north of the plate row: three makers of Versatile Framework, 15 a
// minute, on the steel mill's beams (specs/steel-mill.mjs). The hauler (haul.mjs) reads what each one
// needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 133;
export const PLACE = { part: "assembler", x0: 598, row: -292, P };
export const ROW = boxFedRow(
  [1, 2, 3].map((i) => ({ id: `framework${i}`, recipe: "Versatile Framework", most: 100, parts: [["Modular Frame", 5, 10], ["Steel Beam", 60, 150]] })),
  PLACE,
);

export default {
  name: "Framework row",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(596, -320, 5, 7), force: true }],
  // Rocks come through the floor at the poles, and the build tool would stand the poles on top of them.
  pieces: ROW.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  belts: ROW.belts,
  wires: [
    // From the plate row's last pole (specs/plate-row.mjs).
    { id: "feed", a: { x: 628.3, y: -228, z: 140 }, b: "framework1_pole" },
    ...ROW.wires,
  ],
};
