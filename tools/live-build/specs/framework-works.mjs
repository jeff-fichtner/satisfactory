// The framework works: steel to Versatile Framework in one place, on the rock plateau at
// (-476, 2970). Two Mk.2 iron miners (120 a minute each) stand south of it; coal (240) crosses
// the gorge from the pure node on the ledge at (-661, 2969) on a Mk.3 trunk. Two lines stand side
// by side, 40 m apart, each with three foundries, two beam constructors and an assembler: together
// up to 240 steel, 60 Steel Beam and 10 frameworks a minute. haul.mjs brings the Modular Frames to
// a box beside each assembler; the beams pass through a box that can be drawn from.
// Everything flows north. The coal line runs 4 m over the iron line, so each foundry's coal
// slopes down to it across the iron belt. A chain of splitters hands coal to each foundry in turn;
// what the first ones cannot take goes on to the next.
import { cells } from "../kit.mjs";

const P = -24;
const HIGH = P + 5;
const LOW = P + 3.5;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";

// The coal trunk's joints, each on its own small pad with a pole that carries the miner's power.
const TRUNK_YAW = 15.2;
const joints = [
  { id: "t1", x: -612.9, y: 2979.5, z: -45.7 },
  { id: "t2", x: -572.9, y: 2990.4, z: -32.3 },
  { id: "t3", x: -533, y: 3001.2, z: HIGH },
];

/** One line from three foundries to its store of frameworks, its centre at x; `k` ends its ids. */
function line(k, x) {
  return {
    pads: [
      { id: `foundries${k}`, t: 4, cells: cells(x - 16, 2996, 5, 2), force: true },
      { id: `line${k}`, t: 4, cells: cells(x - 8, 2924, 3, 9), force: true },
      { id: `framesBox${k}`, t: 4, cells: [[x + 16, 2956]], force: true },
    ],
    pieces: [
      ...[1, 2, 3].map((n) => ({ id: `f${n}${k}`, part: "foundry", x: x - 26 + 12 * n, y: 2997, yaw: 180, recipe: "Steel Ingot" })),
      { id: `steelIn${k}`, part: "merger", x, y: 2988, yaw: -90 },
      { id: `steelOut${k}`, part: "splitter", x, y: 2983, yaw: -90 },
      { id: `beam1${k}`, part: "constructor", x: x - 8, y: 2973, yaw: 180, recipe: "Steel Beam" },
      { id: `beam2${k}`, part: "constructor", x: x + 8, y: 2973, yaw: 180, recipe: "Steel Beam" },
      { id: `beamsIn${k}`, part: "merger", x, y: 2964, yaw: -90 },
      { id: `beams${k}`, part: "box", x, y: 2956, yaw: 180 },
      { id: `frames${k}`, part: "box", x: x + 14, y: 2956, yaw: 90 },
      { id: `vf${k}`, part: "assembler", x: x + 2, y: 2940, yaw: 180, recipe: "Versatile Framework" },
      { id: `vfOut${k}`, part: "box", x: x + 2, y: 2927, yaw: 180 },
      { id: `p1${k}`, part: "pole", x: x - 8, y: 2998 },
      { id: `p2${k}`, part: "pole", x: x + 4.3, y: 2998 },
      { id: `p3${k}`, part: "pole", x, y: 2975 },
      { id: `p4${k}`, part: "pole", x: x - 5.5, y: 2956 },
    ],
    belts: [
      { id: `steelF1${k}`, from: `f1${k}.Output2`, to: `steelIn${k}.Input3` },
      { id: `steelF2${k}`, from: `f2${k}.Output2`, to: `steelIn${k}.Input1` },
      { id: `steelF3${k}`, from: `f3${k}.Output2`, to: `steelIn${k}.Input2` },
      { id: `steel${k}`, from: `steelIn${k}.Output1`, to: `steelOut${k}.Input1`, query: MK2 },
      { id: `steelB1${k}`, from: `steelOut${k}.Output3`, to: `beam1${k}.Input0` },
      { id: `steelB2${k}`, from: `steelOut${k}.Output2`, to: `beam2${k}.Input0` },
      { id: `beamB1${k}`, from: `beam1${k}.Output0`, to: `beamsIn${k}.Input3` },
      { id: `beamB2${k}`, from: `beam2${k}.Output0`, to: `beamsIn${k}.Input2` },
      { id: `beamsBox${k}`, from: `beamsIn${k}.Output1`, to: `beams${k}.Input0` },
      { id: `vfBeams${k}`, from: `beams${k}.Output1`, to: `vf${k}.Input0` },
      { id: `vfFrames${k}`, from: `frames${k}.Output1`, to: `vf${k}.Input1` },
      { id: `vfStore${k}`, from: `vf${k}.Output0`, to: `vfOut${k}.Input0` },
    ],
    wires: [
      { id: `wVf${k}`, a: `p4${k}`, b: `vf${k}` },
      { id: `p43${k}`, a: `p4${k}`, b: `p3${k}` },
      { id: `wB1${k}`, a: `p3${k}`, b: `beam1${k}` },
      { id: `wB2${k}`, a: `p3${k}`, b: `beam2${k}` },
      { id: `p32${k}`, a: `p3${k}`, b: `p2${k}` },
      { id: `wF3${k}`, a: `p2${k}`, b: `f3${k}` },
      { id: `p21${k}`, a: `p2${k}`, b: `p1${k}` },
      { id: `wF1${k}`, a: `p1${k}`, b: `f1${k}` },
      { id: `wF2${k}`, a: `p1${k}`, b: `f2${k}` },
    ],
  };
}

const west = line("", -476);
const east = line("e", -436);

const pieces = [
  { id: "mA", part: "miner2", x: -504.1, y: 3028.7, z: -25.8, yaw: 180, force: true },
  { id: "mB", part: "miner2", x: -449.2, y: 3022.7, z: -25.4, yaw: 180, force: true },
  { id: "mC", part: "miner2", x: -660.8, y: 2968.7, z: -61, yaw: -90, force: true },
  ...joints.map((j) => ({ ...j, part: "merger", yaw: TRUNK_YAW, force: true })),
  // Iron: the west miner feeds the west line's first two foundries and passes the rest to the third,
  // whose merger takes what it still lacks from the east miner. That one's splitter feeds the east
  // line's three foundries.
  { id: "iron1", part: "splitter", x: -488, y: 3006, yaw: 0 },
  { id: "iron2", part: "splitter", x: -476, y: 3006, yaw: 0 },
  { id: "iron3", part: "merger", x: -464, y: 3006, yaw: -90 },
  { id: "iron4", part: "splitter", x: -448, y: 3006, yaw: -90 },
  { id: "iron5", part: "splitter", x: -436, y: 3006, yaw: 0 },
  { id: "coal1", part: "splitter", x: -492, y: 3017, z: HIGH, yaw: 0, force: true },
  { id: "coal2", part: "splitter", x: -480, y: 3017, z: HIGH, yaw: 0, force: true },
  { id: "coal3", part: "splitter", x: -468, y: 3017, z: HIGH, yaw: 0, force: true },
  // In front of the east miner, which stands where the first three's row would go on; nearer the
  // foundries, so lower, or the belts down to them would be too steep.
  { id: "coal4", part: "splitter", x: -452, y: 3011, z: LOW, yaw: 0, force: true },
  { id: "coal5", part: "splitter", x: -440, y: 3011, z: LOW, yaw: 0, force: true },
  ...west.pieces,
  ...east.pieces,
  { id: "p5", part: "pole", x: -457, y: 2952.7 },
  ...joints.map((j, i) => ({ id: `q${i + 1}`, part: "pole", x: j.x - 0.8, y: j.y + 2.9, z: j.z - 1 })),
  // Power comes from the SAM mine's outer pole, over open ground.
  { id: "g1", part: "poleAt", x: -299.4, y: 2746, z: -19.6 },
  { id: "g2", part: "poleAt", x: -343.2, y: 2820, z: -27.5 },
  { id: "g3", part: "poleAt", x: -387, y: 2894, z: -25.8 },
];

export default {
  name: "Framework works",
  P,
  pads: [
    ...west.pads,
    ...east.pads,
    ...joints.map((j) => ({ id: `${j.id}pad`, t: 2, P: j.z - 1, yaw: TRUNK_YAW, cells: [[j.x, j.y]], force: true })),
  ],
  pieces,
  belts: [
    { id: "trunk1", from: "mC.Output0", to: "t1.Input1", query: MK3, force: true },
    { id: "trunk2", from: "t1.Output1", to: "t2.Input1", query: MK3, force: true },
    { id: "trunk3", from: "t2.Output1", to: "t3.Input1", query: MK3, force: true },
    { id: "trunk4", from: "t3.Output1", to: "coal1.Input1", query: MK3, mode: "curve", force: true },
    { id: "coal12", from: "coal1.Output1", to: "coal2.Input1", query: MK3, force: true },
    { id: "coal23", from: "coal2.Output1", to: "coal3.Input1", query: MK3, force: true },
    { id: "coal34", from: "coal3.Output1", to: "coal4.Input1", query: MK2, force: true },
    { id: "coal45", from: "coal4.Output1", to: "coal5.Input1", query: MK2, force: true },
    { id: "coalF1", from: "coal1.Output3", to: "f1.Input0", force: true },
    { id: "coalF2", from: "coal2.Output3", to: "f2.Input0", force: true },
    { id: "coalF3", from: "coal3.Output3", to: "f3.Input0", force: true },
    { id: "coalF4", from: "coal4.Output3", to: "f1e.Input0", force: true },
    { id: "coalF5", from: "coal5.Output3", to: "f2e.Input0", force: true },
    { id: "coalF6", from: "coal5.Output1", to: "f3e.Input0", force: true },
    { id: "ironA", from: "mA.Output0", to: "iron1.Input1", query: MK2, force: true },
    { id: "ironB", from: "mB.Output0", to: "iron4.Input1", query: MK2, mode: "curve", force: true },
    { id: "iron43", from: "iron4.Output3", to: "iron3.Input2", force: true },
    { id: "iron45", from: "iron4.Output2", to: "iron5.Input1", force: true },
    { id: "ironF1", from: "iron1.Output3", to: "f1.Input1" },
    { id: "ironF3", from: "iron3.Output1", to: "f3.Input1" },
    { id: "iron12", from: "iron1.Output1", to: "iron2.Input1", query: MK2 },
    { id: "iron23", from: "iron2.Output1", to: "iron3.Input3" },
    { id: "ironF2", from: "iron2.Output3", to: "f2.Input1" },
    { id: "ironF4", from: "iron4.Output1", to: "f1e.Input1" },
    { id: "ironF5", from: "iron5.Output3", to: "f2e.Input1" },
    { id: "ironF6", from: "iron5.Output1", to: "f3e.Input1" },
    ...west.belts,
    ...east.belts,
  ],
  wires: [
    { id: "grid", a: { x: -255.6, y: 2672.1, z: -19.9 }, b: "g1", ra: 1 },
    { id: "g12", a: "g1", b: "g2" },
    { id: "g23", a: "g2", b: "g3" },
    { id: "g3p5", a: "g3", b: "p5" },
    { id: "p54", a: "p5", b: "p4" },
    { id: "p54e", a: "p5", b: "p4e" },
    ...west.wires,
    ...east.wires,
    { id: "wMB", a: "p2", b: "mB", rb: 2.5 },
    { id: "p1q3", a: "p1", b: "q3" },
    { id: "wMA", a: "q3", b: "mA", rb: 2.5 },
    { id: "q32", a: "q3", b: "q2" },
    { id: "q21", a: "q2", b: "q1" },
    { id: "wMC", a: "q1", b: "mC", rb: 2.5 },
  ],
};
