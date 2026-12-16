// The oil works on the lake shore under the great ribs: one extractor on a pure node (240 crude oil a
// minute) feeds a row of eight refineries (kit.mjs, oilRow), two of Plastic (40 a minute) into the north
// box and six of Rubber (120 a minute) into the south one. The node stands straight west of the sixth refinery's crude joint. Their heavy oil residue
// (140 a minute) runs along a second pipe to three refineries behind them, which make it Residual Fuel
// (93 a minute), which five generators burn at nine tenths of their 1,250 MW. The generators burn whatever the
// grid draws, so the residue never backs up and stops the row.
import { turn } from "../world.mjs";
import { oilRow, residueFuel } from "../kit.mjs";

const P = 134;
const YAW = 90;
const ORIGIN = { x: 530, y: -41.5 };
const NODE = { x: 496.4, y: 6.6, z: 131.5 };
// The top of the last pole of the north power line (specs/north-line.mjs).
const LAST_POLE = { x: 470, y: -10, z: 139.3 };

// The site's grid: u runs south along the row from its north end, v west toward the wells.
const round = (n) => Math.round(n * 100) / 100;
const at = (u, v) => {
  const [dx, dy] = turn([u, v], YAW);
  return { x: round(ORIGIN.x + dx), y: round(ORIGIN.y + dy) };
};

const PRODUCTS = [...Array(2).fill("Plastic"), ...Array(6).fill("Rubber")];
const row = oilRow({ at, yaw: YAW, P, products: PRODUCTS, split: 2, stores: ["plastic", "rubber"], bus: "Conveyor Belt Mk.2" });
const fuel = residueFuel({ at, yaw: YAW, P, refineries: 3, columns: [[52, "AB"], [73, "AB"], [94, "A"]] });

const cells = (rows, columns, first = 0) => rows.flatMap((v) => Array.from({ length: columns }, (_, k) => Object.values(at(8 * (first + k) - 14.5, v))));

// Sand pokes through the floor's north end, so the row's refineries are held to the floor's height.
export default {
  name: "Oil works",
  P,
  pads: [
    { id: "row", t: 4, P, yaw: YAW, cells: cells([12, 4, -4, -12, -20], 13), force: true },
    { id: "fuel", t: 4, P, yaw: YAW, cells: cells([-28, -36, -44, -52], 7), force: true },
    { id: "generators", t: 4, P, yaw: YAW, cells: cells([-28, -36, -44, -52, -60, -68], 6, 7), force: true },
    { id: "fifth", t: 4, P, yaw: YAW, cells: cells([-28, -36, -44], 3, 13), force: true },
  ],
  pieces: [
    { id: "well", part: "oilPump", ...NODE, yaw: -90, force: true },
    ...row.pieces,
    ...fuel.pieces,
    { id: "poleG0", part: "pole", ...at(62.5, -44.8) },
    { id: "poleG1", part: "pole", ...at(62.5, -48.2) },
    { id: "poleB0", part: "pole", ...at(5, -48) },
    { id: "poleB1", part: "pole", ...at(10, -49) },
  ],
  belts: row.belts,
  pipes: [...row.pipes, ...fuel.pipes, { id: "wellOut", from: "well.FGPipeConnectionFactory", to: "crude5.Connection2", mode: "curve", force: true }],
  wires: [
    { id: "feed", a: LAST_POLE, b: "pole3" },
    { id: "wWell", a: LAST_POLE, b: "well" },
    ...row.wires,
    { id: "wB", a: "pole0", b: "poleB0" },
    { id: "wB01", a: "poleB0", b: "poleB1" },
    { id: "wb0", a: "poleB0", b: "b0" },
    { id: "wb1", a: "poleB0", b: "b1" },
    { id: "wb2", a: "poleB1", b: "b2" },
    { id: "wG", a: "poleB1", b: "poleG1" },
    { id: "wG01", a: "poleG0", b: "poleG1" },
    { id: "wgA2", a: "poleG0", b: "gA2" },
    ...[0, 1].flatMap((k) => [
      { id: `wgA${k}`, a: "poleG0", b: `gA${k}` },
      { id: `wgB${k}`, a: "poleG1", b: `gB${k}` },
    ]),
  ],
};
