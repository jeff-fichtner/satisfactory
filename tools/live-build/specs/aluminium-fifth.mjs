// The fifth aluminium works, south of the fourth on the same platform: another line from bauxite to 180 Aluminum Ingot
// a minute (kit.mjs, aluminiumLine), on two pumps of its own in the lake. Their pipe runs round the fourth works' west side.
// The bauxite comes from the plateau and the eastern mines.
import { cells, aluminiumLine } from "../kit.mjs";

const P = 101;
const X0 = 440;
const Y = 1204;
const held = { z: 98, yaw: 180, force: true };
const line = aluminiumLine({ x0: X0, y: Y, P, pumps: [{ x: 372, y: 1095, ...held, to: "shore.Connection0" }, { x: 456, y: 1095, ...held, to: "lake.Connection1" }] });
// The pumps stand far from the works, on a pole of their own.
const PUMP_WIRES = ["pumps", "wp0", "wp1"];
const WEST = 422;
const joint = (id, y, x = WEST) => ({ id, part: "junction", x, y, z: P + 1.8, yaw: 0, force: true });

export const ROWS = [line.row];
export const { boxes: BOXES } = line;

export default {
  name: "Fifth aluminium works",
  P,
  pads: [
    { id: "refineries", t: 4, P, cells: cells(434, 1176, 6, 8), force: true },
    { id: "foundries", t: 4, P, cells: cells(482, 1176, 5, 7), force: true },
  ],
  pieces: [joint("shore", 1106, 397), joint("lake", 1106), joint("west0", 1145), joint("west1", 1185), joint("bend", Y + 20), { id: "poleLake", part: "poleAt", x: 414, y: 1112, z: P, force: true }, ...line.pieces.filter(({ id }) => id !== "poleP")],
  belts: line.belts,
  pipes: [
    ...line.pipes,
    { id: "shoreOn", from: "shore.Connection1", to: "lake.Connection0", force: true },
    { id: "lakeSouth", from: "lake.Connection2", to: "west0.Connection3", force: true },
    { id: "westOn", from: "west0.Connection2", to: "west1.Connection3", force: true },
    { id: "westSouth", from: "west1.Connection2", to: "bend.Connection3", force: true },
    { id: "lakeIn", from: "bend.Connection2", to: "fresh.Connection0", mode: "curve", force: true },
  ],
  wires: [
    // From two poles of the fourth works (specs/aluminium-fourth.mjs): the one by its foundries and the one of its pumps.
    { id: "feed", a: { x: 516.3, y: 1140.3, z: 108 }, b: "ingot3_pole" },
    { id: "lakeFeed", a: { x: 432, y: 1170, z: 108 }, b: "poleLake" },
    { id: "wPump0", a: "poleLake", b: "p0" },
    { id: "wPump1", a: "poleLake", b: "p1" },
    ...line.wires.filter(({ id }) => !PUMP_WIRES.includes(id)),
  ],
};
