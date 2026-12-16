// The iron outpost (stretch pass 3): three normal nodes north of the HUB, each with its own line
// folded south of its miner, each ending in its store. Screws on the west node, plates on
// the other two (the middle line's store also holds the yard's Iron Rods). The screw line takes half its node's ore; a smelter west of it turns the
// other half into 30 Iron Ingots a minute for haul.mjs to share out. Power comes in from the biomass bank to the east
// through the shed in the north-east corner.
import { band, autoWire, cells, clear, shed } from "../kit.mjs";

const P = -37.5;
const MK2 = "Conveyor Belt Mk.2";
const nodeA = [-541.009609375, 2294.17015625, -38.4575];
const nodeB = [-516.4459765625, 2293.91390625, -38.4575];
const nodeC = [-490.77015625, 2317.0775, -38.4575];

const A = band("A", {
  node: nodeA,
  P,
  // The first rows sit on the pad grid: y 2308 for the west and middle lines, 2330.5 for the east.
  row0: 2308 - nodeA[1],
  stages: [
    { name: "smelt", part: "smelter", recipe: "Iron Ingot", n: 1 },
    { name: "rod", part: "constructor", recipe: "Iron Rod", n: 2 },
    { name: "screw", part: "constructor", recipe: "Screws", n: 3, bus: MK2 },
  ],
  store: { side: "S", label: "SCREWS" },
});

const B = band("B", {
  node: nodeB,
  P,
  row0: 2308 - nodeB[1],
  stages: [
    { name: "smelt", part: "smelter", recipe: "Iron Ingot", n: 2 },
    { name: "rod", part: "constructor", recipe: "Iron Plate", n: 4 },
  ],
  store: { side: "S", label: "IRON PLATE" },
});

// The east node's line turns its store inward: a rock stands where its bus would end.
const C = band("C", {
  node: nodeC,
  P,
  row0: 2330.5 - nodeC[1],
  stages: [
    { name: "smelt", part: "smelter", recipe: "Iron Ingot", n: 2 },
    { name: "plate", part: "constructor", recipe: "Iron Plate", n: 2 },
  ],
  store: { side: "in", label: "IRON PLATE" },
});

A.pieces.push(
  { id: "spare", part: "smelter", x: -550, y: 2308, yaw: 90, recipe: "Iron Ingot" },
  { id: "ingots", part: "box", x: -562, y: 2308, yaw: 90 },
);
A.belts.push(
  { id: "spare_in", from: "A.smelt1.split.Output2", to: "spare.Input0" },
  { id: "spare_out", from: "spare.Output2", to: "ingots.Input0" },
);

const power = shed("shed", { cell: [-472, 2316], P, front: "E", door: "S", doorEnd: "W" });

const poles = [
  ["W1", -545.5, 2312],
  ["W2", -545.5, 2326],
  ["W3", -545.5, 2346],
  ["AB1", -520.7, 2312],
  ["AB2", -520.7, 2326],
  ["AB3", -520.7, 2346],
  ["AB4", -520.7, 2319],
  // BC1 and BC4 stand on the ground beside the east miner, where the pad keeps off it.
  ["BC1", -495.6, 2314, -38.38],
  ["BC2", -495.6, 2336],
  ["BC4", -495.6, 2324, -38.56],
  ["BC3", -495.6, 2346],
  ["E1", -471, 2330],
  ["E2", -471, 2346],
  ["E3", -471, 2358],
].map(([id, x, y, z]) => ({ id, part: "pole", x, y, ...(z !== undefined && { z }) }));

// Label signs cost 3 Quartz Crystal each and Jeff has none: they wait in `later`.
const all = [...A.pieces, ...B.pieces, ...C.pieces, ...power.pieces, ...poles];
const later = all.filter((p) => p.part.startsWith("sign"));
const pieces = all.filter((p) => !later.includes(p));

// The pad stops short of the miners and keeps off the MAM and the rock at the south-east.
const keepOff = [
  { x: [-544.1, -537.9], y: [2289, 2303.7] },
  { x: [-519.5, -513.3], y: [2288.8, 2303.4] },
  { x: [-493.8, -487.7], y: [2312, 2326.6] },
  { x: [-550.8, -541.2], y: [2360, 2370] },
  { x: [-496, -486], y: [2363.5, 2380] },
];

export default {
  name: "Iron outpost",
  P,
  pads: [
    { id: "floor", t: 2, cells: clear([...cells(-544, 2308, 10, 8), ...cells(-536, 2372, 5, 1)], keepOff) },
    { id: "west", t: 2, cells: cells(-560, 2308, 2, 1), force: true },
  ],
  pieces,
  later,
  belts: [...A.belts, ...B.belts, ...C.belts],
  wires: [
    { id: "network", a: { x: -458, y: 2325, z: -30.5 }, b: power.feed, ra: 2, rb: 0.6 },
    ...power.wires,
    { id: "wSpare", a: "W1", b: "spare" },
    ...autoWire({
      root: { ...power.out, r: 0.6 },
      pieces,
      poles: poles.map((p) => p.id),
      consumers: [...A.consumers, ...B.consumers, ...C.consumers],
      // The MAM's pole: it carries the AWESOME Sink's line.
      taps: [{ id: "sink", at: { x: -550.3, y: 2349.5, z: -31.4 }, r: 0.6 }],
    }),
  ],
};
