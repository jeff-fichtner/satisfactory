// The eastern sheet works, south of the wire works: a Mk.3 miner on a pure copper node fills a box with 780
// ore a minute. haul.mjs brings half to the upper powder works (specs/powder-upper.mjs) and half to eight smelters and sixteen makers of Copper Sheet (kit.mjs,
// smeltery), 120 sheets a minute, half into each box.
import { cells, smeltery } from "../kit.mjs";

const P = 157;
const X0 = 1505;
const ORE_Y = 104;
const NODE = { x: 1577.4, y: 148.8, z: 153.7 };
const sheets = { recipe: "Copper Sheet", rate: 7.5 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 240, ingot: "Copper Ingot", south: sheets, north: sheets });
const boxAt = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

export const MINED = [NODE.x, NODE.y + 16, NODE.z + 1];
export const ORE_BOX = [X0 - 14, ORE_Y, P];
export const SHEET_BOXES = [boxAt("boxN"), boxAt("boxS")];

export default {
  name: "Eastern sheet works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(X0 - 22, ORE_Y - 30, 13, 9), force: true }],
  pieces: [
    { id: "miner", part: "miner3", ...NODE, yaw: 0, clock: 162, shards: true, force: true },
    { id: "mined", part: "box", x: MINED[0], y: MINED[1], z: MINED[2], yaw: 0, flatZ: MINED[2], force: true },
    { id: "ore", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: P, force: true },
    { id: "between", part: "poleAt", x: 1562, y: 55, z: 151 },
    ...works.pieces,
  ],
  belts: [
    { id: "toMined", from: "miner.Output0", to: "mined.Input0", query: "Conveyor Belt Mk.5", mode: "curve" },
    { id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: "Conveyor Belt Mk.3" },
    ...works.belts,
  ],
  wires: [
    // From the wire works' easternmost pole (specs/wire-works.mjs).
    { id: "feed", a: { x: 1597, y: 1, z: 158.5 }, b: "between" },
    { id: "toWorks", a: "between", b: "npb3" },
    { id: "wMiner", a: "spb3", b: "miner", rb: 3 },
    ...works.wires,
  ],
};
