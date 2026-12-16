// The fuel works north of the oil works: a fuel plant (kit.mjs, fuelPlant) on a normal node.
import { fuelPlant } from "../kit.mjs";

const P = 132;
const NODE = { x: 525.9, y: -88.6, z: 135.9 };
// The tops of the east line's poles t0 and t1 (specs/east-line.mjs), which the plant's own poles join.
const LINE = [{ x: 535, y: -72, z: 142.7 }, { x: 610, y: -115, z: 137 }];
const plant = fuelPlant({ origin: { x: 580, y: -120 }, yaw: 90, P });

export default {
  name: "Fuel works",
  P,
  pads: plant.pads,
  pieces: [{ id: "well", part: "oilPump", ...NODE, yaw: -90, force: true }, ...plant.pieces],
  belts: plant.belts,
  pipes: [
    { id: "wellOut", from: "well.FGPipeConnectionFactory", to: "crude1.Connection2", mode: "curve", force: true },
    ...plant.pipes,
  ],
  wires: [
    { id: "feedA", a: LINE[0], b: "poleA" },
    { id: "wWell", a: LINE[0], b: "well" },
    { id: "feedR", a: LINE[1], b: "poleR" },
    { id: "feedB", a: LINE[1], b: "poleB" },
    ...plant.wires,
  ],
};
