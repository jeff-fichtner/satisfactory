// Four Power Storages east of the southern sheet works. They take what the grid has over, 100 MW each, and give it
// back when the geysers sink below what the Particle Accelerators draw.
import { cells } from "../kit.mjs";

const P = 129;
const held = { flatZ: P, force: true };

export default {
  name: "Power storage",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(768, 786, 5, 2), force: true }],
  pieces: [
    ...[768, 776, 788, 796].map((x, i) => ({ id: `store${i}`, part: "powerStorage", x, y: 790, yaw: 0, ...held })),
    { id: "poleW", part: "pole", x: 772, y: 796 },
    { id: "poleE", part: "pole", x: 792, y: 796 },
  ],
  belts: [],
  wires: [
    // From the south line's pole (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 828, z: 133.7 }, b: "poleW" },
    { id: "across", a: "poleW", b: "poleE" },
    { id: "w0", a: "poleW", b: "store0" },
    { id: "w1", a: "poleW", b: "store1" },
    { id: "w2", a: "poleE", b: "store2" },
    { id: "w3", a: "poleE", b: "store3" },
  ],
};
