// The limestone outpost (stretch pass 3): impure node 586 on the field west of the factory's
// ledge. Its miner keeps the old one's 150% clock (the old miner's power shard goes back in):
// 45 Limestone into one Concrete constructor, 15 Concrete a minute. The line runs west from the
// miner toward the stock yard, so its CONCRETE store ends beside the yard. Power comes from the
// iron outpost's south-east pole through the shed where the old line's box stood.
import { band, autoWire, cells, shed } from "../kit.mjs";

const P = -37.5;
// z: where the miner stands on this node, 1.3 m above the ground around it.
const node = [-433.2169140625, 2395.5346875, -36.974];

const L = band("Ls", {
  node,
  P,
  flow: "W",
  row0: 15,
  clock: 150,
  shards: true,
  stages: [{ name: "concrete", part: "constructor", recipe: "Concrete", n: 1 }],
  store: { side: "S", label: "CONCRETE" },
});

const power = shed("shed", { cell: [-464, 2388], P, front: "N", door: "W", doorEnd: "S" });
const poles = [{ id: "L1", part: "pole", x: -460, y: 2400 }];

// Label signs cost 3 Quartz Crystal each and Jeff has none: they wait in `later`.
const all = [...L.pieces, ...power.pieces, ...poles];
const later = all.filter((p) => p.part.startsWith("sign"));
const pieces = all.filter((p) => !later.includes(p));

// The old limestone line; its box's concrete is in yard box 12.
const old = [
  ["Build_MinerMk1_C", -433.22, 2395.53, -37.6],
  ["Build_ConstructorMk1_C", -448.8, 2389.9, -38.4],
  ["Build_StorageContainerMk1_C", -460.1, 2385.7, -38.4],
  ["Build_ConveyorBeltMk1_C", -440.7, 2392.8, -36.6],
  ["Build_ConveyorBeltMk1_C", -451.6, 2388.9, -37.4],
  ["Build_PowerPoleMk1_C", -445.8, 2383.0, -38.4],
  ["Build_PowerPoleMk1_C", -441.3, 2379.3, -38.3],
].map(([cls, x, y, z]) => ({ cls, x, y, z }));

export default {
  name: "Limestone outpost",
  P,
  remove: old,
  // The west column meets the stock yard's floor at the same height.
  pads: [{ id: "floor", t: 2, cells: cells(-472, 2388, 4, 4) }],
  pieces,
  later,
  belts: L.belts,
  wires: [
    // The iron outpost's pole E3, which has free sockets.
    { id: "network", a: { x: -471, y: 2358, z: -30.5 }, b: power.feed, ra: 0.6, rb: 0.6 },
    ...power.wires,
    ...autoWire({ root: { ...power.out, r: 0.6 }, pieces, poles: poles.map((p) => p.id), consumers: L.consumers }),
  ],
};
