// The control room of the basin: a closed room of 16 by 16 m at the north-east corner of the motor works'
// floor (specs/motor-works.mjs), with its door onto that floor and windows on the basin's works.
import { cells, closedRoom } from "../kit.mjs";

const P = 83;
const floor = cells(1312, -338, 2, 2);

export default {
  name: "Basin control room",
  P,
  pads: [{ id: "floor", t: 4, P, cells: floor, force: true }],
  pieces: closedRoom(floor, { P, door: "W.1312,-330", parts: { N: "windowWall", E: "wall", S: "windowWall", W: "windowWall" } }),
  belts: [],
  wires: [],
};
