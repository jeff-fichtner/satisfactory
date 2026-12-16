// The west copper outpost: the normal node on the meadow west of the coal plants' lake, its line
// running north from the miner with its band to the west. 2 smelters, 4 wire constructors on a
// Mk.2 bus: 120 Wire a minute into the WIRE store, which haul.mjs empties. The rows start 22 m from
// the node, clear of Jeff's Craft Bench and Equipment Workshop on the grass beside the miner.
// The miner is a Mk.2 (120 ore a minute) on a Mk.2 ore bus: the two smelters take half, and the last
// splitter's free side passes the rest to the ORE box on the east, for the sheet press.
// Power comes from Jeff's coal plant by a pole on the plateau between.
import { band, autoWire, cells } from "../kit.mjs";

const P = -35.5;
const node = [-942.66, 1658.4, -37.3];

const L = band("Cw", {
  node,
  P,
  flow: "N",
  row0: 22,
  light: [3.2, 11.4],
  stages: [
    { name: "smelt", part: "smelter", recipe: "Copper Ingot", n: 2 },
    { name: "wire", part: "constructor", recipe: "Wire", n: 4, bus: "Conveyor Belt Mk.2" },
  ],
  store: { side: "S", label: "WIRE" },
});

const MK2 = "Conveyor Belt Mk.2";
L.pieces.find((p) => p.id === "Cw.miner").part = "miner2";
for (const id of ["Cw.smelt1.feed", "Cw.smelt2.feed"]) {
  L.belts.find((b) => b.id === id).query = MK2;
}
L.pieces.push({ id: "ore", part: "box", x: -933.7, y: 1630.4, yaw: -90 });
L.belts.push({ id: "ore_in", from: "Cw.smelt2.split.Output2", to: "ore.Input0" });

const poles = [1638, 1624, 1608, 1592].map((y, i) => ({ id: `W${i}`, part: "pole", x: -962.4, y }));
const ridge = { id: "ridge", part: "pole", x: -915, y: 1545, z: -29.5 };

// Label signs cost 3 Quartz Crystal each and Jeff has 2: they wait in `later`.
const all = [...L.pieces, ...poles, ridge];
const later = all.filter((p) => p.part.startsWith("sign"));
const pieces = all.filter((p) => !later.includes(p));

export default {
  name: "Copper outpost, west",
  P,
  pads: [
    { id: "floor", t: 4, cells: [[-943.2, 1646.4], [-935.2, 1630.4], [-927.2, 1630.4], ...cells(-959.2, 1590.4, 3, 7)], force: true },
    // The meadow drops into a hollow under the last two rows.
    { id: "under", t: 4, P: P - 4, cells: [...cells(-959.2, 1590.4, 3, 1), ...cells(-951.2, 1598.4, 2, 1)], force: true },
    { id: "foot", t: 4, P: P - 8, cells: cells(-959.2, 1590.4, 3, 1), force: true },
  ],
  pieces,
  later,
  belts: L.belts,
  wires: [
    { id: "network", a: { x: -847.05, y: 1517.93, z: -41.1 }, b: "ridge", ra: 1 },
    ...autoWire({ root: { x: ridge.x, y: ridge.y, z: ridge.z + 7, r: 1.5 }, pieces, poles: poles.map((p) => p.id), consumers: L.consumers, reach: 40 }),
  ],
};
