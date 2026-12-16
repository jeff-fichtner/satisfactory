// The eastern quickwire works, on the sand east of the rocket works: eight smelters and sixteen Quickwire makers
// (kit.mjs, smeltery) on 240 caterium ore a minute give 400 Quickwire a minute, half into each box. haul.mjs
// brings the ore, what the eastern outpost has to spare and 120 a minute from a mine of its own beside the south
// line, and takes the Quickwire away.
import { cells, smeltery } from "../kit.mjs";

const P = 104;
const X0 = 1112;
const ORE_Y = 1190;
const quickwire = { recipe: "Quickwire", rate: 25 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 240, ingot: "Caterium Ingot", south: quickwire, north: quickwire });
const boxAt = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

const NODE = { x: 903.8, y: 807.1, z: 101.2 };
export const MINED = [NODE.x, NODE.y + 16, NODE.z + 1];
export const ORE_BOX = [X0 - 14, ORE_Y, P];
export const QUICKWIRE_BOXES = [boxAt("boxN"), boxAt("boxS")];

export default {
  name: "Eastern quickwire works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(X0 - 22, ORE_Y - 30, 13, 9), force: true }],
  pieces: [
    { id: "ore", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: P, force: true },
    ...works.pieces,
    { id: "miner", part: "miner2", ...NODE, yaw: 0, force: true },
    { id: "mined", part: "box", x: MINED[0], y: MINED[1], z: MINED[2], yaw: 0, flatZ: MINED[2], force: true },
    { id: "minePole", part: "poleAt", x: 832, y: 818, z: 110 },
    // On the rocket works' cable floor (specs/rocket-works.mjs).
    { id: "mid", part: "pole", x: 1020, y: 1224, z: 107 },
  ],
  belts: [{ id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: "Conveyor Belt Mk.3" }, { id: "mineOut", from: "miner.Output0", to: "mined.Input0", query: "Conveyor Belt Mk.2", mode: "curve" }, ...works.belts],
  wires: [
    // From the rocket works' first cable pole.
    { id: "feed", a: { x: 956.3, y: 1250.3, z: 114 }, b: "mid" },
    { id: "toWorks", a: "mid", b: "npa0" },
    // From the south line's pole at y 828 (specs/south-line.mjs).
    { id: "toMine", a: { x: 760, y: 828, z: 134 }, b: "minePole" },
    { id: "wMiner", a: "minePole", b: "miner" },
    ...works.wires,
  ],
};
