// fxmas stock yard: the run's stand-in for the Dimensional Depot, on the flat floor south of the
// HUB. Jeff's stock from the replaced lines' boxes moves here, so each outpost's store starts
// empty and its line runs until the store is full. Twelve containers in a row, inputs north.
import { cells } from "../kit.mjs";

const P = -37.5;
const boxes = [];
for (let k = 0; k < 12; k++) {
  boxes.push({ id: `box${k + 1}`, part: "box", x: -551 + 6 * k, y: 2408, yaw: 0 });
}

export default {
  name: "Stock yard",
  P,
  pads: [{ id: "yard", t: 2, cells: cells(-552, 2404, 10, 2) }],
  pieces: boxes,
};
