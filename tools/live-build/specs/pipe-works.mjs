// The pipe works, east of the beam works on the same flat: three foundries make 120 Steel Ingot a
// minute, as much as its coal allows, and six makers turn it into 80 Steel Pipe. The iron runs west
// off its node 2.5 m over the coal line; the coal is hauled in from the basin (specs/coal-outpost.mjs)
// into the box at the west end.
import { cells } from "../kit.mjs";

const P = 106;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const IRON = { x: 708.7, y: -781.3, z: 106 };
const COLS = [690, 672, 654];
const last = COLS.length - 1;
const FY = IRON.y + 14;
const COAL_Y = FY - 9;
const OUT_Y = FY + 21;
const MAKERS = [...COLS].reverse().flatMap((x) => [x - 7, x + 3]);
const held = { flatZ: P, force: true };
const upper = { z: P + 3.5, force: true };
const round = (v) => Math.round(v * 10) / 10;

export const COAL_BOX = [645, round(COAL_Y), P];
export const PIPE_BOX = [702, round(OUT_Y), P];

export default {
  name: "Pipe works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(644, IRON.y - 1, 8, 6), force: true }],
  pieces: [
    { id: "miner", part: "miner2", ...IRON, yaw: 90, force: true },
    { id: "coalBox", part: "box", x: COAL_BOX[0], y: COAL_Y, yaw: -90, ...held },
    ...COLS.flatMap((x, i) => [
      { id: `iron${i}`, part: "splitter", x: x - 2, y: IRON.y, yaw: 180, ...upper },
      { id: `coal${i}`, part: "splitter", x: x + 2, y: COAL_Y, yaw: 0 },
      { id: `f${i}`, part: "foundry", x, y: FY, yaw: 0, recipe: "Steel Ingot", ...held },
      { id: `steel${i}`, part: "splitter", x: x - 2, y: FY + 6, yaw: 90 },
      { id: `pa${i}`, part: "pole", x: x + 7, y: FY + 5.5 },
      { id: `pb${i}`, part: "pole", x: x - 2, y: FY + 9.5 },
    ]),
    ...MAKERS.flatMap((x, k) => [
      { id: `m${k}`, part: "constructor", x, y: FY + 13, yaw: 0, recipe: "Steel Pipe", ...held },
      { id: `o${k}`, part: "merger", x, y: OUT_Y, yaw: 0 },
    ]),
    { id: "pipes", part: "box", x: PIPE_BOX[0], y: OUT_Y, yaw: -90, ...held },
  ],
  belts: [
    { id: "ironIn", from: "miner.Output0", to: "iron0.Input1", query: MK3, mode: "curve", force: true },
    { id: "coalIn", from: "coalBox.Output1", to: `coal${last}.Input1`, query: MK2 },
    ...COLS.slice(1).flatMap((_, i) => [
      { id: `ironL${i + 1}`, from: `iron${i}.Output1`, to: `iron${i + 1}.Input1`, query: MK2, force: true },
      { id: `coalL${i + 1}`, from: `coal${last - i}.Output1`, to: `coal${last - i - 1}.Input1`, query: MK2 },
    ]),
    ...COLS.flatMap((_, i) => {
      // The makers are numbered from the west, the foundries from the east.
      const k = 2 * (last - i);
      return [
        { id: `ironF${i}`, from: `iron${i}.Output3`, to: `f${i}.Input1`, mode: "curve", force: true },
        { id: `coalF${i}`, from: `coal${i}.Output2`, to: `f${i}.Input0` },
        { id: `steelF${i}`, from: `f${i}.Output2`, to: `steel${i}.Input1` },
        { id: `toA${i}`, from: `steel${i}.Output2`, to: `m${k}.Input0`, mode: "curve" },
        { id: `toB${i}`, from: `steel${i}.Output3`, to: `m${k + 1}.Input0`, mode: "curve" },
      ];
    }),
    ...MAKERS.map((_, k) => ({ id: `mo${k}`, from: `m${k}.Output0`, to: `o${k}.Input3` })),
    ...MAKERS.slice(1).map((_, k) => ({ id: `oL${k}`, from: `o${k}.Output1`, to: `o${k + 1}.Input1`, query: k > 2 ? MK2 : undefined })),
    { id: "toBox", from: `o${MAKERS.length - 1}.Output1`, to: "pipes.Input0", query: MK2 },
  ],
  wires: [
    // From the last pole of the beam works' line (specs/beam-works.mjs).
    { id: "feed", a: { x: 652, y: -700, z: 113.2 }, b: `pb${last}` },
    { id: "wMiner", a: "pa0", b: "miner" },
    ...COLS.flatMap((_, i) => [
      { id: `wf${i}`, a: `pa${i}`, b: `f${i}` },
      { id: `wab${i}`, a: `pa${i}`, b: `pb${i}` },
      { id: `wm${i}a`, a: `pb${i}`, b: `m${2 * (last - i)}` },
      { id: `wm${i}b`, a: `pb${i}`, b: `m${2 * (last - i) + 1}` },
    ]),
    ...COLS.slice(1).map((_, i) => ({ id: `wp${i + 1}`, a: `pa${i}`, b: `pa${i + 1}` })),
  ],
};
