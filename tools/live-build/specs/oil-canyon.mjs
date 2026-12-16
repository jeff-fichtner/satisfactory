// The canyon oil works in the red canyons of the east: three extractors (300 crude oil a minute) feed a row of ten
// refineries (kit.mjs, oilRow) of Plastic, 100 a minute into a box at each end. Their heavy oil residue (100 a
// minute) goes to two refineries behind the row, which make it Residual Fuel (67 a minute) for four generators.
// A line of power towers joins it to the cable works.
import { turn } from "../world.mjs";
import { oilRow, residueFuel } from "../kit.mjs";

const P = 16;
const YAW = 90;
const ORIGIN = { x: 1692, y: -880 };
const JOINT_Z = P + 1.75;

// The site's grid: u runs south along the row from its north end, v west.
const round = (n) => Math.round(n * 100) / 100;
const at = (u, v) => {
  const [dx, dy] = turn([u, v], YAW);
  return { x: round(ORIGIN.x + dx), y: round(ORIGIN.y + dy) };
};

const row = oilRow({ at, yaw: YAW, P, products: Array(10).fill("Plastic"), split: 5, stores: ["north", "south"], bus: "Conveyor Belt Mk.2" });
const boxAt = (id) => { const { x, y } = row.pieces.find((p) => p.id === id); return [x, y, P]; };
export const PLASTIC_BOXES = ["north", "south"].map(boxAt);
const fuel = residueFuel({ at, yaw: YAW, P, refineries: 2, columns: [[42, "AB"], [63, "AB"]] });

const cells = (rows, columns, first = 0) => rows.flatMap((v) => Array.from({ length: columns }, (_, k) => Object.values(at(8 * (first + k) - 14.5, v))));
const joint = (id, x, y) => ({ id, part: "junction", x, y, z: JOINT_Z, yaw: 0, force: true });
const TOWERS = { tower1: { x: 1300, y: -398, z: 83 }, tower2: { x: 1416, y: -641, z: 30 }, tower3: { x: 1608, y: -705, z: 10 }, tower4: { ...at(-10, -60), z: P } };
const top = ({ x, y, z }) => ({ x, y, z: z + 27.7 });
const foot = ({ x, y, z }) => ({ x, y, z: z + 12.1 });
const { tower1, tower2, tower3, tower4 } = TOWERS;

export default {
  name: "Canyon oil works",
  P,
  pads: [
    { id: "row", t: 4, P, yaw: YAW, cells: cells([12, 4, -4, -12, -20], 16), force: true },
    { id: "fuel", t: 4, P, yaw: YAW, cells: cells([-28, -36, -44, -52, -60], 6), force: true },
    { id: "generators", t: 4, P, yaw: YAW, cells: cells([-28, -36, -44, -52, -60, -68], 6, 6), force: true },
  ],
  pieces: [
    { id: "well1", part: "oilPump", x: 1737, y: -917.8, z: 10.5, yaw: 90, force: true },
    { id: "well2", part: "oilPump", x: 1728.1, y: -946.1, z: 10.4, yaw: 90, force: true },
    { id: "well3", part: "oilPump", x: 1763, y: -942, z: 14.2, yaw: 0, force: true },
    joint("crudeN", 1708, -938),
    joint("crudeW", 1708, -912),
    joint("crudeE", 1742, -903),
    ...row.pieces,
    ...fuel.pieces,
    { id: "poleG0", part: "pole", ...at(52.5, -44.8) },
    { id: "poleG1", part: "pole", ...at(52.5, -48.2) },
    { id: "poleB", part: "pole", ...at(5, -48.5) },
    { id: "poleW", part: "poleAt", x: 1745, y: -930, z: 11 },
    ...Object.entries(TOWERS).map(([id, t]) => ({ id, part: "tower", ...t, flatZ: t.z, yaw: 0, force: true })),
  ],
  belts: row.belts,
  pipes: [
    ...row.pipes,
    ...fuel.pipes,
    ...[
      { id: "crudeNorth", from: "well2.FGPipeConnectionFactory", to: "crudeN.Connection1" },
      { id: "crudeWest", from: "well1.FGPipeConnectionFactory", to: "crudeW.Connection1" },
      { id: "crudeEast", from: "well3.FGPipeConnectionFactory", to: "crudeE.Connection1" },
      { id: "crudeSouth", from: "crudeN.Connection2", to: "crudeW.Connection3" },
      { id: "crudeJoin", from: "crudeE.Connection0", to: "crudeW.Connection2" },
      { id: "crudeIn", from: "crudeW.Connection0", to: "crude0.Connection0" },
    ].map((p) => ({ ...p, mode: "curve", force: true })),
  ],
  wires: [
    // From the cable works' pole at its south-east corner (specs/cable-works.mjs).
    { id: "feed", a: { x: 1276, y: -378, z: 90 }, b: foot(tower1) },
    { id: "span1", a: top(tower1), b: top(tower2) },
    { id: "span2", a: top(tower2), b: top(tower3) },
    { id: "span3", a: top(tower3), b: top(tower4) },
    { id: "toPlant", a: foot(tower4), b: "poleB" },
    { id: "toRow", a: "poleB", b: "pole0" },
    { id: "toWells", a: foot(tower4), b: "poleW" },
    ...[1, 2, 3].map((i) => ({ id: `wWell${i}`, a: "poleW", b: `well${i}` })),
    ...row.wires,
    { id: "wb0", a: "poleB", b: "b0" },
    { id: "wb1", a: "poleB", b: "b1" },
    { id: "wG", a: foot(tower4), b: "poleG1" },
    { id: "wG01", a: "poleG0", b: "poleG1" },
    ...[0, 1].flatMap((k) => [
      { id: `wgA${k}`, a: "poleG0", b: `gA${k}` },
      { id: `wgB${k}`, a: "poleG1", b: `gB${k}` },
    ]),
  ],
};
