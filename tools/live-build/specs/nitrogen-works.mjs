// The nitrogen works, beside the resource well in the south: the pressurizer on the well's core and well heads
// on its three eastern satellites (360 nitrogen a minute, 300 through the pipe) feed two blenders of Cooling
// System, which also take lake water, and three of Fused Modular Frame. South of them stand makers of the Heat
// Sinks and Alclad Aluminum Sheets they use. West of the well two more blenders of Cooling System run on three
// satellites of their own and the same lake water, and beside them one of Biochemical Sculptor. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { ALCLAD } from "./aluminium-works.mjs";

const BLENDERS_AT = { part: "blender", x0: 912, row: 1060, P: 104 };
const SCULPTOR_AT = { part: "blender", x0: 746, row: 1060, P: 104 };
const WEST_AT = { part: "blender", x0: 775, row: 1060, P: 104 };
const SINKS_EAST_AT = { part: "assembler", x0: 944, row: 1135, P: 102 };
const SINKS_AT = { part: "assembler", x0: 884, row: 1135, P: 102 };
// The Cooling makers rest at 80 a box, which leaves the Fused Frames their nitrogen.
const COOLING = { recipe: "Cooling System", most: 80, parts: [["Heat Sink", 24, 72], ["Rubber", 24, 72]] };
const FUSED = { recipe: "Fused Modular Frame", most: 300, parts: [["Heavy Modular Frame", 6, 20], ["Aluminum Casing", 200, 600, "Conveyor Belt Mk.2"]] };
const SINK = { recipe: "Heat Sink", most: 40, parts: [["Alclad Aluminum Sheet", 40, 120], ["Copper Sheet", 24, 72]] };

const blenders = boxFedRow([{ id: "cooling1", ...COOLING }, { id: "cooling2", ...COOLING }, { id: "fused1", ...FUSED }, { id: "fused2", ...FUSED }, { id: "fused3", ...FUSED }], BLENDERS_AT);
const sinks = boxFedRow([
  ...[1, 2, 3].map((i) => ({ id: `sink${i}`, ...SINK })),
  ...[2, 3].map((i) => ({ id: `alclad${i}`, ...ALCLAD, most: 400 })),
], SINKS_AT);
const west = boxFedRow([3, 4].map((i) => ({ id: `cooling${i}`, ...COOLING })), WEST_AT);
const sculptors = boxFedRow([{ id: "sculptor1", recipe: "Biochemical Sculptor", most: 1000, parts: [["Assembly Director System", 2, 6], ["Ficsite Trigon", 160, 480, "Conveyor Belt Mk.3"]] }], SCULPTOR_AT);
const sinksEast = boxFedRow([
  ...[4, 5, 6].map((i) => ({ id: `alclad${i}`, ...ALCLAD, most: 400 })),
  ...[4, 5, 6, 7].map((i) => ({ id: `sink${i}`, ...SINK })),
], SINKS_EAST_AT);

export const ROWS = [[blenders, BLENDERS_AT], [west, WEST_AT], [sculptors, SCULPTOR_AT], [sinks, SINKS_AT], [sinksEast, SINKS_EAST_AT]];

// The nitrogen runs along the row above the water, which only the first two blenders take.
const GAS = { y: 1024, z: BLENDERS_AT.P + 5 };
const WATER = { y: 1020, z: BLENDERS_AT.P + 1.75 };
const COOLERS = blenders.at.filter(({ recipe }) => recipe === COOLING.recipe);
const LAKE = [725, 778, 831, 884].map((x, i) => ({ id: `lake${i}`, x, y: i ? 1006 : 1015 }));
const joint = (id, x, y, z) => ({ id, part: "junction", x, y, z, yaw: 0, force: true });

export default {
  name: "Nitrogen works",
  P: BLENDERS_AT.P,
  pads: [
    { id: "blenders", t: 4, P: BLENDERS_AT.P, cells: cells(905, 1030, 13, 7), force: true },
    { id: "west", t: 4, P: WEST_AT.P, cells: cells(768, 1030, 5, 7), force: true },
    { id: "sculptors", t: 4, P: SCULPTOR_AT.P, cells: cells(736, 1030, 4, 7), force: true },
    { id: "sinks", t: 4, P: SINKS_AT.P, cells: cells(880, 1108, 8, 6), force: true },
    { id: "sinksEast", t: 4, P: SINKS_EAST_AT.P, cells: cells(944, 1108, 11, 6), force: true },
  ],
  pieces: [
    { id: "pressurizer", part: "pressurizer", x: 849.8, y: 1045.3, z: 103.3, yaw: 0, force: true },
    { id: "gas1", part: "wellHead", x: 879.2, y: 1020.4, z: 101.8, yaw: 0, force: true },
    { id: "gas2", part: "wellHead", x: 879.9, y: 1050.5, z: 102.1, yaw: 0, force: true },
    { id: "gas3", part: "wellHead", x: 887.3, y: 1077.2, z: 99.9, yaw: 0, force: true },
    { id: "gas4", part: "wellHead", x: 830.9, y: 1018.2, z: 102.2, yaw: 180, force: true },
    { id: "gas5", part: "wellHead", x: 816.4, y: 1035, z: 101.8, yaw: 180, force: true },
    { id: "gas6", part: "wellHead", x: 816.6, y: 1066.7, z: 102.4, yaw: 180, force: true },
    joint("gasSouthWest", 809, 1050, 106),
    joint("gasInWest", 809, GAS.y, GAS.z),
    ...west.at.flatMap(({ x }, i) => [joint(`gasWest${i}`, x - 6, GAS.y, GAS.z), joint(`waterWest${i}`, x - 2, WATER.y, WATER.z)]),
    joint("waterSculptor", SCULPTOR_AT.x0 - 2, WATER.y, WATER.z),
    joint("gasSouth", 897, 1050, 106),
    joint("gasIn", 897, GAS.y, GAS.z),
    ...blenders.at.map(({ x }, i) => joint(`gasAt${i}`, x - 6, GAS.y, GAS.z)),
    { id: "pump", part: "waterPump", x: 672, y: 1035, z: 98, yaw: 90, force: true },
    ...LAKE.map(({ id, x, y }) => joint(id, x, y, 107)),
    ...COOLERS.map(({ x }, i) => joint(`waterAt${i}`, x - 2, WATER.y, WATER.z)),
    ...blenders.pieces.map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
    ...sinks.pieces,
    // The ground comes near these floors' tops, so their poles stand at exact points.
    ...[...west.pieces, ...sculptors.pieces, ...sinksEast.pieces].map((p) => (p.part === "pole" ? { ...p, part: "poleAt" } : p)),
  ],
  belts: [...blenders.belts, ...west.belts, ...sculptors.belts, ...sinks.belts, ...sinksEast.belts],
  pipes: [
    { id: "gasOut1", from: "gas1.FGPipeConnectionFactory", to: "gasIn.Connection0", mode: "curve" },
    { id: "gasOut2", from: "gas2.FGPipeConnectionFactory", to: "gasSouth.Connection0", mode: "curve" },
    { id: "gasOut3", from: "gas3.FGPipeConnectionFactory", to: "gasSouth.Connection2", mode: "curve" },
    { id: "gasNorth", from: "gasSouth.Connection3", to: "gasIn.Connection2", mode: "curve" },
    { id: "gasRow", from: "gasIn.Connection1", to: "gasAt0.Connection0" },
    ...blenders.at.slice(1).map((_, i) => ({ id: `gas${i}-${i + 1}`, from: `gasAt${i}.Connection1`, to: `gasAt${i + 1}.Connection0` })),
    ...blenders.at.map(({ id }, i) => ({ id: `gas_${id}`, from: `gasAt${i}.Connection2`, to: `${id}.PipeInputFactory1`, mode: "curve" })),
    { id: "waterOut", from: "pump.FGPipeConnectionFactory", to: "lake0.Connection0", mode: "curve" },
    ...LAKE.slice(1).map((_, i) => ({ id: `lake${i}-${i + 1}`, from: `lake${i}.Connection1`, to: `lake${i + 1}.Connection0`, mode: "curve" })),
    { id: "waterRow", from: "lake3.Connection1", to: "waterAt0.Connection0", mode: "curve" },
    { id: "water0-1", from: "waterAt0.Connection1", to: "waterAt1.Connection0" },
    ...COOLERS.map(({ id }, i) => ({ id: `water_${id}`, from: `waterAt${i}.Connection2`, to: `${id}.PipeInputFactory` })),
    { id: "gasOut4", from: "gas4.FGPipeConnectionFactory", to: "gasInWest.Connection1", mode: "curve" },
    { id: "gasOut5", from: "gas5.FGPipeConnectionFactory", to: "gasSouthWest.Connection1", mode: "curve" },
    { id: "gasOut6", from: "gas6.FGPipeConnectionFactory", to: "gasSouthWest.Connection2", mode: "curve" },
    { id: "gasNorthWest", from: "gasSouthWest.Connection3", to: "gasInWest.Connection2", mode: "curve" },
    { id: "gasRowWest", from: "gasInWest.Connection0", to: "gasWest1.Connection1" },
    { id: "gasWest1-0", from: "gasWest1.Connection0", to: "gasWest0.Connection1" },
    { id: "waterWest", from: "lake1.Connection2", to: "waterWest1.Connection3", mode: "curve" },
    { id: "waterWest1-0", from: "waterWest1.Connection0", to: "waterWest0.Connection1" },
    { id: "waterToSculptor", from: "waterWest0.Connection0", to: "waterSculptor.Connection1" },
    { id: "water_sculptor1", from: "waterSculptor.Connection2", to: "sculptor1.PipeInputFactory" },
    ...west.at.flatMap(({ id }, i) => [
      { id: `gas_${id}`, from: `gasWest${i}.Connection2`, to: `${id}.PipeInputFactory1`, mode: "curve" },
      { id: `water_${id}`, from: `waterWest${i}.Connection2`, to: `${id}.PipeInputFactory` },
    ]),
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the last pole of the south line (specs/south-line.mjs) and the quickwire works' last pole
    // (specs/quickwire-works.mjs).
    { id: "wPress", a: { x: 760, y: 1060, z: 111 }, b: "pressurizer" },
    { id: "wPump", a: { x: 760, y: 1060, z: 111 }, b: "pump" },
    { id: "feed", a: { x: 849, y: 1133, z: 109 }, b: "sink1_pole" },
    { id: "toBlenders", a: "alclad3_pole", b: "cooling1_pole" },
    { id: "toWest", a: { x: 760, y: 1060, z: 111 }, b: "cooling3_pole" },
    { id: "toSinksEast", a: "alclad3_pole", b: "alclad4_pole" },
    ...blenders.wires,
    { id: "toSculptor", a: { x: 760, y: 1060, z: 111 }, b: "sculptor1_pole" },
    ...west.wires,
    ...sculptors.wires,
    ...sinks.wires,
    ...sinksEast.wires,
  ],
};
