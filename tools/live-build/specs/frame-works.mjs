// The frame works: box-fed assemblers on the meadow south-west of the HUB (ground about -38.5).
// Each cell is one assembler facing south with a box behind each input and a box at its
// output; the boxes are filled from the yard and emptied by hand (`call move_items`), so a cell
// makes any two-input part in the amount asked and can change recipe at any time.
// The second input's box stands further back, its belt passing beside the first box.
import { cells } from "../kit.mjs";

const P = -37;
const Y = 2480;
const CELLS = [
  { id: "c1", x: -664, recipe: "Reinforced Iron Plate", alternate: "Stitched Iron Plate" },
  { id: "c2", x: -652, recipe: "Rotor", alternate: "Steel Rotor" },
  { id: "c3", x: -640, recipe: "Motor" },
  { id: "c4", x: -628, recipe: "Rotor", alternate: "Steel Rotor" },
];

const pieces = [];
const belts = [];
const wires = [];
for (const c of CELLS) {
  pieces.push(
    { id: `${c.id}`, part: "assembler", x: c.x, y: Y, yaw: 0, recipe: c.recipe, alternate: c.alternate },
    { id: `${c.id}_a`, part: "box", x: c.x + 2, y: Y - 16, yaw: 0 },
    { id: `${c.id}_b`, part: "box", x: c.x - 2, y: Y - 28, yaw: 0 },
    { id: `${c.id}_out`, part: "box", x: c.x, y: Y + 15, yaw: 0 },
  );
  belts.push(
    { id: `${c.id}_in0`, from: `${c.id}_a.Output1`, to: `${c.id}.Input0` },
    { id: `${c.id}_in1`, from: `${c.id}_b.Output1`, to: `${c.id}.Input1` },
    { id: `${c.id}_out`, from: `${c.id}.Output0`, to: `${c.id}_out.Input0` },
  );
}
pieces.push(
  { id: "poleA", part: "pole", x: -658, y: Y },
  { id: "poleB", part: "pole", x: -634, y: Y },
);
wires.push(
  { id: "feed", a: { x: -645.7, y: 2419.9, z: -31.5 }, b: "poleA" },
  { id: "AB", a: "poleA", b: "poleB" },
  { id: "c1", a: "poleA", b: "c1" },
  { id: "c2", a: "poleA", b: "c2" },
  { id: "c3", a: "poleB", b: "c3" },
  { id: "c4", a: "poleB", b: "c4" },
);

export default {
  name: "Frame works",
  P,
  pads: [{ id: "floor", t: 4, cells: cells(-672, 2448, 7, 8) }],
  pieces,
  belts,
  wires,
};
