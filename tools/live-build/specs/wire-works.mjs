// The meadow powder works, east of the steel basin: one pure copper node and a Mk.3 miner, 780 ore a minute. Half
// goes to eight smelters and sixteen presses, 40 Copper Powder a minute for the Nuclear Pasta, half into each box;
// the other half into a box for the upper powder works (specs/powder-upper.mjs).
import { cells, smeltery } from "../kit.mjs";

const P = 151.5;
const ORE_Y = -6;
const NODE = { x: 1526.5, y: 52.3, z: 151.7 };
const SPILL = { x: 1536.5, y: 36 };
const powder = { recipe: "Copper Powder", rate: 2.5 };
const works = smeltery({ x0: 1538, oreY: ORE_Y, P, ore: 360, clock: 150, ingot: "Copper Ingot", south: powder, north: powder });
const box = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };
const MK4 = "Conveyor Belt Mk.4";

export const ORE_LEFT = [SPILL.x, SPILL.y, NODE.z];
export const POWDER_MADE = [box("boxS"), box("boxN")];

export default {
  name: "Meadow powder works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: [...cells(1532, -34, 10, 8), [1524, -10], [1524, -2], [1524, -34], [1516, -34]], force: true }],
  pieces: [
    { id: "miner", part: "miner3", ...NODE, yaw: 180, clock: 162, shards: true, force: true },
    { id: "half", part: "splitter", x: NODE.x, y: SPILL.y, z: NODE.z + 1, flatZ: NODE.z + 1, yaw: -90, force: true },
    { id: "left", part: "box", ...SPILL, z: NODE.z, yaw: -90, flatZ: NODE.z, force: true },
    { id: "corner", part: "merger", x: NODE.x, y: ORE_Y, yaw: 0 },
    ...works.pieces,
    { id: "t1", part: "pole", x: 1368, y: -160, z: 135, force: true },
    { id: "t2", part: "pole", x: 1410, y: -80, z: 164, force: true },
    { id: "t3", part: "pole", x: 1480, y: -25, z: 157.5, force: true },
  ],
  belts: [
    { id: "mined", from: "miner.Output0", to: "half.Input1", query: "Conveyor Belt Mk.5", force: true },
    { id: "leftIn", from: "half.Output2", to: "left.Input0", query: MK4, force: true },
    { id: "oreIn", from: "half.Output1", to: "corner.Input2", query: MK4, force: true },
    { id: "ore01", from: "corner.Output1", to: "ore0.Input1", query: MK4 },
    ...works.belts,
  ],
  wires: [
    // From the last pole of the east steel works' upper row (specs/east-steel.mjs).
    { id: "t01", a: { x: 1335, y: -203.5, z: 103 }, b: "t1" },
    { id: "t12", a: "t1", b: "t2" },
    { id: "t23", a: "t2", b: "t3" },
    { id: "t3n", a: "t3", b: "npa0" },
    { id: "wm", a: "spa0", b: "miner" },
    ...works.wires,
  ],
};
