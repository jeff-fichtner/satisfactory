// The second fuel works, north of the first: a fuel plant (kit.mjs, fuelPlant) on the normal node west
// of it. Its crude runs 100 m north from the well, past the first works' extractor, in two pipes.
import { fuelPlant } from "../kit.mjs";

const P = 132;
const NODE = { x: 494, y: -47.4, z: 131.9 };
// The tops of the east line's poles t0 and t1 (specs/east-line.mjs).
const LINE = [{ x: 535, y: -72, z: 142.7 }, { x: 610, y: -115, z: 137 }];
const plant = fuelPlant({ origin: { x: 530, y: -164 }, yaw: 0, P });

export default {
  name: "Fuel works north",
  P,
  pads: plant.pads,
  pieces: [
    { id: "well", part: "oilPump", ...NODE, yaw: 180, force: true },
    { id: "bend", part: "junction", x: 506, y: -104, z: P + 4, yaw: 0, force: true },
    ...plant.pieces,
    { id: "hub", part: "pole", ...plant.at(15, 14.5) },
  ],
  belts: plant.belts,
  pipes: [
    { id: "wellOut", from: "well.FGPipeConnectionFactory", to: "bend.Connection2", mode: "curve", force: true },
    { id: "crudeLine", from: "bend.Connection3", to: "crude0.Connection2", mode: "curve", force: true },
    ...plant.pipes,
  ],
  wires: [
    { id: "wWell", a: LINE[0], b: "well" },
    { id: "feed", a: LINE[1], b: "hub" },
    { id: "hubR", a: "hub", b: "poleR" },
    { id: "hubA", a: "hub", b: "poleA" },
    ...plant.wires,
  ],
};
