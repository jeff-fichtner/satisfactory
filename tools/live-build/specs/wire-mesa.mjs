// The mesa powder works, on the flat rock west of the meadow's: one pure copper node at its foot and a Mk.3 miner,
// 480 ore a minute. Half climbs along the south side and comes in at the west end, to eight smelters and sixteen
// presses, 40 Copper Powder a minute, half into each box; the other half goes into a box for the upper powder works
// (specs/powder-upper.mjs).
import { cells, smeltery } from "../kit.mjs";

const P = 165;
const ORE_Y = 4;
const NODE = { x: 1499.4, y: 46.9, z: 155.1 };
const SPILL = { x: 1488.5, y: 37 };
const MK4 = "Conveyor Belt Mk.4";
const powder = { recipe: "Copper Powder", rate: 2.5 };
const works = smeltery({ x0: 1402, oreY: ORE_Y, P, ore: 360, clock: 150, ingot: "Copper Ingot", south: powder, north: powder });
const box = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

export const ORE_LEFT = [SPILL.x, SPILL.y, NODE.z];
export const POWDER_MADE = [box("boxS"), box("boxN")];

export default {
  name: "Mesa powder works",
  P,
  pads: [{
    id: "floor", t: 4, P, force: true,
    cells: [...cells(1396, -24, 10, 8), [1388, -24], [1380, -24], [1388, 0], [1388, 8], [1388, 16], [1388, 24], [1388, 32], [1388, 40], [1436, 40], [1444, 40], [1468, 40]],
  }],
  pieces: [
    { id: "miner", part: "miner3", ...NODE, yaw: 90, clock: 162, shards: true, force: true },
    { id: "half", part: "splitter", x: SPILL.x, y: NODE.y, z: NODE.z + 1, flatZ: NODE.z + 1, yaw: 180, force: true },
    { id: "left", part: "box", ...SPILL, z: NODE.z, yaw: 180, flatZ: NODE.z, force: true },
    { id: "edge", part: "merger", x: 1466, y: 40, yaw: 180 },
    { id: "climb", part: "merger", x: 1440, y: 40, yaw: 180 },
    { id: "north", part: "merger", x: 1386, y: 40, yaw: -90 },
    { id: "in", part: "merger", x: 1386, y: ORE_Y, yaw: 0 },
    ...works.pieces,
  ],
  belts: [
    { id: "mined", from: "miner.Output0", to: "half.Input1", query: "Conveyor Belt Mk.5", force: true },
    { id: "leftIn", from: "half.Output2", to: "left.Input0", query: MK4, force: true },
    { id: "oreUp", from: "half.Output1", to: "edge.Input1", query: MK4, mode: "curve", force: true },
    { id: "oreEdge", from: "edge.Output1", to: "climb.Input1", query: MK4 },
    { id: "oreWest", from: "climb.Output1", to: "north.Input2", query: MK4 },
    { id: "oreNorth", from: "north.Output1", to: "in.Input2", query: MK4 },
    { id: "oreIn", from: "in.Output1", to: "ore0.Input1", query: MK4 },
    ...works.belts,
  ],
  wires: [
    // From the line to the wire works (specs/wire-works.mjs).
    { id: "feed", a: { x: 1410, y: -80, z: 171 }, b: "npa0" },
    { id: "wm", a: { x: 1480, y: -25, z: 164.5 }, b: "miner" },
    ...works.wires,
  ],
};
