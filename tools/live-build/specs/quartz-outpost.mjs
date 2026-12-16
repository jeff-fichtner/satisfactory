// The quartz outpost on the pure node south of the plateau, and its power line from the north line's
// cliff pole (specs/north-line.mjs). A Mk.1 miner's 120 quartz a minute feeds two Silica makers, 75 a
// minute together; the rest of the quartz goes to a box of its own. haul.mjs carries the silica away.
const P = 134.2;
const NODE = { x: 379.3, y: 1209.4, z: 133.7 };
const X = 393;
const Y = NODE.y;

// The line crosses the plateau, steps down its south cliff on a pole set in the rock, and over a ridge.
const line = [
  [340, 50, 240.7],
  [347, 130, 225.1],
  [350, 218, 225.3],
  [353, 306, 235],
  [357, 395, 234.1],
  [360, 483, 234.3],
  [363, 571, 237.2],
  [366, 659, 237.9],
  [370, 748, 232.1],
  [373, 830, 212.4],
  [373.3, 842, 160],
  [375, 890, 94.4],
  [377, 960, 93.7],
  [379, 1012, 149.9],
  [384, 1106, 130],
].map(([x, y, z], i) => ({ id: `q${i}`, part: "poleAt", x, y, z }));

const held = { flatZ: P, force: true };

export default {
  name: "Quartz outpost",
  P,
  pads: [{ id: "floor", t: 1, P, cells: [-20, -12, -4, 4, 12, 20].map((dy) => [X, Y + dy]).concat([[X + 8, Y - 4], [X + 8, Y + 4]]), force: true }],
  pieces: [
    ...line,
    { id: "miner", part: "miner", ...NODE, yaw: -90, force: true },
    { id: "split", part: "splitter", x: X, y: Y, yaw: 0 },
    { id: "c1", part: "constructor", x: X, y: Y + 7, yaw: 0, recipe: "Silica", ...held },
    { id: "c2", part: "constructor", x: X, y: Y - 7, yaw: 180, recipe: "Silica", ...held },
    { id: "silica1", part: "box", x: X, y: Y + 17, yaw: 0, ...held },
    { id: "silica2", part: "box", x: X, y: Y - 17, yaw: 180, ...held },
    { id: "quartz", part: "box", x: X + 9, y: Y, yaw: -90, ...held },
    { id: "pole", part: "pole", x: 399.5, y: 1200 },
  ],
  belts: [
    { id: "ore", from: "miner.Output0", to: "split.Input1", query: "Conveyor Belt Mk.2", mode: "curve" },
    { id: "in1", from: "split.Output2", to: "c1.Input0" },
    { id: "in2", from: "split.Output3", to: "c2.Input0" },
    { id: "rest", from: "split.Output1", to: "quartz.Input0", query: "Conveyor Belt Mk.2" },
    { id: "out1", from: "c1.Output0", to: "silica1.Input0" },
    { id: "out2", from: "c2.Output0", to: "silica2.Input0" },
  ],
  wires: [
    { id: "start", a: { x: 333, y: -36, z: 214.7 }, b: "q0" },
    ...line.slice(1).map((p, i) => ({ id: `lq${i + 1}`, a: `q${i}`, b: p.id })),
    { id: "in", a: `q${line.length - 1}`, b: "pole" },
    { id: "wMiner", a: "pole", b: "miner" },
    { id: "wC1", a: "pole", b: "c1" },
    { id: "wC2", a: "pole", b: "c2" },
  ],
};
