// The northern quickwire works, on the flat ground north of the computer works: eight smelters and sixteen
// Quickwire makers (kit.mjs, smeltery) on 360 caterium ore a minute give 600 Quickwire a minute, half into each
// box. haul.mjs brings the ore the other works leave over and takes the Quickwire away.
import { cells, smeltery } from "../kit.mjs";

const P = 104;
const X0 = 1234;
const ORE_Y = 1012;
const quickwire = { recipe: "Quickwire", rate: 37.5 };
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 360, ingot: "Caterium Ingot", south: quickwire, north: quickwire });
const boxAt = (id) => { const { x, y } = works.pieces.find((p) => p.id === id); return [x, y, P]; };

export const ORE_BOX = [X0 - 14, ORE_Y, P];
export const QUICKWIRE_BOXES = [boxAt("boxN"), boxAt("boxS")];

export default {
  name: "Northern quickwire works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(X0 - 22, ORE_Y - 30, 13, 9), force: true }],
  pieces: [
    { id: "ore", part: "box", x: ORE_BOX[0], y: ORE_BOX[1], yaw: -90, flatZ: P, force: true },
    ...works.pieces,
  ],
  belts: [{ id: "oreIn", from: "ore.Output1", to: "ore0.Input1", query: "Conveyor Belt Mk.4" }, ...works.belts],
  wires: [
    // From the first pole of the computer works' Silica row (specs/computer-works.mjs).
    { id: "feed", a: { x: 1225.3, y: 1078.3, z: 111 }, b: "npa0" },
    ...works.wires,
  ],
};
