// The caterium outpost on the plateau west of the steel basin: a Mk.2 miner's 120 caterium ore a minute
// on the normal node, three smelters and four Quickwire makers, 200 Quickwire a minute into one box at the
// line's north end, which haul.mjs empties. Power comes from the last plateau pole of the east line
// (specs/east-line.mjs).
import { band, autoWire, cells } from "../kit.mjs";

const P = 140.5;
const NODE = [1141.8, -170, 140.2];
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
// The east line's pole t8, at its top.
const LINE = { x: 1161, y: -189, z: 147.2, r: 1.5 };

const L = band("Ca", {
  node: NODE,
  P,
  flow: "N",
  row0: 13,
  stages: [
    { name: "smelt", part: "smelter", recipe: "Caterium Ingot", n: 3 },
    { name: "quick", part: "constructor", recipe: "Quickwire", n: 4, bus: MK3 },
  ],
  store: { side: "S", label: "QUICKWIRE" },
});
L.pieces.find((p) => p.id === "Ca.miner").part = "miner2";
// The ore bus carries over 60 a minute up to its second splitter, and the first belt climbs off the miner.
for (const id of ["Ca.smelt1.feed", "Ca.smelt2.feed"]) {
  L.belts.find((b) => b.id === id).query = MK2;
}
L.belts.find((b) => b.id === "Ca.smelt1.feed").mode = "curve";

const poles = [-181.5, -187, -198, -214, -230].map((y, i) => ({ id: `C${i}`, part: "pole", x: 1122.4, y }));
const held = (p) => (/splitter|merger/.test(p.part) ? p : p.id === "Ca.miner" ? { ...p, force: true } : { ...p, flatZ: P, force: true });
const pieces = [...L.pieces.filter((p) => !p.part.startsWith("sign")).map(held), ...poles];
const store = pieces.find((p) => p.id === "Ca.store");

export const QUICKWIRE_BOX = [store.x, store.y, P];

export default {
  name: "Caterium outpost",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1125, -240, 3, 8), force: true }],
  pieces,
  belts: L.belts,
  wires: autoWire({ root: LINE, pieces, poles: poles.map((p) => p.id), consumers: L.consumers }),
};
