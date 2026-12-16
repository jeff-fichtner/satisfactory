// The copper outpost (stretch pass 3): node 540 at the south-west corner of the copper terrace,
// with a cliff to its west, so its line runs east from the miner with its band to the north.
// 2 smelters, 4 wire constructors on a Mk.2 bus (120 a minute), 1 cable constructor that takes
// 60 of it; the other 60 runs on into the WIRE store beside the CABLE store at the line's end.
// Power comes from the junction pole below the factory's ledge, through the shed by the miner.
import { band, autoWire, cells, clear, shed } from "../kit.mjs";

const P = -12;
const MK2 = "Conveyor Belt Mk.2";
const node = [-333.28183593750003, 2316.2615625, -13.943503417968751];

const L = band("Cu", {
  node,
  P,
  flow: "E",
  row0: 14,
  // Beside the miner the pad keeps off its footprint: the light stands where the floor begins.
  light: [-3, 16],
  stages: [
    { name: "smelt", part: "smelter", recipe: "Copper Ingot", n: 2 },
    { name: "wire", part: "constructor", recipe: "Wire", n: 4, bus: MK2 },
    { name: "cable", part: "constructor", recipe: "Cable", n: 1 },
  ],
  store: { side: "S", label: "CABLE" },
  rest: { label: "WIRE" },
});

const power = shed("shed", { cell: [-340, 2300], P, front: "W", door: "S", doorEnd: "E" });

const poles = [
  ["N0", -330, 2293.5],
  ["N1", -318, 2293.5],
  ["N2", -302, 2293.5],
  ["N3", -286, 2293.5],
  ["N4", -270, 2293.5],
].map(([id, x, y]) => ({ id, part: "pole", x, y }));

// Label signs cost 3 Quartz Crystal each and Jeff has none: they wait in `later`.
const all = [...L.pieces, ...power.pieces, ...poles];
const later = all.filter((p) => p.part.startsWith("sign"));
const pieces = all.filter((p) => !later.includes(p));

// The old copper line, its stock moved to the yard first (boxes 9-11).
const old = [
  ["Build_MinerMk1_C", -333.28, 2316.26, -13.09],
  ["Build_SmelterMk1_C", -333.2, 2298.2, -12.7],
  ["Build_ConstructorMk1_C", -335.2, 2287.8, -12.6],
  ["Build_ConstructorMk1_C", -324.4, 2279.3, -12.6],
  ["Build_ConveyorAttachmentSplitter_C", -335.6, 2278.9, -11.1],
  ["Build_StorageContainerMk1_C", -312.9, 2279.1, -13.1],
  ["Build_StorageContainerMk1_C", -329.2, 2265.4, -11.7],
  ["Build_ConveyorBeltMk1_C", -333.2, 2296.2, -11.7],
  ["Build_ConveyorBeltMk1_C", -333.2, 2301.2, -11.7],
  ["Build_ConveyorBeltMk1_C", -335.7, 2284.8, -11.6],
  ["Build_ConveyorBeltMk1_C", -327.4, 2279.3, -11.6],
  ["Build_ConveyorBeltMk1_C", -321.4, 2279.3, -11.6],
  ["Build_ConveyorBeltMk1_C", -332.3, 2268.0, -10.7],
  ["Build_PowerPoleMk1_C", -340.6, 2306.4, -13.2],
  ["Build_PowerPoleMk1_C", -341.5, 2284.1, -12.1],
].map(([cls, x, y, z]) => ({ cls, x, y, z }));

export default {
  name: "Copper outpost",
  P,
  remove: old,
  pads: [{ id: "floor", t: 4, cells: clear(cells(-340, 2292, 11, 4), [{ x: [-338.8, -323.8], y: [2312.8, 2319.8] }]) }],
  pieces,
  later,
  belts: L.belts,
  wires: [
    // The junction pole below the factory's ledge; the old line's pole held its fourth socket.
    { id: "network", a: { x: -373.886, y: 2336.324, z: -17.608 }, b: power.feed, ra: 0.6, rb: 0.6 },
    ...power.wires,
    ...autoWire({ root: { ...power.out, r: 0.6 }, pieces, poles: poles.map((p) => p.id), consumers: L.consumers }),
  ],
};
