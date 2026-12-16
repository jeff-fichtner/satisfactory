// The coal plant's east bank (Jeff's plant north of the base): two generators on the free east half
// of his pad, facing the lake, opposite the west row. Their coal comes from its own miner on the
// normal node beside the west row's (60 a minute, twice what they burn), over a straight Mk.1
// trunk across the sand. The trunk runs down the pad's east edge with a splitter per generator.
// Water: cross junctions at `water` below stand between the generators and the trunk, piped to
// the second pump's line. The runner lays no pipes; they are built with `call build_line`.
const P = -48.1;
const YAW = 80;
const ORIGIN = { x: -823.8, y: 1494.5 };

// The plant is turned 10 degrees: u runs east along its rows, v south from the first generator.
const at = (u, v) => {
  const a = ((YAW - 90) * Math.PI) / 180;
  const round = (n) => Math.round(n * 100) / 100;
  return { x: round(ORIGIN.x + u * Math.cos(a) - v * Math.sin(a)), y: round(ORIGIN.y + u * Math.sin(a) + v * Math.cos(a)) };
};

export const water = { j1: at(49, 2), j2: at(49, 12), j3: at(49, 22), z: -46.3 };

const pieces = [
  { id: "miner", part: "miner", x: -867.9, y: 1382, z: -35.5, yaw: -45.7, force: true },
  { id: "j1", part: "merger", x: -832.3, y: 1417.1, z: -37.9, yaw: 44.6, force: true },
  { id: "j2", part: "merger", x: -802.4, y: 1446.6, z: -40.9, yaw: 44.6, force: true },
  { id: "s1", part: "splitter", ...at(53, -2), yaw: YAW },
  { id: "s2", part: "splitter", ...at(53, 8), yaw: YAW },
  { id: "e1", part: "coalGenerator", ...at(34, 0), yaw: YAW - 180 },
  { id: "e2", part: "coalGenerator", ...at(34, 10), yaw: YAW - 180 },
  { id: "pole", part: "pole", ...at(18, 8) },
];

export default {
  name: "Coal plant, east bank",
  P,
  // Two more cells beside the pad Jeff laid, on its grid.
  pads: [{ id: "edge", t: 4, P: -48.07, yaw: YAW, cells: [[-767.39, 1491.7], [-768.78, 1483.82]] }],
  pieces,
  belts: [
    { id: "trunk1", from: "miner.Output0", to: "j1.Input1" },
    { id: "trunk2", from: "j1.Output1", to: "j2.Input1" },
    { id: "trunk3", from: "j2.Output1", to: "s1.Input1" },
    { id: "s1s2", from: "s1.Output1", to: "s2.Input1" },
    { id: "coal1", from: "s1.Output2", to: "e1.Input0" },
    { id: "coal2", from: "s2.Output2", to: "e2.Input0" },
  ],
  wires: [
    { id: "wMiner", a: { x: -870.1, y: 1421.2, z: -34.6 }, b: "miner" },
    { id: "wPole", a: { x: -801, y: 1527, z: -41.1 }, b: "pole" },
    { id: "wE1", a: "pole", b: "e1" },
    { id: "wE2", a: "pole", b: "e2" },
  ],
};
