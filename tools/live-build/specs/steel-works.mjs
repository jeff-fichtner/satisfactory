// The steel works: on the flat meadow south-east of the base (ground -11.3), where two normal
// iron nodes sit 17 m apart, each under a Mk.2 miner. The coal comes from the pure node on the mesa
// 170 m east, 240 a minute: dropped 27 m down the mesa's west face by a lift, carried on a Mk.3 trunk
// and split in two at j2, one Mk.2 belt to the south half and one to the north row. A lift folds back on itself, so its foot faces the mesa:
// two mergers at the cliff foot turn the coal round.
// The mod cannot join a belt to a belt, so the trunk runs merger to merger, each leg under the
// 56 m limit, on small pads that step down to the meadow.
// 45 iron + 45 coal -> 45 Steel Ingot per foundry -> 11.25 Steel Beam per constructor, a minute.
// The first box keeps its beams for building; the second passes them on to an assembler making
// Versatile Framework, with the Modular Frames brought to a box beside it by hand.
// The pipe line south of the works takes the coal the first two foundries leave (about 30 a minute)
// from a splitter on the trunk, and half the ore of the second miner, a Mk.2: its foundry feeds
// one Steel Pipe maker, about 20 a minute.
// The north row: two foundries on the first iron miner's spare ore, feeding three Steel Pipe makers,
// 60 a minute. Its coal runs 2.5 m over its iron, so each foundry's coal slopes down across it.
// The first foundry's steel is shared: a third foundry north of the line casts Iron Plate from 15
// Steel Ingots and 15 Iron Ingots a minute (45 plates), and its maker takes the rest. haul.mjs
// brings the Iron Ingots and fetches the plates.
import { cells } from "../kit.mjs";

const P = -10;

// The drop lift's foot: its axis 3 m out from the mesa merger, 27 m below it.
const FOOT = { x: 147, y: 2807.9, z: 2.5 };
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";

// The north row's pipe makers, and its floor.
const NORTH = [-60, -68, -76];
const NORTH_FLOOR = [...cells(-85, 2789, 4, 1), ...cells(-77, 2797, 7, 2), ...cells(-53, 2813, 4, 1)];

const pieces = [
  // Iron, coal and the two foundries. All face west (yaw 90): output toward -x.
  { id: "mA", part: "miner2", x: 5.72, y: 2838.02, z: -10.78, yaw: 90 },
  { id: "mB", part: "miner2", x: -11.26, y: 2853.01, z: -11.16, yaw: 90 },
  { id: "mC", part: "miner2", x: 171.64, y: 2807.88, z: 29.44, yaw: 90 },
  { id: "f1", part: "foundry", x: -40, y: 2840, yaw: 90, recipe: "Steel Ingot" },
  { id: "f2", part: "foundry", x: -40, y: 2851, yaw: 90, recipe: "Steel Ingot" },
  { id: "beam1", part: "constructor", x: -55, y: 2838, yaw: 90, recipe: "Steel Beam" },
  { id: "beam2", part: "constructor", x: -55, y: 2849, yaw: 90, recipe: "Steel Beam" },
  { id: "box1", part: "box", x: -68, y: 2838, yaw: 90 },
  { id: "box2", part: "box", x: -68, y: 2849, yaw: 90 },
  // Versatile Framework: beams from box2, frames from the box south of it.
  { id: "vf", part: "assembler", x: -84, y: 2851, yaw: 90, recipe: "Versatile Framework" },
  { id: "frames", part: "box", x: -62, y: 2855.5, yaw: 90 },
  { id: "vfOut", part: "box", x: -97, y: 2851, yaw: 90 },
  // Plates: steel from the splitter on the first line, iron from the box east of it.
  { id: "share", part: "splitter", x: -47, y: 2838, yaw: 180 },
  { id: "cast", part: "foundry", x: -58, y: 2828, yaw: 90, alternate: "Steel Cast Plate" },
  { id: "ingots", part: "box", x: -41, y: 2826, yaw: 90 },
  { id: "plates", part: "box", x: -68, y: 2826, yaw: 90 },
  // Pipes: the fourth foundry and its maker.
  { id: "ironB2", part: "splitter", x: -26, y: 2853, yaw: 180 },
  { id: "f4", part: "foundry", x: -34, y: 2868, yaw: 90, recipe: "Steel Ingot", clock: 67 },
  { id: "pipes", part: "constructor", x: -46, y: 2866, yaw: 90, recipe: "Steel Pipe" },
  { id: "pipesOut", part: "box", x: -57, y: 2866, yaw: 90 },
  { id: "j4", part: "merger", x: 21, y: 2870, z: -4, yaw: 180, force: true },
  { id: "w6", part: "pole", x: -39.5, y: 2861 },
  // The north row.
  { id: "ironA1", part: "splitter", x: -31, y: 2838, yaw: 180 },
  { id: "iron5", part: "splitter", x: -31, y: 2814, yaw: -90 },
  { id: "iron6", part: "splitter", x: -31, y: 2802, yaw: -90 },
  { id: "j5", part: "merger", x: 50, y: 2810, z: -3, yaw: 180, force: true },
  { id: "j6", part: "merger", x: -1, y: 2810, z: -6.5, yaw: 180, force: true },
  { id: "coalN5", part: "splitter", x: -26, y: 2810, z: P + 3.5, yaw: 180, force: true },
  { id: "coalN6", part: "splitter", x: -26, y: 2798, z: P + 3.5, yaw: -90, force: true },
  { id: "f5", part: "foundry", x: -40, y: 2812, yaw: 90, recipe: "Steel Ingot" },
  { id: "f6", part: "foundry", x: -40, y: 2800, yaw: 90, recipe: "Steel Ingot" },
  { id: "steelN", part: "merger", x: -53, y: 2804, yaw: 180 },
  ...NORTH.map((x, i) => ({ id: `toN${i + 1}`, part: "splitter", x, y: 2804, yaw: 180 })),
  ...NORTH.map((x, i) => ({ id: `pipeN${i + 1}`, part: "constructor", x, y: 2796, yaw: 180, recipe: "Steel Pipe" })),
  ...NORTH.map((x, i) => ({ id: `outN${i + 1}`, part: "merger", x, y: 2788, yaw: 180 })),
  { id: "pipesN", part: "box", x: -84.5, y: 2788, yaw: 90 },
  { id: "n1", part: "pole", x: -38, y: 2806 },
  { id: "n2", part: "pole", x: -70, y: 2807.5 },
  // The coal trunk's joints, heading west, then the splitter that shares it between the foundries.
  { id: "j0", part: "merger", x: 151, y: 2807.9, z: 29.5, yaw: 180 },
  { id: "c1", part: "merger", x: 151, y: 2807.9, z: 2.5, yaw: 90 },
  { id: "c2", part: "merger", x: 151, y: 2812, z: 2.5, yaw: 180 },
  { id: "j1", part: "merger", x: 96, y: 2812, z: 2, yaw: 180 },
  { id: "j2", part: "splitter", x: 50, y: 2826, z: -1.5, yaw: 180 },
  { id: "j3", part: "splitter", x: 21, y: 2844, z: 1, yaw: 180 },
  { id: "split", part: "splitter", x: -25, y: 2844, yaw: 180 },
  // Power: in from the pit's network by poles on the ground, then round the works and out
  // along the trunk's pads to the mesa.
  { id: "g1", part: "pole", x: -230, y: 2708, z: -28.6 },
  { id: "g2", part: "pole", x: -165, y: 2760, z: -23.2 },
  { id: "g3", part: "pole", x: -90, y: 2812, z: -11.35 },
  { id: "w1", part: "pole", x: -47, y: 2843.5 },
  { id: "w2", part: "pole", x: -61.5, y: 2843.5 },
  { id: "w3", part: "pole", x: -21, y: 2847 },
  { id: "e1", part: "pole", x: 48, y: 2823, z: -2.5 },
  { id: "e2", part: "pole", x: 94, y: 2809, z: 1 },
  { id: "e3", part: "pole", x: 155, y: 2810.5, z: 28.5 },
  { id: "w4", part: "pole", x: -78, y: 2844.5 },
  { id: "w5", part: "pole", x: -63.5, y: 2820.5 },
  // Its head looks south over the works, and it links the two sides of them.
  { id: "light", part: "light", x: -61.5, y: 2835.5, yaw: 0 },
];

export default {
  name: "Steel works",
  P,
  pads: [
    { id: "floor", t: 2, cells: cells(-72, 2838, 7, 3) },
    { id: "vf", t: 2, cells: cells(-104, 2846, 4, 2) },
    { id: "cast", t: 2, cells: cells(-72, 2822, 5, 2) },
    { id: "pipes", t: 2, cells: cells(-60, 2862, 5, 2), force: true },
    { id: "north", t: 2, cells: NORTH_FLOOR },
    { id: "joint5", t: 2, P: -4, cells: [[50, 2810]], force: true },
    { id: "joint6", t: 4, P: -7.5, cells: [[-1, 2810]], force: true },
    { id: "joint4", t: 4, P: -5, cells: [[21, 2870]], force: true },
    { id: "mesa", t: 1, P: 28.5, cells: [[153, 2808]], force: true },
    { id: "foot", t: 2, P: 1.5, cells: [[151, 2810]], force: true },
    { id: "joint1", t: 2, P: 1, cells: [[96, 2812]], force: true },
    { id: "joint2", t: 2, P: -2.5, cells: [[50, 2826]], force: true },
    { id: "joint3", t: 4, P: 0, cells: [[21, 2844]], force: true },
  ],
  pieces,
  belts: [
    { id: "ironA", from: "mA.Output0", to: "ironA1.Input1", query: MK2 },
    { id: "ironAf1", from: "ironA1.Output1", to: "f1.Input1" },
    { id: "ironN", from: "ironA1.Output2", to: "iron5.Input1", query: MK2 },
    { id: "ironF5", from: "iron5.Output3", to: "f5.Input0" },
    { id: "iron56", from: "iron5.Output1", to: "iron6.Input1" },
    { id: "ironF6", from: "iron6.Output3", to: "f6.Input0" },
    { id: "ironB", from: "mB.Output0", to: "ironB2.Input1", query: MK2, mode: "curve" },
    { id: "ironBf2", from: "ironB2.Output1", to: "f2.Input0" },
    { id: "ironBf4", from: "ironB2.Output3", to: "f4.Input1" },
    { id: "coal0", from: "mC.Output0", to: "j0.Input1", query: MK3 },
    // A lift that ends on a port comes out 4 m tall, so it ends free and a short belt joins it.
    { id: "drop", from: "j0.Output1", to: FOOT, query: "Conveyor Lift Mk.3", force: true },
    { id: "foot", from: FOOT, to: "c1.Input2", query: MK3, force: true },
    { id: "corner", from: "c1.Output1", to: "c2.Input2", query: MK3, force: true },
    { id: "coal1", from: "c2.Output1", to: "j1.Input1", query: MK3, force: true },
    { id: "coal2", from: "j1.Output1", to: "j2.Input1", query: MK3, mode: "curve", force: true },
    { id: "coal3", from: "j2.Output1", to: "j3.Input1", query: MK2, force: true },
    { id: "coalN1", from: "j2.Output2", to: "j5.Input3", query: MK2, force: true },
    { id: "coalN2", from: "j5.Output1", to: "j6.Input1", query: MK2, force: true },
    { id: "coalN3", from: "j6.Output1", to: "coalN5.Input1", query: MK2, force: true },
    { id: "coalF5", from: "coalN5.Output1", to: "f5.Input1", force: true },
    { id: "coalN56", from: "coalN5.Output2", to: "coalN6.Input1", force: true },
    { id: "coalF6", from: "coalN6.Output3", to: "f6.Input1", force: true },
    { id: "steel5", from: "f5.Output2", to: "steelN.Input3" },
    { id: "steel6", from: "f6.Output2", to: "steelN.Input2" },
    { id: "steelN1", from: "steelN.Output1", to: "toN1.Input1", query: MK2 },
    { id: "toN12", from: "toN1.Output1", to: "toN2.Input1" },
    { id: "toN23", from: "toN2.Output1", to: "toN3.Input1" },
    ...[1, 2, 3].map((n) => ({ id: `inN${n}`, from: `toN${n}.Output2`, to: `pipeN${n}.Input0` })),
    ...[1, 2, 3].map((n) => ({ id: `oN${n}`, from: `pipeN${n}.Output0`, to: `outN${n}.Input3` })),
    { id: "outN12", from: "outN1.Output1", to: "outN2.Input1" },
    { id: "outN23", from: "outN2.Output1", to: "outN3.Input1" },
    { id: "pipesNIn", from: "outN3.Output1", to: "pipesN.Input0" },
    { id: "coal4", from: "j3.Output1", to: "split.Input1", query: MK2, force: true },
    { id: "coal5", from: "j3.Output3", to: "j4.Input2", force: true },
    { id: "coal6", from: "j4.Output1", to: "f4.Input0", force: true },
    { id: "steel4", from: "f4.Output2", to: "pipes.Input0" },
    { id: "pipesStore", from: "pipes.Output0", to: "pipesOut.Input0" },
    { id: "coalA", from: "split.Output1", to: "f1.Input0" },
    { id: "coalB", from: "split.Output3", to: "f2.Input1" },
    { id: "steel1", from: "f1.Output2", to: "share.Input1" },
    { id: "steel1b", from: "share.Output1", to: "beam1.Input0" },
    { id: "castSteel", from: "share.Output2", to: "cast.Input0" },
    { id: "castIron", from: "ingots.Output1", to: "cast.Input1" },
    { id: "castOut", from: "cast.Output2", to: "plates.Input0" },
    { id: "steel2", from: "f2.Output2", to: "beam2.Input0" },
    { id: "store1", from: "beam1.Output0", to: "box1.Input0" },
    { id: "store2", from: "beam2.Output0", to: "box2.Input0" },
    { id: "vfBeams", from: "box2.Output1", to: "vf.Input1" },
    { id: "vfFrames", from: "frames.Output1", to: "vf.Input0" },
    { id: "vfStore", from: "vf.Output0", to: "vfOut.Input0" },
  ],
  wires: [
    // The pit's outer pole, which has two free sockets.
    { id: "grid", a: { x: -255.6, y: 2672.1, z: -19.9 }, b: "g1", ra: 1 },
    { id: "g12", a: "g1", b: "g2" },
    { id: "g23", a: "g2", b: "g3" },
    { id: "g3w", a: "g3", b: "w1" },
    { id: "g3w4", a: "g3", b: "w4" },
    { id: "vf", a: "w4", b: "vf" },
    { id: "g3w5", a: "g3", b: "w5" },
    { id: "cast", a: "w5", b: "cast" },
    { id: "w5n2", a: "w5", b: "n2" },
    { id: "wN2", a: "n2", b: "pipeN2" },
    { id: "wN3", a: "n2", b: "pipeN3" },
    { id: "n21", a: "n2", b: "n1" },
    { id: "wN1", a: "n1", b: "pipeN1" },
    { id: "wf5", a: "n1", b: "f5" },
    { id: "wf6", a: "n1", b: "f6" },
    { id: "f1", a: "w1", b: "f1" },
    { id: "f2", a: "w1", b: "f2" },
    { id: "w12", a: "w1", b: "w2" },
    { id: "beam1", a: "w2", b: "beam1" },
    { id: "beam2", a: "w2", b: "beam2" },
    { id: "light", a: "w2", b: "light", rb: 2.5 },
    { id: "lightw3", a: "light", b: "w3", ra: 2.5 },
    { id: "w16", a: "w1", b: "w6" },
    { id: "f4", a: "w6", b: "f4" },
    { id: "pipes", a: "w6", b: "pipes" },
    { id: "mA", a: "w3", b: "mA", rb: 2.5 },
    { id: "mB", a: "w3", b: "mB", rb: 2.5 },
    { id: "w3e1", a: "w3", b: "e1" },
    { id: "e12", a: "e1", b: "e2" },
    { id: "e23", a: "e2", b: "e3" },
    { id: "mC", a: "e3", b: "mC", rb: 2.5 },
  ],
};
