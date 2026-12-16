// The motor works, in the basin north of the east steel works: 75 Steel Pipe a minute from the steel
// works' west box become 7.5 Motor. Three stator makers stand north of the feed lines and three rotor
// makers south of them, so each row sends one part east, where two motor makers take both.
// The pipe line runs 2.5 m over the wire line, and the rotor line as much over the stator line: a
// branch from the upper one slopes down across the lower. The wire box is filled by the hauler.
import { cells } from "../kit.mjs";

const P = 83;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const B = -304;
const PIPE_Y = B - 2.5;
const WIRE_Y = B + 2.5;
const N = B - 19.5;
const S = B + 14.5;
const UP = P + 3.5;
const COLS = [1264, 1276, 1288];
const ROTORS_X = 1300;
const STATORS_X = 1305;
const MOTOR_X = 1317;
const OUT_X = MOTOR_X + 8;
const MOTORS = [B - 6, B + 6];
const LANE = 1232;
const held = { flatZ: P, force: true };
const upper = { z: UP, force: true };

export default {
  name: "East motor works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: cells(1248, -330, 8, 7), force: true },
    { id: "motorFloor", t: 4, P, cells: [...cells(1312, -314, 2, 4), [1328, -314], [1328, -306], [1328, -298], [1320, -322], [1328, -322]], force: true },
    { id: "gangway", t: 1, P, cells: [[LANE, -306], [1240, -306]], force: true },
    { id: "stop1", t: 4, P: 88, cells: [[LANE, -232]], force: true },
    { id: "stop2", t: 4, P: 81, cells: [[LANE, -276]], force: true },
  ],
  pieces: [
    { id: "turn1", part: "merger", x: LANE, y: -188, z: 97, yaw: -90, force: true },
    { id: "stop1m", part: "merger", x: LANE, y: -232, z: 89, yaw: -90, force: true },
    { id: "stop2m", part: "merger", x: LANE, y: -276, z: 82, yaw: -90, force: true },
    { id: "turn2", part: "merger", x: LANE, y: PIPE_Y, yaw: 0, ...upper },
    { id: "wire", part: "box", x: COLS[0] - 10, y: WIRE_Y, yaw: -90, ...held },
    ...COLS.flatMap((x, i) => [
      { id: `pipe${i}`, part: "splitter", x: x + 2, y: PIPE_Y, yaw: 0, ...upper },
      { id: `wire${i}`, part: "splitter", x: x - 2, y: WIRE_Y, yaw: 0 },
      { id: `st${i}`, part: "assembler", x, y: N, yaw: 180, recipe: "Stator", ...held },
      { id: `ro${i}`, part: "assembler", x, y: S, yaw: 0, recipe: "Rotor", alternate: "Steel Rotor", ...held },
      { id: `stOut${i}`, part: "merger", x, y: N - 8, yaw: 0 },
      { id: `roOut${i}`, part: "merger", x, y: S + 8, yaw: 0 },
      { id: `p${i}`, part: "pole", x: x + 6, y: B },
    ]),
    { id: "stTurn", part: "merger", x: STATORS_X, y: N - 8, yaw: 90 },
    { id: "roTurn", part: "merger", x: ROTORS_X, y: S + 8, yaw: -90 },
    ...MOTORS.flatMap((y, i) => [
      { id: `stS${i}`, part: "splitter", x: STATORS_X, y: y - 2, yaw: 90 },
      { id: `roS${i}`, part: "splitter", x: ROTORS_X, y: y + 2, yaw: -90, ...upper },
      { id: `mo${i}`, part: "assembler", x: MOTOR_X, y, yaw: -90, recipe: "Motor", ...held },
      { id: `moOut${i}`, part: "merger", x: OUT_X, y, yaw: -90 },
    ]),
    { id: "motors", part: "box", x: OUT_X, y: MOTORS[0] - 10.5, yaw: 180, ...held },
    { id: "pm", part: "pole", x: MOTOR_X, y: B },
    { id: "lane", part: "pole", x: 1250, y: -256, z: 81 },
  ],
  belts: [
    // The steel works' west pipe box gives 75 a minute (specs/east-steel.mjs).
    { id: "pipeOut", from: { x: 1238, y: -188, z: 97 }, to: "turn1.Input2", query: MK2, force: true },
    { id: "down1", from: "turn1.Output1", to: "stop1m.Input1", query: MK2, force: true },
    { id: "down2", from: "stop1m.Output1", to: "stop2m.Input1", query: MK2, force: true },
    { id: "down3", from: "stop2m.Output1", to: "turn2.Input2", query: MK2, force: true },
    { id: "pipeA", from: "turn2.Output1", to: "pipe0.Input1", query: MK2, force: true },
    { id: "pipeB", from: "pipe0.Output1", to: "pipe1.Input1", force: true },
    { id: "pipeC", from: "pipe1.Output1", to: "pipe2.Input1", force: true },
    { id: "wireA", from: "wire.Output1", to: "wire0.Input1", query: MK3 },
    { id: "wireB", from: "wire0.Output1", to: "wire1.Input1", query: MK3 },
    { id: "wireC", from: "wire1.Output1", to: "wire2.Input1", query: MK2 },
    ...COLS.flatMap((_, i) => [
      { id: `stPipe${i}`, from: `pipe${i}.Output3`, to: `st${i}.Input1`, mode: "curve", force: true },
      { id: `roPipe${i}`, from: `pipe${i}.Output2`, to: `ro${i}.Input0`, mode: "curve", force: true },
      { id: `stWire${i}`, from: `wire${i}.Output3`, to: `st${i}.Input0`, force: true },
      { id: `roWire${i}`, from: `wire${i}.Output2`, to: `ro${i}.Input1`, force: true },
      { id: `stO${i}`, from: `st${i}.Output0`, to: `stOut${i}.Input2` },
      { id: `roO${i}`, from: `ro${i}.Output0`, to: `roOut${i}.Input3` },
    ]),
    ...[0, 1].flatMap((i) => [
      { id: `stL${i}`, from: `stOut${i}.Output1`, to: `stOut${i + 1}.Input1` },
      { id: `roL${i}`, from: `roOut${i}.Output1`, to: `roOut${i + 1}.Input1` },
    ]),
    { id: "stEast", from: "stOut2.Output1", to: "stTurn.Input2" },
    { id: "roEast", from: "roOut2.Output1", to: "roTurn.Input3" },
    { id: "stSouth", from: "stTurn.Output1", to: "stS0.Input1" },
    { id: "stSouth2", from: "stS0.Output1", to: "stS1.Input1" },
    { id: "roNorth", from: "roTurn.Output1", to: "roS1.Input1", mode: "curve", force: true },
    { id: "roNorth2", from: "roS1.Output1", to: "roS0.Input1", force: true },
    ...MOTORS.flatMap((_, i) => [
      { id: `moSt${i}`, from: `stS${i}.Output3`, to: `mo${i}.Input0` },
      { id: `moRo${i}`, from: `roS${i}.Output2`, to: `mo${i}.Input1`, mode: "curve", force: true },
      { id: `moO${i}`, from: `mo${i}.Output0`, to: `moOut${i}.Input3` },
    ]),
    { id: "moNorth", from: "moOut1.Output1", to: "moOut0.Input1" },
    { id: "moBox", from: "moOut0.Output1", to: "motors.Input0" },
  ],
  wires: [
    // From the last pole of the east power line (specs/east-line.mjs).
    { id: "feed", a: { x: 1239, y: -200, z: 99.3 }, b: "lane" },
    { id: "feed2", a: "lane", b: "p0" },
    { id: "p01", a: "p0", b: "p1" },
    { id: "p12", a: "p1", b: "p2" },
    { id: "p2m", a: "p2", b: "pm" },
    ...COLS.flatMap((_, i) => [
      { id: `wst${i}`, a: `p${i}`, b: `st${i}` },
      { id: `wro${i}`, a: `p${i}`, b: `ro${i}` },
    ]),
    { id: "wm0", a: "pm", b: "mo0" },
    { id: "wm1", a: "pm", b: "mo1" },
  ],
};
