// The beam works, on the flat by the six pure iron nodes north of the canyon: five foundries make 225
// Steel Ingot a minute, and each feeds one maker: four of Steel Pipe, 80 a minute, and one of Steel Beam,
// 11 a minute, into one box. The coal is hauled in from the basin's coal outpost
// (specs/coal-outpost.mjs). South of it on its shelf the beam row cases the beams in concrete. The
// hauler (haul.mjs) reads what it needs from here.
import { cells, boxFedRow, steelLine } from "../kit.mjs";

const P = 107;
const IRON = { x: 645.8, y: -713.9, z: 106.4 };
const mill = steelLine({ node: IRON, x0: 628, y: IRON.y, P, makers: ["Steel Beam", "Steel Pipe", "Steel Pipe", "Steel Pipe", "Steel Pipe"] });

export const COAL_BOX = mill.coal;
export const BEAM_BOX = mill.store;

export const PLACE = { part: "assembler", x0: 580, row: -654, P: 114 };
export const CASED = { recipe: "Encased Industrial Beam", parts: [["Steel Beam", 24, 72], ["Concrete", 48, 144]] };
export const ROW = boxFedRow([{ id: "cased1", ...CASED }, { id: "cased2", ...CASED }, { id: "cased3", ...CASED }], PLACE);

// Along the line from the east line's pole t2 (specs/east-line.mjs), down into the canyon and out again.
const LINE = [[684, -216, 131.9], [680, -300, 147.9], [677, -384, 141.9], [674, -430, 61.3], [669, -515, 58.2], [663, -600, 63.5], [661, -662, 102.4], [652, -700, 106.2]];

export default {
  name: "Beam works",
  P,
  pads: [
    ...mill.pads,
    { id: "shelf", t: 4, P: 114, cells: cells(578, -680.5, 5, 7), force: true },
  ],
  pieces: [
    ...LINE.map(([x, y, z], i) => ({ id: `line${i}`, part: "poleAt", x, y, z })),
    ...mill.pieces,
    ...ROW.pieces,
  ],
  belts: [...mill.belts, ...ROW.belts],
  wires: [
    { id: "feed", a: { x: 689, y: -126, z: 138.1 }, b: "line0" },
    ...LINE.slice(1).map((_, i) => ({ id: `lineW${i + 1}`, a: `line${i}`, b: `line${i + 1}` })),
    { id: "toWorks", a: `line${LINE.length - 1}`, b: "p0" },
    { id: "wMiner", a: `line${LINE.length - 1}`, b: "ironMiner" },
    { id: "toRow", a: `line${LINE.length - 2}`, b: "cased3_pole" },
    ...mill.wires,
    ...ROW.wires,
  ],
};
