// The Alien Power Augmenters, on the open ground east of the quantum works: each gives the grid it is wired to 500 MW
// and a tenth more of what its generators make. They run without Alien Power Matrix.
import { cells } from "../kit.mjs";

const P = 107;
const Y = 850;
const AUGMENTERS = [1112, 1144].map((x, i) => ({ id: `augmenter${i + 1}`, x }));

export default {
  name: "Power augmenters",
  P,
  pads: AUGMENTERS.map(({ id, x }) => ({ id: `${id}Floor`, t: 4, P, cells: cells(x - 12, Y - 12, 4, 4), force: true })),
  pieces: AUGMENTERS.map(({ id, x }) => ({ id, part: "augmenter", x, y: Y, yaw: 0, flatZ: P, force: true })),
  belts: [],
  wires: [
    // From the pole of the residue Converter (specs/quantum-works.mjs).
    { id: "feed", a: { x: 1062.3, y: 832.3, z: 114 }, b: "augmenter1" },
    { id: "next", a: "augmenter1", b: "augmenter2" },
  ],
};
