// The east steel works, in the grass basin among the three pure iron and three pure coal nodes east of
// the lake: five foundries make 225 Steel Ingot a minute from one Mk.2 miner on each side. Five
// makers turn half of it into Steel Pipe for the motor works (specs/motor-works.mjs), in the box at the west end,
// and five the other half into Steel Beam, in the box at the east end.
// The iron comes off the north edge of its shelf by a lift, 44 m down. A lift folds back on itself, so
// its foot faces the cliff: two mergers turn the ore round. The coal runs 2.5 m over the iron, so each
// foundry's coal slopes down across it.
const P = 96;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const STEP = 18;
const X0 = 1256;
const FY = -209;
const IRON_Y = FY - 9;
const COAL_Y = FY - 14;
const OUT_Y = FY + 21;
const SHELF = 140.3;
// The lift is whole metres tall, so its foot stands 0.3 m over the floor's belts.
const FOOT = { x: 1194, y: -203, z: P + 1.3 };

const FOUNDRIES = [0, 1, 2, 3, 4];
const last = FOUNDRIES.length - 1;
const fx = (i) => X0 + STEP * i;
const MAKERS = FOUNDRIES.flatMap((i) => [fx(i) - 7, fx(i) + 3]);
// The makers' parts leave the row both ways, half to each end.
const HALF = MAKERS.length / 2;
const west = (k) => k < HALF;
const held = { flatZ: P, force: true };

const cells = [];
for (let x = 1248; x <= 1336; x += 8) {
  for (let y = -222; y <= -190; y += 8) {
    cells.push([x, y]);
  }
}
cells.push([1240, -190], [1344, -190]);

// The belts that share ore out along a line of splitters: what is left to carry sets the belt.
const share = (i) => (i < 2 ? MK3 : i < 4 ? MK2 : undefined);

export default {
  name: "East steel works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells, force: true },
    { id: "shelf", t: 1, P: SHELF, cells: [[1186, -203], [1194, -203]], force: true },
    { id: "foot", t: 4, P, cells: [[1190, -203], [1190, -211], [1190, -219], [1222, -219]], force: true },
  ],
  pieces: [
    { id: "ironMiner", part: "miner2", x: 1162.4, y: -155.5, z: 140.3, yaw: 180, force: true },
    { id: "coalMiner", part: "miner2", x: 1362.9, y: -209.2, z: 94.3, yaw: 90, force: true },
    { id: "top", part: "merger", x: 1190, y: -203, z: SHELF + 1, yaw: 0, force: true },
    { id: "turn1", part: "merger", x: 1190, y: -203, z: FOOT.z, yaw: -90, force: true },
    { id: "turn2", part: "merger", x: 1190, y: IRON_Y, yaw: 0, force: true },
    { id: "joint", part: "merger", x: 1222, y: IRON_Y, yaw: 0, force: true },
    ...FOUNDRIES.flatMap((i) => [
      { id: `iron${i}`, part: "splitter", x: fx(i) - 2, y: IRON_Y, yaw: 0 },
      { id: `coal${i}`, part: "splitter", x: fx(i) + 2, y: COAL_Y, z: P + 3.5, yaw: 180, force: true },
      { id: `f${i}`, part: "foundry", x: fx(i), y: FY, yaw: 0, recipe: "Steel Ingot", ...held },
      { id: `steel${i}`, part: "splitter", x: fx(i) - 2, y: FY + 6, yaw: 90 },
      { id: `pa${i}`, part: "pole", x: fx(i) + 7, y: FY + 5.5 },
      { id: `pb${i}`, part: "pole", x: fx(i) - 2, y: FY + 9.5 },
    ]),
    ...MAKERS.flatMap((x, k) => [
      { id: `m${k}`, part: "constructor", x, y: FY + 13, yaw: 0, recipe: west(k) ? "Steel Pipe" : "Steel Beam", ...held },
      { id: `o${k}`, part: "merger", x, y: OUT_Y, yaw: west(k) ? 180 : 0 },
    ]),
    { id: "pipesW", part: "box", x: MAKERS[0] - 7, y: OUT_Y, yaw: 90, ...held },
    { id: "pipesE", part: "box", x: MAKERS.at(-1) + 7, y: OUT_Y, yaw: -90, ...held },
  ],
  belts: [
    { id: "ironTop", from: "ironMiner.Output0", to: "top.Input1", query: MK3, mode: "curve", force: true },
    { id: "drop", from: "top.Output1", to: FOOT, query: "Conveyor Lift Mk.3", force: true },
    { id: "foot", from: FOOT, to: "turn1.Input2", query: MK3, force: true },
    { id: "corner", from: "turn1.Output1", to: "turn2.Input2", query: MK3, force: true },
    { id: "ironA", from: "turn2.Output1", to: "joint.Input1", query: MK3, force: true },
    { id: "ironB", from: "joint.Output1", to: "iron0.Input1", query: MK3, force: true },
    { id: "coalIn", from: "coalMiner.Output0", to: `coal${last}.Input1`, query: MK3, mode: "curve", force: true },
    ...FOUNDRIES.slice(1).flatMap((i) => [
      { id: `ironL${i}`, from: `iron${i - 1}.Output1`, to: `iron${i}.Input1`, query: share(i) },
      { id: `coalL${i}`, from: `coal${last - i + 1}.Output1`, to: `coal${last - i}.Input1`, query: share(i), force: true },
    ]),
    ...FOUNDRIES.flatMap((i) => [
      { id: `ironF${i}`, from: `iron${i}.Output2`, to: `f${i}.Input1` },
      { id: `coalF${i}`, from: `coal${i}.Output3`, to: `f${i}.Input0`, mode: "curve", force: true },
      { id: `steelF${i}`, from: `f${i}.Output2`, to: `steel${i}.Input1` },
      { id: `toA${i}`, from: `steel${i}.Output2`, to: `m${2 * i}.Input0`, mode: "curve" },
      { id: `toB${i}`, from: `steel${i}.Output3`, to: `m${2 * i + 1}.Input0`, mode: "curve" },
    ]),
    ...MAKERS.map((_, k) => ({ id: `mo${k}`, from: `m${k}.Output0`, to: `o${k}.${west(k) ? "Input2" : "Input3"}` })),
    ...MAKERS.slice(1, HALF).map((_, j) => ({ id: `w${j}`, from: `o${j + 1}.Output1`, to: `o${j}.Input1` })),
    ...MAKERS.slice(HALF + 1).map((_, j) => ({ id: `e${j}`, from: `o${HALF + j}.Output1`, to: `o${HALF + j + 1}.Input1` })),
    { id: "inW", from: "o0.Output1", to: "pipesW.Input0", query: MK2 },
    { id: "inE", from: `o${MAKERS.length - 1}.Output1`, to: "pipesE.Input0", query: MK2 },
  ],
  wires: [
    // From the last two poles of the east power line (specs/east-line.mjs).
    { id: "wIron", a: { x: 1161, y: -189, z: 147.2 }, b: "ironMiner" },
    { id: "feedA", a: { x: 1239, y: -200, z: 99.3 }, b: "pa0" },
    { id: "feedB", a: { x: 1239, y: -200, z: 99.3 }, b: "pb0" },
    ...FOUNDRIES.slice(1).flatMap((i) => [
      { id: `wa${i}`, a: `pa${i - 1}`, b: `pa${i}` },
      { id: `wb${i}`, a: `pb${i - 1}`, b: `pb${i}` },
    ]),
    ...FOUNDRIES.flatMap((i) => [
      { id: `wf${i}`, a: `pa${i}`, b: `f${i}` },
      { id: `wm${i}a`, a: `pb${i}`, b: `m${2 * i}` },
      { id: `wm${i}b`, a: `pb${i}`, b: `m${2 * i + 1}` },
    ]),
    { id: "wCoal", a: `pa${last}`, b: "coalMiner" },
  ],
};
