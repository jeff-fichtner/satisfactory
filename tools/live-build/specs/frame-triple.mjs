// The frame triple: one assembler stitching Reinforced Iron Plate feeds two Modular Frame
// assemblers (Steeled Frame: pipes instead of rods) through a splitter, on the meadow beside the
// frame works (ground about -38.5). Boxes hold its Iron Plate, Wire and Steel Pipe, filled by
// hand; the frames meet in one box at the south end. Stitching makes 5.6 plates a minute, the two
// frame assemblers take 4 of them and 20 pipes, and make 6 frames a minute.
import { cells } from "../kit.mjs";

const P = -37;
const X = -688;
const Y = 2480;

export default {
  name: "Frame triple",
  P,
  pads: [{ id: "floor", t: 4, cells: cells(X - 8, 2448, 3, 11) }],
  pieces: [
    { id: "rip", part: "assembler", x: X, y: Y, yaw: 0, recipe: "Reinforced Iron Plate", alternate: "Stitched Iron Plate" },
    { id: "plates", part: "box", x: X + 2, y: Y - 16, yaw: 0 },
    { id: "wire", part: "box", x: X - 2, y: Y - 28, yaw: 0 },
    { id: "split", part: "splitter", x: X, y: Y + 8, yaw: 90 },
    { id: "mfW", part: "assembler", x: X - 8, y: Y + 22, yaw: 0, recipe: "Modular Frame", alternate: "Steeled Frame" },
    { id: "mfE", part: "assembler", x: X + 8, y: Y + 22, yaw: 0, recipe: "Modular Frame", alternate: "Steeled Frame" },
    { id: "pipesW", part: "box", x: X - 10, y: Y + 7, yaw: 0 },
    { id: "pipesE", part: "box", x: X + 10, y: Y + 7, yaw: 0 },
    { id: "join", part: "merger", x: X, y: Y + 33.5, yaw: 90 },
    { id: "frames", part: "box", x: X, y: Y + 41.5, yaw: 0 },
    { id: "poleN", part: "pole", x: X + 6, y: Y - 2 },
    { id: "poleS", part: "pole", x: X, y: Y + 19 },
  ],
  belts: [
    { id: "platesIn", from: "plates.Output1", to: "rip.Input0" },
    { id: "wireIn", from: "wire.Output1", to: "rip.Input1" },
    { id: "ripOut", from: "rip.Output0", to: "split.Input1" },
    { id: "ripW", from: "split.Output2", to: "mfW.Input0" },
    { id: "ripE", from: "split.Output3", to: "mfE.Input1" },
    { id: "pipesWIn", from: "pipesW.Output1", to: "mfW.Input1" },
    { id: "pipesEIn", from: "pipesE.Output1", to: "mfE.Input0" },
    { id: "outW", from: "mfW.Output0", to: "join.Input2" },
    { id: "outE", from: "mfE.Output0", to: "join.Input3" },
    { id: "framesIn", from: "join.Output1", to: "frames.Input0" },
  ],
  wires: [
    { id: "feed", a: { x: -708, y: 2495, z: -31.3 }, b: "poleS" },
    { id: "NS", a: "poleN", b: "poleS" },
    { id: "wRip", a: "poleN", b: "rip" },
    { id: "wW", a: "poleS", b: "mfW" },
    { id: "wE", a: "poleS", b: "mfE" },
  ],
};
