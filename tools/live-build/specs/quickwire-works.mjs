// The quickwire works, on the sand south of the nitrogen wells: eight smelters and sixteen Quickwire makers
// (kit.mjs, smeltery) on 360 caterium ore a minute give 600 Quickwire a minute, half into each box. haul.mjs
// brings the ore from the eastern outpost (specs/caterium-east.mjs) and takes the Quickwire away.
import { cells, smeltery } from "../kit.mjs";

const P = 102;
const X0 = 790;
const ORE_Y = 1140;
const quickwire = { recipe: "Quickwire", rate: 37.5 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 360, ingot: "Caterium Ingot", south: quickwire, north: quickwire });
const boxAt = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

export const ORE_BOX = [X0 - 14, ORE_Y, P];
export const QUICKWIRE_BOXES = [boxAt("boxN"), boxAt("boxS")];

export default {
  name: "Quickwire works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(768, 1110, 13, 9), force: true }],
  pieces: [
    { id: "ore", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: P, force: true },
    ...works.pieces,
  ],
  belts: [{ id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: "Conveyor Belt Mk.4" }, ...works.belts],
  wires: [
    // From the last pole of the south line (specs/south-line.mjs).
    { id: "feed", a: { x: 760, y: 1060, z: 111 }, b: "npa0" },
    ...works.wires,
  ],
};
