// The lake coal plant, on the shelf north of the aluminium works: ten generators, 750 MW, in two rows
// that face each other across a coal line of 150 a minute. The line starts at a box at its east end,
// which the hauler (haul.mjs) fills, and runs west with a splitter per pair of generators. Each row's
// water comes from two pumps on the lake, 240 m3 a minute where five generators boil 225.
import { cells } from "../kit.mjs";

const P = 136.5;
const PIPE_Z = P + 1.8;
const Y = -444;
const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const PORT = "FGPipeConnectionFactory";
// East to west, as the coal runs. A south generator stands 4 m east of its pair, so that one splitter serves both.
const COLUMNS = [570, 560, 550, 540, 530];
const held = { flatZ: P, force: true };
const joint = (id, x, y) => ({ id, part: "junction", x, y, z: PIPE_Z, yaw: 0 });
const pump = (id, x, y) => ({ id, part: "waterPump", x, y, z: 131.1, yaw: 90, force: true });
const pole = (id, x, y) => ({ id, part: "pole", x, y });
const each = (make) => COLUMNS.flatMap((x, i) => make(x, i));
const chain = (make) => COLUMNS.slice(1).map((_, i) => make(i, i + 1));

const coal = { id: "coal", part: "box", x: 583, y: Y, yaw: 90, ...held };

export const COAL_BOX = [coal.x, coal.y, P];

export default {
  name: "Lake coal plant",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(524, -480, 9, 10), force: true }],
  pieces: [
    coal,
    ...each((x, i) => [
      { id: `n${i}`, part: "coalGenerator", x, y: Y - 19, yaw: 0, ...held },
      { id: `s${i}`, part: "coalGenerator", x: x + 4, y: Y + 19, yaw: 180, ...held },
      { id: `split${i}`, part: "splitter", x: x + 2, y: Y, yaw: 180 },
      joint(`wn${i}`, x - 2, Y - 4),
      joint(`ws${i}`, x + 6, Y + 4),
    ]),
    joint("wellN", 512, Y - 4),
    joint("wellS", 512, Y + 4),
    joint("meetN", 500, -462),
    joint("meetS", 500, -412),
    pump("p0", 490, -440),
    pump("p1", 460, -430),
    pump("p2", 480, -408),
    pump("p3", 466, -384),
    pole("pn0", 535, Y - 34),
    pole("pn1", 555, Y - 34),
    pole("pn2", 575, Y - 34),
    pole("ps0", 539, Y + 34),
    pole("ps1", 559, Y + 34),
    pole("ps2", 579, Y + 34),
    pole("pwN", 521, Y - 12),
    pole("pwS", 521, Y + 12),
  ],
  belts: [
    { id: "start", from: "coal.Output1", to: "split0.Input1", query: MK3 },
    ...chain((i, k) => ({ id: `coal${k}`, from: `split${i}.Output1`, to: `split${k}.Input1`, query: i < 3 ? MK2 : undefined })),
    ...each((_, i) => [
      { id: `cn${i}`, from: `split${i}.Output2`, to: `n${i}.Input0` },
      { id: `cs${i}`, from: `split${i}.Output3`, to: `s${i}.Input0` },
    ]),
  ],
  pipes: [
    ...each((_, i) => [
      { id: `in${i}n`, from: `wn${i}.Connection3`, to: `n${i}.${PORT}` },
      { id: `in${i}s`, from: `ws${i}.Connection2`, to: `s${i}.${PORT}` },
    ]),
    ...chain((i, k) => ({ id: `wn${k}-${i}`, from: `wn${k}.Connection1`, to: `wn${i}.Connection0` })),
    ...chain((i, k) => ({ id: `ws${k}-${i}`, from: `ws${k}.Connection1`, to: `ws${i}.Connection0` })),
    { id: "mainN", from: "wellN.Connection1", to: "wn4.Connection0" },
    { id: "mainS", from: "wellS.Connection1", to: "ws4.Connection0" },
    { id: "p0", from: `p0.${PORT}`, to: "wellN.Connection0", mode: "curve" },
    { id: "p1", from: `p1.${PORT}`, to: "meetN.Connection0", mode: "curve" },
    { id: "mainMeetN", from: "meetN.Connection1", to: "wellN.Connection3", mode: "curve" },
    { id: "p2", from: `p2.${PORT}`, to: "meetS.Connection0", mode: "curve" },
    { id: "p3", from: `p3.${PORT}`, to: "meetS.Connection2", mode: "curve" },
    { id: "mainMeetS", from: "meetS.Connection3", to: "wellS.Connection2", mode: "curve" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the aluminium works' pole between its alumina refineries (specs/aluminium-works.mjs).
    { id: "grid", a: { x: 521, y: -371.7, z: 144 }, b: "pwS" },
    { id: "west", a: "pwS", b: "pwN" },
    { id: "wp2", a: "pwS", b: "p2" },
    { id: "wp3", a: "pwS", b: "p3" },
    { id: "wp0", a: "pwN", b: "p0" },
    { id: "wp1", a: "pwN", b: "p1" },
    { id: "north", a: "pwN", b: "pn0" },
    { id: "pn0-1", a: "pn0", b: "pn1" },
    { id: "pn1-2", a: "pn1", b: "pn2" },
    { id: "cross", a: "pn2", b: "ps2" },
    { id: "ps2-1", a: "ps2", b: "ps1" },
    { id: "ps1-0", a: "ps1", b: "ps0" },
    ...[["pn2", "n0"], ["pn1", "n1"], ["pn1", "n2"], ["pn0", "n3"], ["pn0", "n4"], ["ps2", "s0"], ["ps1", "s1"], ["ps1", "s2"], ["ps0", "s3"], ["ps0", "s4"]].map(([a, b]) => ({ id: `w${b}`, a, b })),
  ],
};
