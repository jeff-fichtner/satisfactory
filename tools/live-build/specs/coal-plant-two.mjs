// The second coal plant, on the sand east of Jeff's, on a pad 2 m above his: twelve generators in
// two rows that face each other across the coal trunk. Their coal comes from the two normal nodes
// under the arch to the north, a Mk.2 miner on one and a Mk.1 on the other (180 a minute, what twelve
// generators burn at 100%), down the flat valley on a Mk.3 trunk and round the pad's east side. The
// trunk runs west between the rows with a splitter per pair of generators.
// Water: a cross junction per generator (wj and the generator's number) stands between the
// generators and the trunk. Five pumps feed them: one on the lake at (-751, 1538), whose pipe is not
// listed here; p1 and p2, which meet at jw and join the first plant's pipes at its junction
// (-801, 1530); and p3 and p4, which meet at je1, off the pad's south edge, and go up the pad's east
// side to je2. The first plant's own two have 45 m3 a minute to spare.
const MK3 = "Conveyor Belt Mk.3";
const YAW = -10;
const P = -46.07;
const ORIGIN = { x: -823.8, y: 1494.5 };

// On the first plant's grid, which is turned 10 degrees: u runs east, v south.
export const at = (u, v) => {
  const a = (YAW * Math.PI) / 180;
  const round = (n) => Math.round(n * 100) / 100;
  return { x: round(ORIGIN.x + u * Math.cos(a) - v * Math.sin(a)), y: round(ORIGIN.y + u * Math.sin(a) + v * Math.cos(a)) };
};

// The first eight, then the four at the east end.
const us = [103, 93, 83, 73];
const usEast = [123, 113];
const PIPE_Z = P + 1.8;
const PUMP_Z = -54.8;
const junction = (id, u, v, z = PIPE_Z) => ({ id, part: "junction", ...at(u, v), z, yaw: YAW });
const pump = (id, u, v) => ({ id, part: "waterPump", ...at(u, v), z: PUMP_Z, yaw: YAW });
const water = [
  pump("p1", 40, 60),
  pump("p2", 16, 70),
  pump("p3", 120, 86),
  pump("p4", 100, 74),
  junction("jw", 16.3, 51, -45.4),
  junction("je1", 136, 53),
  junction("je2", 136, 19),
];
// Junctions by the generator they feed: g1-4 and g9-10 on the north row, g5-8 and g11-12 on the south.
const NORTH = [...us.map((u, i) => [i + 1, u]), ...usEast.map((u, i) => [i + 9, u])].sort((a, b) => b[1] - a[1]);
const SOUTH = [...us.map((u, i) => [i + 5, u]), ...usEast.map((u, i) => [i + 11, u])].sort((a, b) => b[1] - a[1]);
water.push(...NORTH.map(([g, u]) => junction(`wj${g}`, u - 2, 11)), ...SOUTH.map(([g, u]) => junction(`wj${g}`, u + 6, 19)));
const PORT = "FGPipeConnectionFactory";
// On the plant's grid a junction's Connection0 faces west, 1 east, 2 south and 3 north.
const chain = (row) => row.slice(1).map(([g], i) => ({ id: `w${row[i][0]}-${g}`, from: `wj${row[i][0]}.Connection0`, to: `wj${g}.Connection1` }));
const pipes = [
  ...chain(NORTH),
  ...chain(SOUTH),
  ...NORTH.map(([g]) => ({ id: `wg${g}`, from: `wj${g}.Connection3`, to: `g${g}.${PORT}` })),
  ...SOUTH.map(([g]) => ({ id: `wg${g}`, from: `wj${g}.Connection2`, to: `g${g}.${PORT}` })),
  { id: "cross", from: "wj1.Connection2", to: "wj6.Connection3", mode: "curve" },
  { id: "crossEast", from: "wj11.Connection3", to: "wj9.Connection1", mode: "curve" },
  { id: "eastIn", from: "je2.Connection0", to: "wj11.Connection1" },
  { id: "eastSide", from: "je1.Connection3", to: "je2.Connection2" },
  { id: "p3", from: `p3.${PORT}`, to: "je1.Connection2", mode: "curve" },
  { id: "p4", from: `p4.${PORT}`, to: "je1.Connection0", mode: "curve" },
  { id: "p1", from: `p1.${PORT}`, to: "jw.Connection1", mode: "curve" },
  { id: "p2", from: `p2.${PORT}`, to: "jw.Connection2", mode: "curve" },
  { id: "west", from: "jw.Connection3", to: { ...at(16.3, 39.9), z: -46.35 }, mode: "curve" },
].map((p) => ({ ...p, force: true }));

const cell = (u, v) => Object.values(at(u, v));
const columns = [72.04, 80.04, 88.04, 96.04, 104.04, 112.04, 120.04, 128.04, 136.04];
const rows = [-16.96, -8.96, -0.96, 7.04, 15.04, 23.04, 31.04, 39.04, 47.04];

// Sand pokes through the floor at the east end, so those four are held at floor height.
const generators = [
  ...us.map((u, i) => ({ id: `g${i + 1}`, part: "coalGenerator", ...at(u, -4), yaw: YAW })),
  ...us.map((u, i) => ({ id: `g${i + 5}`, part: "coalGenerator", ...at(u + 4, 34), yaw: YAW + 180 })),
  ...usEast.map((u, i) => ({ id: `g${i + 9}`, part: "coalGenerator", ...at(u, -4), yaw: YAW, flatZ: P, force: true })),
  ...usEast.map((u, i) => ({ id: `g${i + 11}`, part: "coalGenerator", ...at(u + 4, 34), yaw: YAW + 180, flatZ: P, force: true })),
];
const splitters = [...us, ...usEast].map((u, i) => ({ id: `s${i + 1}`, part: "splitter", ...at(u + 2, 15), yaw: YAW + 180 }));

export default {
  name: "Coal plant two",
  P,
  pads: [
    // Its south half stands over the shallows.
    { id: "floor", t: 4, P, yaw: YAW, cells: rows.flatMap((v) => columns.map((u) => cell(u, v))), force: true },
    // The sand falls away toward the lake at the south-west corner.
    { id: "under", t: 4, P: P - 4, yaw: YAW, cells: [cell(72.04, 7.04), cell(72.04, 15.04), cell(80.04, 15.04), cell(88.04, 15.04)] },
    { id: "underEast", t: 4, P: P - 4, yaw: YAW, cells: [cell(120.04, 47.04), cell(128.04, 47.04), cell(120.04, 39.04)], force: true },
  ],
  pieces: [
    { id: "miner", part: "miner2", x: -760, y: 1306, z: -36, yaw: -16.3, force: true },
    { id: "j1", part: "merger", x: -744.3, y: 1359.7, z: -38.2, yaw: 73.7, force: true },
    { id: "j2", part: "merger", x: -730.8, y: 1405.8, z: -38, yaw: 73.7, force: true },
    { id: "j4", part: "merger", ...at(134, -26), z: -42.6, yaw: YAW + 90, force: true },
    { id: "corner", part: "merger", ...at(134, 15), yaw: YAW + 180 },
    { id: "miner2", part: "miner", x: -784.2, y: 1291.7, z: -36.5, yaw: -20.2, force: true },
    { id: "k0", part: "merger", x: -769.7, y: 1330.9, z: -35.8, yaw: 69.8, force: true },
    { id: "k1", part: "merger", x: -757.7, y: 1363.6, z: -38.2, yaw: -16.3, force: true },
    { id: "poleK", part: "pole", x: -773.5, y: 1331, z: -36.9 },
    ...splitters,
    ...generators,
    ...water,
    { id: "pole1", part: "pole", ...at(98, -19) },
    { id: "pole2", part: "pole", ...at(78, -19) },
    { id: "pole3", part: "pole", x: -735, y: 1390, z: -39.2 },
    { id: "pole4", part: "pole", ...at(102, 49.5) },
    { id: "pole5", part: "pole", ...at(82, 49.5) },
    { id: "pole6", part: "pole", ...at(122, 49.5) },
    { id: "pole7", part: "pole", ...at(118, -19), z: -45 },
    { id: "pole8", part: "pole", ...at(132.6, 49.5) },
  ],
  belts: [
    { id: "trunk1", from: "miner.Output0", to: "j1.Input1", query: MK3 },
    { id: "trunk2", from: "j1.Output1", to: "j2.Input1", query: MK3 },
    { id: "spur0", from: "miner2.Output0", to: "k0.Input1" },
    { id: "spur1", from: "k0.Output1", to: "k1.Input3" },
    { id: "spur2", from: "k1.Output1", to: "j1.Input2" },
    { id: "trunk3", from: "j2.Output1", to: "j4.Input1", query: MK3, mode: "curve", force: true },
    { id: "trunk4", from: "j4.Output1", to: "corner.Input2", query: MK3, force: true },
    { id: "trunk5", from: "corner.Output1", to: "s5.Input1", query: MK3 },
    { id: "s5s6", from: "s5.Output1", to: "s6.Input1", query: MK3 },
    { id: "s6s1", from: "s6.Output1", to: "s1.Input1", query: MK3 },
    ...[1, 2, 3].map((i) => ({ id: `s${i}s${i + 1}`, from: `s${i}.Output1`, to: `s${i + 1}.Input1`, query: i === 1 ? "Conveyor Belt Mk.2" : undefined })),
    ...[1, 2, 3, 4].map((i) => ({ id: `coal${i}`, from: `s${i}.Output2`, to: `g${i}.Input0` })),
    ...[1, 2, 3, 4].map((i) => ({ id: `coal${i + 4}`, from: `s${i}.Output3`, to: `g${i + 4}.Input0` })),
    ...[5, 6].map((i) => ({ id: `coal${i + 4}`, from: `s${i}.Output2`, to: `g${i + 4}.Input0` })),
    ...[5, 6].map((i) => ({ id: `coal${i + 6}`, from: `s${i}.Output3`, to: `g${i + 6}.Input0` })),
  ],
  pipes,
  wires: [
    { id: "wOld", a: { x: -768.93, y: 1511.78, z: -41.1 }, b: "pole2" },
    { id: "w1", a: "pole1", b: "g1" },
    { id: "w2", a: "pole1", b: "g2" },
    { id: "w3", a: "pole2", b: "g3" },
    { id: "w4", a: "pole2", b: "g4" },
    { id: "wPoles", a: "pole1", b: "pole2" },
    { id: "wSouth", a: { x: -768.93, y: 1511.78, z: -41.1 }, b: "pole5" },
    { id: "wPolesS", a: "pole5", b: "pole4" },
    { id: "w5", a: "pole4", b: "g5" },
    { id: "w6", a: "pole4", b: "g6" },
    { id: "w7", a: "pole5", b: "g7" },
    { id: "w8", a: "pole5", b: "g8" },
    { id: "wNorth", a: "pole1", b: "pole3" },
    { id: "wMiner", a: "pole3", b: "miner" },
    { id: "wK", a: "pole3", b: "poleK" },
    { id: "wMiner2", a: "poleK", b: "miner2" },
    { id: "wPoles6", a: "pole4", b: "pole6" },
    { id: "wPoles8", a: "pole6", b: "pole8" },
    { id: "w11", a: "pole8", b: "g11" },
    { id: "wP3", a: "pole8", b: "p3" },
    { id: "wP4", a: "pole8", b: "p4" },
    { id: "w12", a: "pole6", b: "g12" },
    { id: "wPoles7", a: "pole6", b: "pole7" },
    { id: "w9", a: "pole7", b: "g9" },
    { id: "w10", a: "pole7", b: "g10" },
  ],
};
