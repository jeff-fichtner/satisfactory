// The fuel bench, beside the western oil works (specs/west-oil.mjs): packs the fuel for the player's jetpack. An
// assembler makes Compacted Coal, a refinery turns it and the works' Fuel into Turbofuel, and two packagers fill
// canisters, one with Fuel and one with Turbofuel. A second refinery, north of them, makes Smokeless Powder for ammunition
// from the works' heavy oil residue. It runs a batch at a time: the Coal, the Sulfur, the
// canisters and the Black Powder are put in by hand.
import { cells } from "../kit.mjs";

const P = 241;
const FUEL = { x: -482, y: 59 };
const held = { flatZ: P, force: true };

export default {
  name: "Fuel bench",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(-495.5, 40.5, 3, 9), force: true }, { id: "powderFloor", t: 4, P, cells: cells(-511.5, 0.5, 2, 4), force: true }],
  pieces: [
    { id: "fuel", part: "junction", ...FUEL, yaw: 0 },
    { id: "compact", part: "assembler", x: -494, y: 54, yaw: 0, recipe: "Compacted Coal", ...held },
    { id: "turbo", part: "refinery", x: FUEL.x - 2, y: 75, yaw: 180, recipe: "Turbofuel", ...held },
    { id: "packFuel", part: "packager", x: FUEL.x, y: 46, yaw: 180, recipe: "Packaged Fuel", ...held },
    { id: "packTurbo", part: "packager", x: FUEL.x, y: 94, yaw: 0, recipe: "Packaged Turbofuel", ...held },
    { id: "powder", part: "refinery", x: -506, y: 14, yaw: 0, recipe: "Smokeless Powder", ...held },
    { id: "turbofuel", part: "box", x: FUEL.x, y: 103, yaw: 0, ...held },
    { id: "pole1", part: "pole", x: -477, y: 63 },
    { id: "pole2", part: "pole", x: -489, y: 90 },
  ],
  belts: [
    { id: "coal", from: "compact.Output0", to: "turbo.Input0" },
    { id: "packed", from: "packTurbo.Output1", to: "turbofuel.Input0" },
  ],
  pipes: [
    // The west end of the works' fuel pipe, by its last two generators.
    { id: "tap", from: { x: -457, y: 59, z: 242.75 }, to: "fuel.Connection1" },
    { id: "toPack", from: "fuel.Connection3", to: "packFuel.PipeInputFactory" },
    { id: "toTurbo", from: "fuel.Connection2", to: "turbo.PipeInputFactory" },
    // The west end of the works' residue pipe.
    { id: "residue", from: { x: -479, y: 30.5, z: 242.75 }, to: "powder.PipeInputFactory" },
    { id: "toPackTurbo", from: "turbo.PipeOutputFactory", to: "packTurbo.PipeInputFactory", mode: "curve" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    { id: "feed", a: { x: -466.5, y: 60.7, z: 248 }, b: "pole1" },
    { id: "wTurbo", a: "pole1", b: "turbo" },
    { id: "wPackFuel", a: "pole1", b: "packFuel" },
    { id: "poles", a: "pole1", b: "pole2" },
    { id: "wPackTurbo", a: "pole2", b: "packTurbo" },
    { id: "wCompact", a: "pole2", b: "compact" },
    { id: "wPowder", a: "pole2", b: "powder" },
  ],
};
