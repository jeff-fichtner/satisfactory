// The sheet works: the normal copper node on the plateau between the framework works and the steel
// works, its line running west over the flat grass with its band to the south. A Mk.2 miner's 120 ore
// a minute, 4 smelters, 2 sheet presses and 4 wire machines: 20 Copper Sheet and 120 Wire a minute into
// one store at the west end, which haul.mjs and steward.mjs empty.
// Power comes from the framework works' line (its pole g2) by a pole on the grass between.
import { band, autoWire, cells } from "../kit.mjs";

const P = -24.5;
const MK2 = "Conveyor Belt Mk.2";

const L = band("Sh", {
  node: [-213.1, 2831.2, -25.3],
  P,
  flow: "W",
  row0: 13,
  stages: [
    { name: "smelt", part: "smelter", recipe: "Copper Ingot", n: 4, bus: MK2 },
    { name: "press", part: "constructor", recipe: "Copper Sheet", n: 6 },
  ],
  store: { side: "S", label: "SHEET AND WIRE" },
});
L.pieces.find((p) => p.id === "Sh.miner").part = "miner2";
for (const n of [3, 4, 5, 6]) {
  L.pieces.find((p) => p.id === `Sh.press${n}`).recipe = "Wire";
}
// The output bus ends with 140 a minute.
for (const id of ["Sh.press5.bus", "Sh.press6.bus"]) {
  L.belts.find((b) => b.id === id).query = MK2;
}
L.belts.find((b) => b.id === "Sh.store.feed").query = "Conveyor Belt Mk.3";
// The ore bus carries over 60 a minute up to its second splitter.
for (const id of ["Sh.smelt1.feed", "Sh.smelt2.feed"]) {
  L.belts.find((b) => b.id === id).query = MK2;
}

// The first belt climbs 0.8 m over 4 m.
L.belts.find((b) => b.id === "Sh.smelt1.feed").mode = "curve";

const poles = [-224, -240, -254, -266, -282, -298].map((x, i) => ({ id: `S${i}`, part: "pole", x, y: 2850.6 }));
const relay = { id: "relay", part: "poleAt", x: -318, y: 2836, z: -25.4 };

// Label signs cost 3 Quartz Crystal each, so they wait in `later`.
const all = [...L.pieces, ...poles, relay];
const later = all.filter((p) => p.part.startsWith("sign"));
const pieces = all.filter((p) => !later.includes(p));

export default {
  name: "Sheet works",
  P,
  pads: [{ id: "floor", t: 4, cells: cells(-305, 2832, 11, 3), force: true }],
  pieces,
  later,
  belts: L.belts,
  wires: [
    { id: "network", a: { x: -343.2, y: 2820, z: -20.5 }, b: "relay", ra: 1.5 },
    ...autoWire({ root: { x: relay.x, y: relay.y, z: relay.z + 7, r: 1.5 }, pieces, poles: poles.map((p) => p.id), consumers: L.consumers, reach: 40 }),
  ],
};
