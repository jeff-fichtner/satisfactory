// The concrete works on the limestone node by the lake, south-east of the oil works: a Mk.2 miner's
// 120 limestone a minute meets silica between two assemblers that stand face to face, each making 50
// Concrete a minute by the Fine Concrete recipe (12 limestone, 3 silica, 10 concrete). haul.mjs keeps
// the silica box filled.
// The miner stands 1.5 m over the node, on the rock around it.
const NODE = { x: 638.2, y: 83.8, z: 141.6 };
const P = 140.1;
const Y = NODE.y;
const X = 654;
const FLOOR = [
  ...[-28, -20, -12, -4, 4, 12, 20, 28].map((dy) => [652, dy]),
  ...[-12, -4, 4, 12].map((dy) => [660, dy]),
  ...[[644, -4], [668, -4], [668, 4]],
];

export default {
  name: "Concrete works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: FLOOR.map(([x, dy]) => [x, Y + dy]), force: true },
  ],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: -90, force: true },
    { id: "limestone", part: "splitter", x: X - 2, y: Y, yaw: 0 },
    { id: "silica", part: "splitter", x: X + 2, y: Y, yaw: 180 },
    { id: "a1", part: "assembler", x: X, y: Y + 10, yaw: 0, recipe: "Concrete", alternate: "Fine Concrete", flatZ: P, force: true },
    { id: "a2", part: "assembler", x: X, y: Y - 10, yaw: 180, recipe: "Concrete", alternate: "Fine Concrete", flatZ: P, force: true },
    { id: "silicaBox", part: "box", x: X + 10, y: Y, yaw: 90, flatZ: P, force: true },
    { id: "out1", part: "box", x: X, y: Y + 23, yaw: 0, flatZ: P, force: true },
    { id: "out2", part: "box", x: X, y: Y - 23, yaw: 180, flatZ: P, force: true },
    { id: "pole", part: "pole", x: 647.8, y: 79.5 },
  ],
  belts: [
    { id: "ore", from: "miner.Output0", to: "limestone.Input1", query: "Conveyor Belt Mk.2", mode: "curve" },
    { id: "lime1", from: "limestone.Output2", to: "a1.Input1" },
    { id: "lime2", from: "limestone.Output3", to: "a2.Input0" },
    { id: "silicaIn", from: "silicaBox.Output1", to: "silica.Input1" },
    { id: "silica1", from: "silica.Output3", to: "a1.Input0" },
    { id: "silica2", from: "silica.Output2", to: "a2.Input1" },
    { id: "c1", from: "a1.Output0", to: "out1.Input0" },
    { id: "c2", from: "a2.Output0", to: "out2.Input0" },
  ],
  wires: [
    // From the fuel plant's first pole (specs/oil-works.mjs).
    { id: "feed", a: { x: 574.8, y: 21, z: 141 }, b: "pole" },
    { id: "wMiner", a: "pole", b: "miner" },
    { id: "wA1", a: "pole", b: "a1" },
    { id: "wA2", a: "pole", b: "a2" },
  ],
};
