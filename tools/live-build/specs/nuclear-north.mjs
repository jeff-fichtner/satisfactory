// The northern nuclear works, on platforms over the lake north of the first (specs/nuclear-works.mjs): four more Nuclear
// Power Plants, 10,000 MW, back to back with the first four, and a fuel chain of their own. Eleven pumps in the lake feed one
// pipe along the plants' north side, which gives the chain its water too. Each plant has a pier for its boxes, and the
// water between the piers is left open for pumps. Everything here is radioactive.
import { cells } from "../kit.mjs";
import { fuelChain } from "./nuclear-works.mjs";

const P = 101;
const LAKE = 98;
const Y = 918;
export const PLANTS = [400, 440, 480, 520].map((x, i) => ({ id: `plant${i}`, x, y: Y }));
const chain = fuelChain({ id: "n", x: 452, y: 718 });
export const { rows: ROWS, sulfur: SULFUR_BOX } = chain;
export const ROD_BOXES = PLANTS.map(({ x, y }) => [x + 2, y - 30, P]);

const held = { flatZ: P, force: true };
const joint = (id, x, y, z) => ({ id, part: "junction", x, y, z, yaw: 0, force: true });
// Level with the plants' water ports, above everything that stands between.
const WATER = { y: 862, z: P + 5.75 };
// Along the pipe, west to east: the joints, and the pumps north and south of it by the joint and port they lead to. A
// pipe from a pump climbs 6 m, so it needs 12 m along the ground.
const JOINTS = [360, 372, 400, 420, 440, 460, 480, 500, 520, 540];
const NORTH_PUMPS = [[348, "w360.Connection0"], [372, "w360.Connection3"], [396, "w372.Connection3"], [420, "w400.Connection3"]];
const SOUTH_PUMPS = [[360, 880, "w360.Connection2"], [384, 880, "w372.Connection2"], [420, 880, "w420.Connection2"], [460, 880, "w460.Connection2"], [500, 880, "w500.Connection2"], [540, 880, "w540.Connection2"], [564, 880, "w540.Connection1"]];
const pumps = [...NORTH_PUMPS.map(([x, to]) => ({ id: `pumpN${x}`, x, y: 850, yaw: 180, to })), ...SOUTH_PUMPS.map(([x, y, to]) => ({ id: `pumpS${x}`, x, y, yaw: 0, to }))];
const pole = (id, x, y) => ({ id, part: "poleAt", x, y, z: P, force: true });

export default {
  name: "Northern nuclear works",
  P,
  pads: [
    { id: "plants", t: 4, P, cells: cells(384, 900, 20, 5), force: true },
    ...PLANTS.map(({ id, x }) => ({ id: `${id}Pier`, t: 4, P, cells: cells(x, 868, 1, 4), force: true })),
    ...chain.pads,
  ],
  pieces: [
    ...pumps.map(({ id, x, y, yaw }) => ({ id, part: "waterPump", x, y, z: LAKE, yaw, force: true })),
    ...JOINTS.map((x) => joint(`w${x}`, x, WATER.y, WATER.z)),
    joint("toAcid0", 443, 806, P + 1.75),
    joint("toAcid1", 443, 752, P + 1.75),
    ...chain.pieces,
    ...PLANTS.flatMap(({ id, x, y }, i) => [
      { id, part: "reactor", x, y, yaw: 180, ...held },
      { id: `rods${i}`, part: "box", x: x + 2, y: y - 30, yaw: 0, ...held },
      { id: `waste${i}`, part: "box", x: x - 2, y: y - 44, yaw: 180, ...held },
    ]),
    pole("poleA", 420.3, 899.7),
    pole("poleB", 500.3, 899.7),
    pole("pierA", 403.3, 866.3),
    pole("pierA2", 396.7, 866.3),
    pole("pierB", 443.3, 866.3),
    pole("pierC", 516.7, 866.3),
    pole("pierD", 523.3, 866.3),
    pole("chainPole", 455.3, 855.3),
  ],
  belts: [
    ...PLANTS.flatMap(({ id }, i) => [
      { id: `rodIn${i}`, from: `rods${i}.Output1`, to: `${id}.Input0` },
      { id: `wasteOut${i}`, from: `${id}.Output0`, to: `waste${i}.Input0` },
    ]),
    ...chain.belts,
  ],
  pipes: [
    ...pumps.map(({ id, to }) => ({ id: `${id}_out`, from: `${id}.FGPipeConnectionFactory`, to, mode: "curve" })),
    ...JOINTS.slice(1).map((x, i) => ({ id: `w${x}_in`, from: `w${JOINTS[i]}.Connection1`, to: `w${x}.Connection0`, query: "Pipeline Mk.2" })),
    ...PLANTS.map(({ id, x }) => ({ id: `${id}_water`, from: `w${x}.Connection2`, to: `${id}.FGPipeConnectionFactory`, query: "Pipeline Mk.2" })),
    { id: "acid0", from: "w440.Connection3", to: "toAcid0.Connection2", mode: "curve" },
    { id: "acid1", from: "toAcid0.Connection3", to: "toAcid1.Connection2" },
    { id: "acid2", from: "toAcid1.Connection3", to: "nacidWater.Connection0", mode: "curve" },
    ...chain.pipes,
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the pole by the uranium mine's shaft (specs/nuclear-works.mjs).
    { id: "feed", a: { x: 396, y: 925, z: 100 }, b: "poleA" },
    { id: "wr0", a: "poleA", b: "plant0" },
    { id: "wr1", a: "poleA", b: "plant1" },
    { id: "east", a: "poleA", b: "poleB" },
    { id: "wr2", a: "poleB", b: "plant2" },
    { id: "wr3", a: "poleB", b: "plant3" },
    { id: "toPierC", a: "poleB", b: "pierC" },
    { id: "wpS500", a: "pierC", b: "pumpS500" },
    { id: "toChain", a: "pierC", b: "chainPole" },
    { id: "toPierD", a: "pierC", b: "pierD" },
    { id: "wpS540", a: "pierD", b: "pumpS540" },
    { id: "wpS564", a: "pierD", b: "pumpS564" },
    { id: "chainIn", a: "chainPole", b: "nrod_pole" },
    { id: "toPierB", a: "chainPole", b: "pierB" },
    { id: "wpS420", a: "pierB", b: "pumpS420" },
    { id: "wpS460", a: "pierB", b: "pumpS460" },
    { id: "wpN420", a: "pierB", b: "pumpN420" },
    { id: "toPierA", a: "chainPole", b: "pierA" },
    { id: "wpS384", a: "pierA", b: "pumpS384" },
    { id: "wpN396", a: "pierA", b: "pumpN396" },
    { id: "toPierA2", a: "pierA", b: "pierA2" },
    { id: "wpN372", a: "pierA2", b: "pumpN372" },
    { id: "wpN348", a: "pierA2", b: "pumpN348" },
    { id: "wpS360", a: "pierA2", b: "pumpS360" },
    ...chain.wires,
  ],
};
