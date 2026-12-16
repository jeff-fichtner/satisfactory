// The east frame works, in the basin west of the motor works: 100 Steel Pipe a minute. Coal
// comes off its own node by belt and runs 2.5 m over the iron line, as in the east steel works; the iron
// ore is mined on the plateau to the south and brought into the ore box by the hauler. Each foundry feeds one
// pipe maker. The pipes pass two assemblers for Versatile Framework, which stand still, and end in a
// box of their own, which the hauler draws from.
import { cells } from "../kit.mjs";

const P = 80;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const FY = -304;
const IRON_Y = FY + 9;
const COAL_Y = FY + 14;
const BEAM_Y = FY - 17;
const VY = -341.5;
const OUT_Y = VY - 8;
// Along the ore lines, which run west.
const COLS = [1210, 1198, 1186, 1174, 1162];
const VF = [1220, 1233];
const COAL = { x: 1227, y: -269.7, z: 81.5 };
const IRON = { x: 1285.7, y: 18, z: 155.4 };
const held = { flatZ: P, force: true };
const upper = { z: P + 3.5, force: true };
const share = (i) => (i < 2 ? MK3 : i < 4 ? MK2 : undefined);

export const PIPE_BOX = [1235, -313.5, P];

export default {
  name: "East frame works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: cells(1156, -323, 8, 5), force: true },
    { id: "frameFloor", t: 4, P, cells: [...cells(1220, -347, 2, 8), ...cells(1236, -347, 1, 5), [1212, -347], [1204, -347], [1236, -307]], force: true },
    { id: "ore", t: 1, P: IRON.z, cells: [[IRON.x, 32], [IRON.x, 40]], force: true },
  ],
  pieces: [
    { id: "coalMiner", part: "miner2", ...COAL, yaw: 180, force: true },
    { id: "ironMiner", part: "miner2", ...IRON, yaw: 0, force: true },
    { id: "oreBox", part: "box", x: IRON.x, y: 35, z: IRON.z, yaw: 0, flatZ: IRON.z, force: true },
    { id: "coalTurn", part: "merger", x: COAL.x, y: COAL_Y, yaw: 180, ...upper },
    { id: "iron", part: "box", x: 1225, y: IRON_Y, yaw: 90, ...held },
    ...COLS.flatMap((x, i) => [
      { id: `iron${i}`, part: "splitter", x: x + 2, y: IRON_Y, yaw: 180 },
      { id: `coal${i}`, part: "splitter", x: x - 2, y: COAL_Y, yaw: 180, ...upper },
      { id: `f${i}`, part: "foundry", x, y: FY, yaw: 180, recipe: "Steel Ingot", ...held },
      { id: `b${i}`, part: "constructor", x: x + 2, y: FY - 10, yaw: 180, recipe: "Steel Pipe", ...held },
      { id: `bo${i}`, part: "merger", x: x + 2, y: BEAM_Y, yaw: 0 },
      { id: `g${i}`, part: "pole", x: x + 8, y: FY - 8 },
    ]),
    ...VF.flatMap((x, i) => [
      { id: `bs${i}`, part: "splitter", x: x + 2, y: BEAM_Y, yaw: 0 },
      { id: `mf${i}`, part: "box", x: x - 2, y: VY + 14, yaw: 180, ...held },
      { id: `vf${i}`, part: "assembler", x, y: VY, yaw: 180, recipe: "Versatile Framework", ...held },
      { id: `vo${i}`, part: "merger", x, y: OUT_Y, yaw: 180 },
    ]),
    { id: "frames", part: "box", x: 1209, y: OUT_Y, yaw: 90, ...held },
    { id: "beamsOver", part: "box", x: PIPE_BOX[0], y: PIPE_BOX[1], yaw: 0, ...held },
    { id: "gv", part: "pole", x: 1226.5, y: -335 },
    { id: "u1", part: "pole", x: 1345, y: -35, z: 163, force: true },
  ],
  belts: [
    { id: "coalUp", from: "coalMiner.Output0", to: "coalTurn.Input3", query: MK3, mode: "curve", force: true },
    { id: "coalIn", from: "coalTurn.Output1", to: "coal0.Input1", query: MK3, force: true },
    { id: "oreIn", from: "ironMiner.Output0", to: "oreBox.Input0", query: MK3, mode: "curve", force: true },
    { id: "ironIn", from: "iron.Output1", to: "iron0.Input1", query: MK3 },
    ...COLS.slice(1).flatMap((_, k) => [
      { id: `ironL${k}`, from: `iron${k}.Output1`, to: `iron${k + 1}.Input1`, query: share(k + 1) },
      { id: `coalL${k}`, from: `coal${k}.Output1`, to: `coal${k + 1}.Input1`, query: share(k + 1), force: true },
      // The pipes run back east, 20 a minute from each maker.
      { id: `beamL${k}`, from: `bo${k + 1}.Output1`, to: `bo${k}.Input1`, query: MK2 },
    ]),
    ...COLS.flatMap((_, i) => [
      { id: `ironF${i}`, from: `iron${i}.Output2`, to: `f${i}.Input1` },
      { id: `coalF${i}`, from: `coal${i}.Output2`, to: `f${i}.Input0`, mode: "curve", force: true },
      { id: `steel${i}`, from: `f${i}.Output2`, to: `b${i}.Input0` },
      { id: `beam${i}`, from: `b${i}.Output0`, to: `bo${i}.Input2` },
    ]),
    { id: "beamsV0", from: "bo0.Output1", to: "bs0.Input1", query: MK2 },
    { id: "beamsV1", from: "bs0.Output1", to: "bs1.Input1", query: MK2 },
    { id: "beamsLeft", from: "bs1.Output2", to: "beamsOver.Input0", query: MK2 },
    ...VF.flatMap((_, i) => [
      { id: `vb${i}`, from: `bs${i}.Output3`, to: `vf${i}.Input1` },
      { id: `vm${i}`, from: `mf${i}.Output1`, to: `vf${i}.Input0` },
      { id: `vOut${i}`, from: `vf${i}.Output0`, to: `vo${i}.Input3` },
    ]),
    { id: "vWest", from: "vo1.Output1", to: "vo0.Input1" },
    { id: "vBox", from: "vo0.Output1", to: "frames.Input0" },
  ],
  wires: [
    // From the motor works' pole in the lane (specs/motor-works.mjs).
    { id: "feed", a: { x: 1250, y: -256, z: 88 }, b: "g0" },
    { id: "feedV", a: { x: 1250, y: -256, z: 88 }, b: "gv" },
    ...COLS.slice(1).map((_, k) => ({ id: `gg${k}`, a: `g${k}`, b: `g${k + 1}` })),
    ...COLS.flatMap((_, i) => [
      { id: `wf${i}`, a: `g${i}`, b: `f${i}` },
      { id: `wb${i}`, a: `g${i}`, b: `b${i}` },
    ]),
    { id: "wv0", a: "gv", b: "vf0" },
    { id: "wv1", a: "gv", b: "vf1" },
    { id: "wCoal", a: "gv", b: "coalMiner" },
    // From the wire works' line over the plateau (specs/wire-works.mjs).
    { id: "t2u", a: { x: 1410, y: -80, z: 171 }, b: "u1" },
    { id: "wIron", a: "u1", b: "ironMiner" },
  ],
};
