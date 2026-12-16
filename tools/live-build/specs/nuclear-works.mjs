// The nuclear works, on a platform in the lake by the southern aluminium works: four Nuclear Power Plants
// (10,000 MW) and the chain that feeds them. A refinery makes Sulfuric Acid, two blenders take it with Uranium and
// Concrete for the Encased Uranium Cells, and two manufacturers make them into Uranium Fuel Rods: the acid is
// enough for 0.83 rods a minute, and the four plants burn 0.8. The Uranium comes from a mine in the cave west of the lake. The hauler (haul.mjs) brings every
// part and carries the rods over; each plant's Uranium Waste fills a box of its own. The waste, the rods and the
// Uranium are radioactive, so nothing a player visits stands near them.
import { cells, boxFedRow } from "../kit.mjs";

const P = 101;
const LAKE = 98;
export const PLANTS = [480, 520, 400, 440].map((x, i) => ({ id: `plant${i}`, x, y: 960 }));
const held = { flatZ: P, force: true };
const joint = (id, x, y, z = P + 1.75) => ({ id, part: "junction", x, y, z, yaw: 0, force: true });

/**
 * The chain that feeds four plants, its north-west corner at x, y: a refinery makes Sulfuric Acid, two blenders take it
 * with Uranium and Concrete for the Encased Uranium Cells, and two manufacturers make those into Uranium Fuel Rods. The
 * refinery's water comes to the joint "acidWater". Ids begin with `id`.
 */
export function fuelChain({ id = "", x, y }) {
  const n = (name) => id + name;
  const cellAt = { part: "blender", x0: x + 20, row: y + 56, P };
  const rodAt = { part: "manufacturer", x0: x + 16, row: y + 114, P };
  const cell = boxFedRow(["cell", "cell2"].map((c) => ({ id: n(c), recipe: "Encased Uranium Cell", most: 300, parts: [["Uranium", 200, 500], ["Concrete", 60, 200]] })), cellAt);
  const rod = boxFedRow(["rod", "rod2"].map((r) => ({ id: n(r), recipe: "Uranium Fuel Rod", most: 30, parts: [["Encased Uranium Cell", 120, 250], ["Encased Industrial Beam", 6, 24], ["Electromagnetic Control Rod", 10, 40]] })), rodAt);
  // The acid's loop round the blenders, which give a quarter of it back.
  const refinery = { x: x + 7, y: y + 23 };
  const acid = { x: x + 9, y: y + 40 };
  // The hauler fills it from the sulfur mines.
  const sulfur = [refinery.x - 2, refinery.y - 21, P];
  const back = y + 68;
  return {
    rows: [[rod, rodAt], [cell, cellAt]],
    sulfur,
    pads: [
      { id: n("chain"), t: 4, P, cells: cells(x, y, 5, 18), force: true },
      { id: n("cell2"), t: 4, P, cells: cells(x + 40, y + 26, 2, 7), force: true },
      { id: n("rod2"), t: 4, P, cells: cells(x + 40, y + 82, 1, 7), force: true },
    ],
    pieces: [
      // It makes less acid than the blenders could take, so what they give back always finds room.
      { id: n("acid"), part: "refinery", ...refinery, yaw: 180, recipe: "Sulfuric Acid", clock: 100, ...held },
      { id: n("sulfur"), part: "box", x: sulfur[0], y: sulfur[1], yaw: 0, ...held },
      joint(n("acidWater"), acid.x, y + 8),
      joint(n("acidIn"), acid.x, acid.y),
      joint(n("acidRow"), cellAt.x0 - 2, acid.y),
      joint(n("acidRow2"), cellAt.x0 + 18, acid.y),
      joint(n("back0"), cellAt.x0 - 6, back),
      joint(n("back2"), cellAt.x0 + 14, back),
      joint(n("back1"), acid.x, back),
      ...cell.pieces,
      ...rod.pieces,
    ],
    belts: [{ id: n("sulfurIn"), from: `${n("sulfur")}.Output1`, to: `${n("acid")}.Input0` }, ...cell.belts, ...rod.belts],
    pipes: [
      ["acidWaterIn", "acidWater.Connection2", "acid.PipeInputFactory"],
      ["acidOut", "acid.PipeOutputFactory", "acidIn.Connection3"],
      ["acidEast", "acidIn.Connection1", "acidRow.Connection0"],
      ["acidFeed", "acidRow.Connection2", "cell.PipeInputFactory"],
      ["acidEast2", "acidRow.Connection1", "acidRow2.Connection0"],
      ["acidFeed2", "acidRow2.Connection2", "cell2.PipeInputFactory"],
      ["backOut2", "cell2.PipeOutputFactory", "back2.Connection3"],
      ["backEast", "back2.Connection0", "back0.Connection1"],
      ["backOut", "cell.PipeOutputFactory", "back0.Connection3"],
      ["backWest", "back0.Connection0", "back1.Connection1"],
      ["backNorth", "back1.Connection3", "acidIn.Connection2"],
    ].map(([name, from, to]) => ({ id: n(name), from: n(from), to: n(to) })),
    wires: [...rod.wires, { id: n("toCell"), a: n("rod_pole"), b: n("cell_pole") }, ...cell.wires, { id: n("wAcid"), a: n("cell_pole"), b: n("acid") }],
  };
}
const chain = fuelChain({ x: 556, y: 912 });
// A third refinery on the first chain's acid loop, so that its blenders and not the acid set the pace: the first chain makes
// 1 rod a minute, the other 0.83, and the eight plants burn 1.6.
const EXTRA = { x: 549, y: 935 };
const EXTRA_SULFUR = [EXTRA.x - 2, EXTRA.y - 21, P];

// Level with the plants' water ports, above everything that stands between.
const WATER = { y: 1012, z: P + 5.75 };
const mine = { x: 380, y: 917.4, z: -48.1 };

export const { rows: ROWS } = chain;
export const SULFUR_BOXES = [chain.sulfur, EXTRA_SULFUR];
export const ROD_BOXES = PLANTS.map(({ x, y }) => [x - 2, y + 30, P]);
export const URANIUM_BOX = [mine.x, mine.y + 16, mine.z + 1];

export default {
  name: "Nuclear works",
  P,
  pads: [
    { id: "plants", t: 4, P, cells: cells(464, 940, 10, 10), force: true },
    { id: "westPlants", t: 4, P, cells: cells(384, 940, 10, 10), force: true },
    ...chain.pads,
    { id: "extra", t: 4, P, cells: cells(548, 912, 1, 6), force: true },
  ],
  pieces: [
    ...PLANTS.flatMap(({ id, x, y }, i) => [
      { id, part: "reactor", x, y, yaw: 0, ...held },
      { id: `rods${i}`, part: "box", x: x - 2, y: y + 30, yaw: 180, ...held },
      { id: `waste${i}`, part: "box", x: x + 2, y: y + 44, yaw: 0, ...held },
      joint(`water${i}`, x, WATER.y, WATER.z),
    ]),
    joint("waterW", 376, WATER.y, WATER.z),
    // The lake is too shallow for a pump west of x 360, so the seventh stands further out.
    ...[[456, 1034], [480, 1034], [520, 1034], [544, 1034], [400, 1034], [428, 1034], [364, 1061], [376, 1034]].map(([x, y], i) => ({ id: `pump${i}`, part: "waterPump", x, y, z: LAKE, yaw: 0, force: true })),
    { id: "acidPump", part: "waterPump", x: 600, y: 925, z: LAKE, yaw: -90, force: true },
    ...chain.pieces,
    { id: "acid3", part: "refinery", ...EXTRA, yaw: 180, recipe: "Sulfuric Acid", ...held },
    { id: "sulfur3", part: "box", x: EXTRA_SULFUR[0], y: EXTRA_SULFUR[1], yaw: 0, ...held },
    joint("water3in", EXTRA.x + 2, 920),
    joint("acid3out", EXTRA.x + 2, 952),
    { id: "pole3", part: "pole", x: 556.3, y: 948.3 },
    { id: "poleR", part: "pole", x: 500.3, y: 990.3 },
    { id: "poleW", part: "pole", x: 500.3, y: 1006.3 },
    { id: "poleE", part: "pole", x: 553, y: 1010.3 },
    { id: "mine", part: "miner3", ...mine, yaw: 0, force: true },
    { id: "uranium", part: "box", x: URANIUM_BOX[0], y: URANIUM_BOX[1], z: URANIUM_BOX[2], yaw: 0, flatZ: URANIUM_BOX[2], force: true },
    { id: "poleV", part: "pole", x: 420.3, y: 990.3 },
    { id: "poleU", part: "pole", x: 420.3, y: 1006.3 },
    { id: "poleT", part: "pole", x: 388, y: 1006.3 },
    { id: "shaft0", part: "poleAt", x: 396, y: 925, z: P - 8, force: true },
    { id: "shaft1", part: "poleAt", x: 388, y: 922, z: 20, force: true },
  ],
  belts: [
    ...PLANTS.flatMap(({ id }, i) => [
      { id: `rodIn${i}`, from: `rods${i}.Output1`, to: `${id}.Input0` },
      { id: `wasteOut${i}`, from: `${id}.Output0`, to: `waste${i}.Input0` },
    ]),
    { id: "ore", from: "mine.Output0", to: "uranium.Input0", query: "Conveyor Belt Mk.3", mode: "curve" },
    ...chain.belts,
    { id: "sulfurIn3", from: "sulfur3.Output1", to: "acid3.Input0" },
  ],
  pipes: [
    ...PLANTS.map(({ id }, i) => ({ id: `waterIn${i}`, from: `water${i}.Connection3`, to: `${id}.FGPipeConnectionFactory`, query: "Pipeline Mk.2" })),
    { id: "water0-1", from: "water0.Connection1", to: "water1.Connection0" },
    { id: "pumpOut0", from: "pump0.FGPipeConnectionFactory", to: "water0.Connection0", mode: "curve" },
    { id: "pumpOut1", from: "pump1.FGPipeConnectionFactory", to: "water0.Connection2", mode: "curve" },
    { id: "pumpOut2", from: "pump2.FGPipeConnectionFactory", to: "water1.Connection2", mode: "curve" },
    { id: "water2-3", from: "water2.Connection1", to: "water3.Connection0" },
    { id: "waterWest", from: "waterW.Connection1", to: "water2.Connection0", query: "Pipeline Mk.2" },
    { id: "pumpOut4", from: "pump4.FGPipeConnectionFactory", to: "water2.Connection2", mode: "curve" },
    { id: "pumpOut5", from: "pump5.FGPipeConnectionFactory", to: "water3.Connection2", mode: "curve" },
    { id: "pumpOut6", from: "pump6.FGPipeConnectionFactory", to: "waterW.Connection0", mode: "curve" },
    { id: "pumpOut7", from: "pump7.FGPipeConnectionFactory", to: "waterW.Connection2", mode: "curve" },
    { id: "pumpOut3", from: "pump3.FGPipeConnectionFactory", to: "water1.Connection1", mode: "curve" },
    { id: "acidPumpOut", from: "acidPump.FGPipeConnectionFactory", to: "acidWater.Connection1", mode: "curve" },
    ...chain.pipes,
    { id: "water3", from: "acidWater.Connection0", to: "water3in.Connection1" },
    { id: "waterIn3", from: "water3in.Connection2", to: "acid3.PipeInputFactory" },
    { id: "acidOut3", from: "acid3.PipeOutputFactory", to: "acid3out.Connection3" },
    { id: "acidJoin3", from: "acid3out.Connection1", to: "acidIn.Connection0" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the southern aluminium works' pole by its pumps (specs/aluminium-south.mjs).
    { id: "feed", a: { x: 598, y: 1100, z: 108 }, b: "rod_pole" },
    // The first refinery's line runs by the third one's pole, as the blenders' has none to spare.
    ...chain.wires.filter(({ id }) => id !== "wAcid"),
    { id: "to3", a: "cell_pole", b: "pole3" },
    { id: "wAcid", a: "pole3", b: "acid" },
    { id: "wAcid3", a: "pole3", b: "acid3" },
    { id: "wAcidPump", a: "cell_pole", b: "acidPump" },
    { id: "toPumps", a: "rod_pole", b: "poleE" },
    { id: "wp3", a: "poleE", b: "pump3" },
    { id: "wp2", a: "poleE", b: "pump2" },
    { id: "toPlants", a: "poleE", b: "poleR" },
    { id: "wr0", a: "poleR", b: "plant0" },
    { id: "wr1", a: "poleR", b: "plant1" },
    { id: "toWest", a: "poleR", b: "poleW" },
    { id: "wp0", a: "poleW", b: "pump0" },
    { id: "wp1", a: "poleW", b: "pump1" },
    { id: "toWestPlants", a: "poleW", b: "poleV" },
    { id: "wr2", a: "poleV", b: "plant2" },
    { id: "wr3", a: "poleV", b: "plant3" },
    { id: "toWestPumps", a: "poleV", b: "poleU" },
    { id: "wp4", a: "poleU", b: "pump4" },
    { id: "wp5", a: "poleU", b: "pump5" },
    { id: "toFarPumps", a: "poleU", b: "poleT" },
    { id: "wp6", a: "poleT", b: "pump6" },
    { id: "wp7", a: "poleT", b: "pump7" },
    { id: "toShaft", a: "poleT", b: "shaft0" },
    { id: "down", a: "shaft0", b: "shaft1" },
    { id: "wMine", a: "shaft1", b: "mine" },
  ],
};
