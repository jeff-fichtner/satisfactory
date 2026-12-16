// The cable works, against the north side of the parts hall: the hauler fills the wire box, and four
// makers give 120 Cable a minute.
import { cells } from "../kit.mjs";

const P = 83;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const Y = -421;
const COLS = [1204, 1213, 1222, 1231];
const held = { flatZ: P, force: true };

export default {
  name: "Cable works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1192, -426, 7, 2), force: true }],
  pieces: [
    { id: "wire", part: "box", x: COLS[0] - 10, y: Y - 6.5, yaw: -90, ...held },
    ...COLS.flatMap((x, i) => [
      { id: `in${i}`, part: "splitter", x, y: Y - 6.5, yaw: 0 },
      { id: `c${i}`, part: "constructor", x, y: Y, yaw: 0, recipe: "Cable", ...held },
      { id: `out${i}`, part: "merger", x, y: Y + 6, yaw: 0 },
    ]),
    { id: "cable", part: "box", x: COLS[3] + 9, y: Y + 6, yaw: -90, ...held },
    { id: "p0", part: "pole", x: 1208.5, y: Y },
    { id: "p1", part: "pole", x: 1226.5, y: Y },
  ],
  belts: [
    { id: "wireIn", from: "wire.Output1", to: "in0.Input1", query: MK3 },
    ...[MK3, MK2, undefined].map((query, i) => ({ id: `wireL${i}`, from: `in${i}.Output1`, to: `in${i + 1}.Input1`, query })),
    ...COLS.flatMap((_, i) => [
      { id: `feed${i}`, from: `in${i}.Output2`, to: `c${i}.Input0` },
      { id: `put${i}`, from: `c${i}.Output0`, to: `out${i}.Input3` },
    ]),
    ...[undefined, undefined, MK2].map((query, i) => ({ id: `cableL${i}`, from: `out${i}.Output1`, to: `out${i + 1}.Input1`, query })),
    { id: "cableIn", from: "out3.Output1", to: "cable.Input0", query: MK2 },
  ],
  wires: [
    // From the parts hall's first pole (specs/parts-hall.mjs).
    { id: "feed", a: { x: 1204.3, y: -378, z: 90 }, b: "p0" },
    { id: "p01", a: "p0", b: "p1" },
    ...COLS.map((_, i) => ({ id: `w${i}`, a: `p${i < 2 ? 0 : 1}`, b: `c${i}` })),
  ],
};
