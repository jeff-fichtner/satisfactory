// The east concrete works, on the pure limestone node beside the wire works: three pairs of assemblers
// face to face across two ore lines, 150 Concrete a minute by the Fine Concrete recipe (12 limestone, 3
// silica, 10 concrete). The limestone runs west off the miner; the silica runs east 2.5 m above it from
// the box at the west end, which the hauler (haul.mjs) keeps filled.
import { cells } from "../kit.mjs";

const P = 160;
const NODE = { x: 1664.5, y: 78, z: 159.3 };
const Y = NODE.y;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const PAIRS = [1644, 1632, 1620];
const last = PAIRS.length - 1;
const held = { flatZ: P, force: true };
const upper = { z: P + 3.5, force: true };
// What leaves the row's line for a pair, south (s) and north (n).
const SIDES = [{ s: "s", dir: 1, yaw: 0, lime: ["Output3", "Input0"], sand: ["Output2", "Input1"], out: "Input2" }, { s: "n", dir: -1, yaw: 180, lime: ["Output2", "Input1"], sand: ["Output3", "Input0"], out: "Input3" }];

export const SILICA_BOX = [1605, Y, P];
export const BOXES = SIDES.map(({ dir }) => [1609, Y + 26 * dir, P]);

export default {
  name: "East concrete works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: [...cells(1614, Y - 28, 6, 8), [1606, Y - 28], [1606, Y - 4], [1606, Y + 4], [1606, Y + 28], [1598, Y - 4], [1598, Y + 4]], force: true }],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: 90, force: true },
    { id: "silica", part: "box", x: SILICA_BOX[0], y: Y, yaw: -90, ...held },
    ...PAIRS.flatMap((x, i) => [
      { id: `lime${i}`, part: "splitter", x: x + 2, y: Y, yaw: 180 },
      { id: `sand${i}`, part: "splitter", x: x - 2, y: Y, yaw: 0, ...upper },
      ...SIDES.flatMap(({ s, dir, yaw }) => [
        { id: `${s}${i}`, part: "assembler", x, y: Y + 17 * dir, yaw, recipe: "Concrete", alternate: "Fine Concrete", ...held },
        { id: `${s}o${i}`, part: "merger", x, y: Y + 26 * dir, yaw: 180 },
      ]),
    ]),
    ...SIDES.flatMap(({ s, dir }, k) => [
      { id: `${s}Box`, part: "box", x: BOXES[k][0], y: BOXES[k][1], yaw: 90, ...held },
      { id: `${s}pa`, part: "pole", x: 1638.3, y: Y + 17 * dir },
      { id: `${s}pb`, part: "pole", x: 1626.3, y: Y + 17 * dir },
    ]),
  ],
  belts: [
    { id: "ore", from: "miner.Output0", to: "lime0.Input1", query: MK3, mode: "curve", force: true },
    { id: "silicaIn", from: "silica.Output1", to: `sand${last}.Input1`, mode: "curve", force: true },
    ...PAIRS.slice(1).flatMap((_, i) => [
      { id: `limeL${i + 1}`, from: `lime${i}.Output1`, to: `lime${i + 1}.Input1`, query: i ? MK2 : MK3, force: true },
      { id: `sandL${i + 1}`, from: `sand${last - i}.Output1`, to: `sand${last - i - 1}.Input1`, force: true },
    ]),
    ...SIDES.flatMap(({ s, lime, sand, out }) => [
      ...PAIRS.flatMap((_, i) => [
        { id: `${s}lime${i}`, from: `lime${i}.${lime[0]}`, to: `${s}${i}.${lime[1]}`, force: true },
        { id: `${s}sand${i}`, from: `sand${i}.${sand[0]}`, to: `${s}${i}.${sand[1]}`, mode: "curve", force: true },
        { id: `${s}put${i}`, from: `${s}${i}.Output0`, to: `${s}o${i}.${out}` },
      ]),
      ...PAIRS.slice(1).map((_, i) => ({ id: `${s}L${i + 1}`, from: `${s}o${i}.Output1`, to: `${s}o${i + 1}.Input1` })),
      { id: `${s}In`, from: `${s}o${last}.Output1`, to: `${s}Box.Input0`, query: MK2 },
    ]),
  ],
  wires: [
    // From the wire works' pole spb3 (specs/wire-works.mjs).
    { id: "feed", a: { x: 1597, y: 1, z: 158.5 }, b: "npb" },
    { id: "wMiner", a: "spb", b: "miner" },
    { id: "ns", a: "npa", b: "spa" },
    ...SIDES.flatMap(({ s }) => [
      { id: `${s}ab`, a: `${s}pa`, b: `${s}pb` },
      { id: `${s}w0`, a: `${s}pa`, b: `${s}0` },
      { id: `${s}w1`, a: `${s}pa`, b: `${s}1` },
      { id: `${s}w2`, a: `${s}pb`, b: `${s}2` },
    ]),
  ],
};
