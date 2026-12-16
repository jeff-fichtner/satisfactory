// The steel mill, on the flat east of the rod works: two lines of five foundries on two pure iron nodes.
// The south one makes 100 Steel Pipe a minute, the north one 56 Steel Beam, each into a box at its west
// end. The coal is hauled in from the western outposts (specs/coal-west.mjs) into a box on each line.
import { steelLine } from "../kit.mjs";

const P = 97;
const SOUTH = { x: 842, y: -863.9, z: 97.7 };
const NORTH = { x: 835.1, y: -905.1, z: 95.9 };
const pipes = steelLine({ id: "s", node: SOUTH, x0: 828, y: SOUTH.y, P, makers: Array(5).fill("Steel Pipe") });
const beams = steelLine({ id: "n", node: NORTH, x0: 818, y: NORTH.y, P, makers: Array(5).fill("Steel Beam") });

export const COAL_BOXES = [pipes.coal, beams.coal];
export const PIPE_BOX = pipes.store;
export const BEAM_BOX = beams.store;

export default {
  name: "Steel mill",
  P,
  pads: [...pipes.pads, ...beams.pads],
  pieces: [
    ...pipes.pieces,
    ...beams.pieces,
    { id: "v", part: "pole", x: 834, y: -885 },
  ],
  belts: [...pipes.belts, ...beams.belts],
  wires: [
    // From the last pole of the rod works' second screw row (specs/rod-works.mjs).
    { id: "feed", a: { x: 739.3, y: -952, z: 104 }, b: "np4" },
    { id: "nv", a: "np0", b: "v" },
    { id: "vs", a: "v", b: "sp0" },
    { id: "vSouth", a: "v", b: "sironMiner" },
    { id: "vNorth", a: "v", b: "nironMiner" },
    ...pipes.wires,
    ...beams.wires,
  ],
};
