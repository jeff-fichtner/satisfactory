// The control room of the oil works (specs/oil-works.mjs): a closed room of 16 by 16 m against the south
// edge of its floor, at the same height, with a door onto the floor and windows on the works and the
// lake.
import { cells, closedRoom } from "../kit.mjs";

const P = 134;
const floor = cells(518, 48, 2, 2);

export default {
  name: "Oil control room",
  P,
  pads: [{ id: "floor", t: 4, P, cells: floor, force: true }],
  pieces: closedRoom(floor, { P, door: "N.526,48", parts: { N: "windowWall", E: "windowWall", S: "wall", W: "windowWall" } }),
  belts: [],
  wires: [],
};
