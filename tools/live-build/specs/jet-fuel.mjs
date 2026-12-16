// The jet fuel works, north of the nitrogen works (specs/nitrogen-works.mjs) and on its gas and lake water: packed
// Ionized Fuel, the best fuel the player's jetpack takes. One blender makes Nitric Acid, the next turns it and
// unpacked Turbofuel into Rocket Fuel, and a refinery makes that into Ionized Fuel with a Power Shard for each 8 packed. It runs a batch at a
// time: the Iron Plates, the Packaged Turbofuel (from specs/fuel-bench.mjs), the Empty Fluid Tanks and the Power Shards
// are put into the machines by hand, and what they pack is taken out of them by hand.
import { cells } from "../kit.mjs";

const P = 105;
const held = { flatZ: P, force: true };

export default {
  name: "Jet fuel works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(776, 948, 7, 6), force: true }],
  pieces: [
    { id: "nitric", part: "blender", x: 779, y: 985, yaw: 180, recipe: "Nitric Acid", ...held },
    { id: "unpack", part: "packager", x: 807, y: 975, yaw: 180, recipe: "Turbofuel", alternate: "Unpackage Turbofuel", ...held },
    { id: "rocket", part: "blender", x: 801, y: 956, yaw: 180, recipe: "Rocket Fuel", ...held },
    { id: "split", part: "junction", x: 807, y: 945, yaw: 0, ...held, flatZ: P + 1.75 },
    { id: "packRocket", part: "packager", x: 786, y: 956, yaw: 0, recipe: "Packaged Rocket Fuel", ...held },
    { id: "ionize", part: "refinery", x: 820, y: 965, yaw: 180, recipe: "Ionized Fuel", ...held },
    { id: "packIonized", part: "packager", x: 822, y: 985, yaw: 0, recipe: "Packaged Ionized Fuel", ...held },
    { id: "pole1", part: "pole", x: 793, y: 968 },
    { id: "pole2", part: "pole", x: 812.5, y: 968 },
    { id: "pole3", part: "pole", x: 815, y: 981 },
  ],
  belts: [],
  pipes: [
    // The west ends of the nitrogen works' gas row and water row.
    { id: "gas", from: { x: 769, y: 1023, z: 109 }, to: "nitric.PipeInputFactory1", mode: "curve" },
    { id: "water", from: { x: 773, y: 1019, z: 105.75 }, to: "nitric.PipeInputFactory", mode: "curve" },
    { id: "acid", from: "nitric.PipeOutputFactory", to: "rocket.PipeInputFactory", mode: "curve" },
    { id: "turbofuel", from: "unpack.PipeOutputFactory", to: "rocket.PipeInputFactory1", mode: "curve" },
    { id: "rocketOut", from: "rocket.PipeOutputFactory", to: "split.Connection2" },
    { id: "toPack", from: "split.Connection0", to: "packRocket.PipeInputFactory", mode: "curve" },
    { id: "toIonize", from: "split.Connection1", to: "ionize.PipeInputFactory", mode: "curve" },
    { id: "ionizedOut", from: "ionize.PipeOutputFactory", to: "packIonized.PipeInputFactory", mode: "curve" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the south line (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 985, z: 110.4 }, b: "pole1" },
    { id: "w_nitric", a: "pole1", b: "nitric" },
    { id: "w_packRocket", a: "pole1", b: "packRocket" },
    { id: "next", a: "pole1", b: "pole2" },
    { id: "w_rocket", a: "pole2", b: "rocket" },
    { id: "w_unpack", a: "pole2", b: "unpack" },
    { id: "next2", a: "pole2", b: "pole3" },
    { id: "w_ionize", a: "pole3", b: "ionize" },
    { id: "w_packIonized", a: "pole3", b: "packIonized" },
  ],
};
