// The screw press: the yard's spare Iron Rods cut into Screws for the rotor machines, on the meadow
// east of the plate press and laid out like it. 30 rods a minute make 120 Screws, which is what
// the Mk.2 belt to its second box carries; haul.mjs fills the first box and empties the second.
// Its hub pole brings the line from the special orders cells, and carries it on to the sheet press.
import { press } from "./plate-press.mjs";

const hub = { id: "hub", part: "pole", x: -562, y: 2526 };
export const HUB = { x: hub.x, y: hub.y, z: -30 };

const spec = press({
  name: "Screw press",
  X: -572,
  Y: 2536,
  stages: [{ part: "constructor", recipe: "Screws" }],
  feed: "hub",
  out: "Conveyor Belt Mk.2",
});
spec.pieces.push(hub);
spec.wires.unshift({ id: "line", a: { x: -554, y: 2480, z: -30 }, b: "hub" });

export default spec;
