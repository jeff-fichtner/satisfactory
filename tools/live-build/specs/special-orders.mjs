// The special orders cells: nine box-fed assemblers on the meadow east of the rotor cell, for parts
// wanted in a known amount. `call set_recipe` changes an order and hands what the assembler still
// holds to the player; the boxes are emptied and filled by hand.
// Same shape as a frame works cell: the second input's box stands further back, its belt passing
// beside the first box.
import { cells } from "../kit.mjs";

const P = -37;
const Y = 2480;
const ORDERS = [
  { id: "o1", x: -584, recipe: "Encased Industrial Beam" },
  { id: "o2", x: -572, recipe: "Encased Industrial Beam" },
  { id: "o3", x: -560, recipe: "Rotor", alternate: "Steel Rotor" },
  { id: "o4", x: -548, recipe: "Modular Frame", alternate: "Steeled Frame" },
  { id: "o5", x: -536, recipe: "Stator" },
  { id: "o6", x: -524, recipe: "Stator" },
  { id: "o7", x: -512, recipe: "Stator" },
  { id: "o8", x: -500, recipe: "Motor" },
  { id: "o9", x: -488, recipe: "Encased Industrial Beam" },
];

const pieces = ORDERS.flatMap(({ id, x, recipe, alternate }) => [
  { id, part: "assembler", x, y: Y, yaw: 0, recipe, alternate },
  { id: `${id}_a`, part: "box", x: x + 2, y: Y - 16, yaw: 0 },
  { id: `${id}_b`, part: "box", x: x - 2, y: Y - 28, yaw: 0 },
  { id: `${id}_out`, part: "box", x, y: Y + 15, yaw: 0 },
]);
pieces.push(...[-578, -554, -530, -506].map((x, i) => ({ id: `pole${i || ""}`, part: "pole", x, y: Y })));

export default {
  name: "Special orders cells",
  P,
  pads: [{ id: "floor", t: 4, cells: cells(-588, 2448, 14, 8) }],
  pieces,
  belts: ORDERS.flatMap(({ id }) => [
    { id: `${id}_in0`, from: `${id}_a.Output1`, to: `${id}.Input0` },
    { id: `${id}_in1`, from: `${id}_b.Output1`, to: `${id}.Input1` },
    { id: `${id}_out`, from: `${id}.Output0`, to: `${id}_out.Input0` },
  ]),
  wires: [
    { id: "feed", a: { x: -610.5, y: 2463, z: -30.5 }, b: "pole" },
    { id: "w1", a: "pole", b: "o1" },
    { id: "w2", a: "pole", b: "o2" },
    { id: "p01", a: "pole", b: "pole1" },
    { id: "w3", a: "pole1", b: "o3" },
    { id: "w4", a: "pole1", b: "o4" },
    { id: "p12", a: "pole1", b: "pole2" },
    { id: "w5", a: "pole2", b: "o5" },
    { id: "w6", a: "pole2", b: "o6" },
    { id: "p23", a: "pole2", b: "pole3" },
    { id: "w7", a: "pole3", b: "o7" },
    { id: "w8", a: "pole3", b: "o8" },
    { id: "w9", a: "pole3", b: "o9" },
  ],
};
