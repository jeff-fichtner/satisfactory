// The second Smart Plating line, south of the frame works: the box of the frame works' second
// plate cell (c2) feeds two assemblers, and a rotor assembler south of them feeds both from the
// other side. Its Iron Rod and Screws come from boxes filled from the yard by hand. The rotor
// assembler makes 4 a minute and the two assemblers take 2 each, so the line makes 4 a minute.
import frameWorks from "./frame-works.mjs";
import { cells } from "../kit.mjs";

const P = -37;
const X = -652;
const Y = 2510;
const c2out = frameWorks.pieces.find((p) => p.id === "c2_out");
const plates = { x: c2out.x, y: c2out.y + 4, z: P + 1 };

export default {
  name: "Smart Plating line",
  P,
  pads: [
    { id: "floor", t: 4, cells: cells(-672, 2512, 7, 2) },
    { id: "south", t: 4, cells: cells(-656, 2528, 2, 5) },
  ],
  pieces: [
    { id: "ripSplit", part: "splitter", x: X, y: Y - 7, yaw: 90 },
    { id: "rotorSplit", part: "splitter", x: X, y: Y + 7, yaw: -90 },
    { id: "spW", part: "assembler", x: X - 14, y: Y, yaw: 90, recipe: "Smart Plating" },
    { id: "spE", part: "assembler", x: X + 14, y: Y, yaw: -90, recipe: "Smart Plating" },
    { id: "rotor", part: "assembler", x: X, y: Y + 18, yaw: 180, recipe: "Rotor" },
    { id: "rods", part: "box", x: X + 2, y: Y + 34, yaw: 180 },
    { id: "screws", part: "box", x: X - 2, y: Y + 46, yaw: 180 },
    { id: "outW", part: "box", x: X - 25, y: Y + 9, yaw: 0 },
    { id: "outE", part: "box", x: X + 25, y: Y + 9, yaw: 0 },
    { id: "pole", part: "pole", x: X, y: Y },
  ],
  belts: [
    { id: "ripIn", from: plates, to: "ripSplit.Input1" },
    { id: "ripW", from: "ripSplit.Output2", to: "spW.Input1" },
    { id: "ripE", from: "ripSplit.Output3", to: "spE.Input0" },
    { id: "rodsIn", from: "rods.Output1", to: "rotor.Input1" },
    // The recipe takes 100 screws a minute; a Mk.1 belt carries 60.
    { id: "screwsIn", from: "screws.Output1", to: "rotor.Input0", query: "Conveyor Belt Mk.2" },
    { id: "rotorOut", from: "rotor.Output0", to: "rotorSplit.Input1" },
    { id: "rotorE", from: "rotorSplit.Output2", to: "spE.Input1" },
    { id: "rotorW", from: "rotorSplit.Output3", to: "spW.Input0" },
    { id: "spWOut", from: "spW.Output0", to: "outW.Input0" },
    { id: "spEOut", from: "spE.Output0", to: "outE.Input0" },
  ],
  wires: [
    { id: "feed", a: { x: -682, y: 2478, z: -30 }, b: "pole" },
    { id: "wW", a: "pole", b: "spW" },
    { id: "wE", a: "pole", b: "spE" },
    { id: "wR", a: "pole", b: "rotor" },
  ],
};
