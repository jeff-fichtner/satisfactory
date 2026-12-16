// The second wire works, west of the rod works: a pure copper node, eight smelters and sixteen wire
// makers give 480 Wire a minute, half into each box. A storey over them does the same with ore the hauler (haul.mjs) brings
// from the mines.
import { cells, smeltery } from "../kit.mjs";

const P = 99;
const X0 = 590;
const NODE = { x: 561.1, y: -859.7, z: 99.4 };
const MK3 = "Conveyor Belt Mk.3";
const wire = { recipe: "Wire", rate: 30 };
const works = smeltery({ x0: X0, oreY: NODE.y, P, ore: 240, ingot: "Copper Ingot", south: wire, north: wire });

const UPPER = P + 18;
const upper = smeltery({ id: "u", x0: X0, oreY: NODE.y, P: UPPER, ore: 240, ingot: "Copper Ingot", south: wire, north: wire });
export const ORE_BOX = [X0 - 14, NODE.y, UPPER];

const boxes = ({ pieces }, z) => pieces.filter(({ part }) => part === "box").map(({ x, y }) => [x, Math.round(y * 10) / 10, z]);
export const WIRE_BOXES = [...boxes(works, P), ...boxes(upper, UPPER)];

export default {
  name: "Wire works north",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: [...cells(X0 - 6, NODE.y - 28, 10, 8), [X0 - 14, NODE.y - 28], [X0 - 22, NODE.y - 28]], force: true },
    { id: "upperFloor", t: 4, P: UPPER, cells: cells(X0 - 22, NODE.y - 30, 13, 9), force: true },
  ],
  pieces: [{ id: "miner", part: "miner2", ...NODE, yaw: -90, force: true }, ...works.pieces, ...[{ id: "uin", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: UPPER, force: true }, ...upper.pieces].map((p) => ({ ...p, P: UPPER }))],
  belts: [{ id: "oreIn", from: "miner.Output0", to: "ore0.Input1", query: MK3, mode: "curve", force: true }, ...works.belts, { id: "uoreIn", from: "uin.Output1", to: "uore0.Input1", query: MK3 }, ...upper.belts],
  wires: [
    // From the rod works' first pole north of its ore line (specs/rod-works.mjs).
    { id: "feed", a: { x: 689, y: -869, z: 104 }, b: "npb3" },
    { id: "wMiner", a: "npa0", b: "miner" },
    ...works.wires,
    { id: "ufeed", a: "npb3", b: "unpb3" },
    ...upper.wires,
  ],
};
