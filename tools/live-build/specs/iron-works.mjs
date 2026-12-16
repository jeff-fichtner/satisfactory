// The iron works, on the low flat south of the plateau: eight smelters make 240 Iron Ingot a minute,
// and from them come 160 Iron Plate, half into each box. The ore is mined on the
// plateau, 45 m up, and the hauler brings it from the box beside the miner to the box at the works.
import { cells, smeltery } from "../kit.mjs";

const P = 113;
const ORE_Y = 172;
const X0 = 1330;
const NODE = { x: 1249.3, y: 52.3, z: 155.7 };
const MK3 = "Conveyor Belt Mk.3";
const plates = { recipe: "Iron Plate", rate: 10 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 240, ingot: "Iron Ingot", south: plates, north: plates });

export default {
  name: "Iron works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: [...cells(1324, 144, 10, 8), [1316, 144], [1308, 144], [1316, 168], [1316, 176]], force: true },
    { id: "mine", t: 1, P: NODE.z, cells: [[1264, NODE.y], [1272, NODE.y]], force: true },
  ],
  pieces: [
    { id: "mined", part: "box", x: 1267, y: NODE.y, z: NODE.z, yaw: -90, flatZ: NODE.z, force: true },
    { id: "ore", part: "box", x: X0 - 9, y: ORE_Y, yaw: -90, flatZ: P, force: true },
    ...works.pieces,
    { id: "v1", part: "pole", x: 1330, y: 60, z: 148, force: true },
    { id: "v2", part: "pole", x: 1318, y: 137, z: 111, force: true },
    { id: "miner", part: "miner2", ...NODE, yaw: -90, force: true },
  ],
  belts: [
    { id: "mineOut", from: "miner.Output0", to: "mined.Input0", query: MK3, mode: "curve", force: true },
    { id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: MK3 },
    ...works.belts,
  ],
  wires: [
    // From the plateau pole of the east frame works' ore miner (specs/east-frames.mjs).
    { id: "u1v", a: { x: 1345, y: -35, z: 170 }, b: "v1" },
    { id: "wMiner", a: "v1", b: "miner" },
    { id: "v12", a: "v1", b: "v2" },
    { id: "v2n", a: "v2", b: "npa0" },
    ...works.wires,
  ],
};
