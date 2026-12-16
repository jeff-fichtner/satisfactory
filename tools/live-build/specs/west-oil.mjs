// The western oil works on the red plateau: the resource well north of it (three pure and three normal
// satellites, 540 crude oil a minute) feeds a row of eighteen refineries (kit.mjs, oilRow): the eastern
// five make Rubber (100 a minute) into the east box, the next five Rubber and the last eight Plastic (100 and
// 160 a minute) into the west box, which holds both. The crude comes in two pipes, one for each stretch of the
// row. Their heavy oil residue (280 a minute) goes to five refineries behind the row, which make it Residual
// Fuel (187 a minute) for ten generators, which burn it at 2,330 MW.
import { oilRow, residueFuel } from "../kit.mjs";

const P = 241;
const YAW = 180;
// The tops of the north power line's poles beside the works (specs/north-line.mjs).
const LINE = { west: { x: -444, y: 92, z: 248.4 }, east: { x: -357, y: 78, z: 242.1 } };

// The resource well: its core, which the pressurizer stands on, and its satellites, each under a well head
// turned so that its pipe leaves southward. The western three (240 a minute) and the eastern three (300)
// each join in two joints north of the row.
const CORE = { x: -401.8, y: -79.1, z: 249.8 };
const HEADS = {
  west1: [-432.4, -65.2, 250.5, 90], west2: [-437.6, -84.1, 251.4, 90], west3: [-417.8, -98.7, 251.4, 90],
  east1: [-389.6, -103.6, 253.3, 90], east2: [-369.6, -78.3, 251.7, 90], east3: [-402, -43, 250.5, 0],
};
const JOINTS = { west: [-432, -45], westIn: [-417.8, -60], east: [-369, -52], eastIn: [-389.6, -52] };

// The site's grid: u runs west along the row from its east end, v north toward the wells.
const at = (u, v) => ({ x: -310 - u, y: 12.5 - v });

const PRODUCTS = [...Array(10).fill("Rubber"), ...Array(8).fill("Plastic")];
const row = oilRow({ at, yaw: YAW, P, products: PRODUCTS, split: 5, stores: ["rubber", "plastic"], bus: "Conveyor Belt Mk.3", crudeBreaks: [10] });
const boxAt = (id) => { const { x, y } = row.pieces.find((p) => p.id === id); return [x, y, P]; };
export const PLASTIC_BOX = boxAt("plastic");
export const RUBBER_BOX = boxAt("rubber");
const fuel = residueFuel({ at, yaw: YAW, P, refineries: 5, columns: [[62, "AB"], [83, "AB"], [104, "AB"], [125, "AB"], [146, "AB"]] });

const cells = (rows, columns, first = 0) => rows.flatMap((v) => Array.from({ length: columns }, (_, k) => Object.values(at(8 * (first + k) - 14.5, v))));

export default {
  name: "West oil works",
  P,
  pads: [
    { id: "row", t: 4, P, cells: cells([12, 4, -4, -12, -20], 26), force: true },
    { id: "fuel", t: 4, P, cells: cells([-28, -36, -44, -52], 8), force: true },
    { id: "generators", t: 4, P, cells: cells([-28, -36, -44, -52, -60, -68], 15, 8), force: true },
  ],
  pieces: [
    { id: "pressurizer", part: "pressurizer", ...CORE, yaw: 0, force: true },
    ...Object.entries(HEADS).map(([id, [x, y, z, yaw]]) => ({ id, part: "wellHead", x, y, z, yaw, force: true })),
    ...Object.entries(JOINTS).map(([id, [x, y]]) => ({ id: `joint_${id}`, part: "junction", x, y, z: 254, yaw: 0, force: true })),
    { id: "poleW", part: "poleAt", x: -445, y: -20, z: 238 },
    ...row.pieces,
    ...fuel.pieces,
    { id: "poleB0", part: "pole", ...at(5, -48.5) },
    { id: "poleB1", part: "pole", ...at(25, -48.5) },
    { id: "poleB2", part: "pole", ...at(45, -48.5) },
    ...[72.5, 114.5, 156.5].flatMap((u, k) => [
      { id: `poleGA${k}`, part: "pole", ...at(u, fuel.line + 1.7) },
      { id: `poleGB${k}`, part: "pole", ...at(u, fuel.line - 1.7) },
    ]),
  ],
  belts: row.belts,
  pipes: [
    ...row.pipes,
    ...fuel.pipes,
    ...[
      ["west1", "joint_west.Connection3"],
      ["west2", "joint_west.Connection0"],
      ["west3", "joint_westIn.Connection3"],
      ["east1", "joint_eastIn.Connection3"],
      ["east2", "joint_east.Connection3"],
      ["east3", "joint_eastIn.Connection2"],
    ].map(([id, to]) => ({ id: `crude_${id}`, from: `${id}.FGPipeConnectionFactory`, to, mode: "curve", force: true })),
    { id: "crudeWestIn", from: "joint_westIn.Connection2", to: "joint_west.Connection1", mode: "curve", force: true },
    { id: "crudeEastIn", from: "joint_eastIn.Connection1", to: "joint_east.Connection0", force: true },
    { id: "crudeWest", from: "joint_west.Connection2", to: "crude12.Connection2", mode: "curve", force: true },
    { id: "crudeEast", from: "joint_east.Connection2", to: "crude6.Connection2", mode: "curve", force: true },
  ],
  wires: [
    ...row.wires,
    { id: "wWell", a: "pole8", b: "poleW" },
    { id: "wPress", a: "poleW", b: "pressurizer" },
    { id: "wB", a: "pole0", b: "poleB0" },
    { id: "wb0", a: "poleB0", b: "b0" },
    { id: "wb1", a: "poleB0", b: "b1" },
    { id: "wB01", a: "poleB0", b: "poleB1" },
    { id: "wb2", a: "poleB1", b: "b2" },
    { id: "wb3", a: "poleB1", b: "b3" },
    { id: "wB12", a: "poleB1", b: "poleB2" },
    { id: "wb4", a: "poleB2", b: "b4" },
    { id: "wBG", a: "poleB2", b: "poleGA0" },
    { id: "wGAB2", a: "poleGA2", b: "poleGB2" },
    { id: "wG12", a: LINE.west, b: "poleGB2" },
    { id: "wgA4", a: "poleGA2", b: "gA4" },
    { id: "wgB4", a: "poleGB2", b: "gB4" },
    ...[0, 1].flatMap((k) => [
      { id: `wGAB${k}`, a: `poleGA${k}`, b: `poleGB${k}` },
      { id: `feed${k}`, a: k ? LINE.west : LINE.east, b: `poleGB${k}` },
      ...[2 * k, 2 * k + 1].flatMap((g) => [
        { id: `wgA${g}`, a: `poleGA${k}`, b: `gA${g}` },
        { id: `wgB${g}`, a: `poleGB${k}`, b: `gB${g}` },
      ]),
    ]),
  ],
};
