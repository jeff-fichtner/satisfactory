// The fourth aluminium works, on a platform at the south end of the lake: another line from bauxite to 180 Aluminum
// Ingot a minute (kit.mjs, aluminiumLine), on two pumps of its own north of it. The bauxite comes from the eastern mines.
import { cells, aluminiumLine } from "../kit.mjs";

const P = 101;
const X0 = 440;
const Y = 1140;
const held = { z: 98, yaw: 180, force: true };
const line = aluminiumLine({ x0: X0, y: Y, P, pumps: [{ x: 400, y: 1080, ...held, to: "lake.Connection0" }, { x: 428, y: 1080, ...held, to: "lake.Connection3" }] });
const joint = (id, x, y) => ({ id, part: "junction", x, y, z: P + 1.8, yaw: 0, force: true });

export const ROWS = [line.row];
export const { boxes: BOXES } = line;

export default {
  name: "Fourth aluminium works",
  P,
  pads: [
    { id: "refineries", t: 4, P, cells: cells(434, 1112, 6, 8), force: true },
    { id: "foundries", t: 4, P, cells: cells(482, 1112, 5, 7), force: true },
  ],
  pieces: [joint("lake", 428, 1112), joint("bend", 428, 1160), ...line.pieces],
  belts: line.belts,
  pipes: [
    ...line.pipes,
    { id: "lakeSouth", from: "lake.Connection2", to: "bend.Connection3", force: true },
    { id: "lakeIn", from: "bend.Connection2", to: "fresh.Connection0", mode: "curve", force: true },
  ],
  wires: [
    // From the third works' pole by the lake (specs/aluminium-third.mjs).
    { id: "feed", a: { x: 600, y: 1140, z: 106 }, b: "ingot3_pole" },
    ...line.wires,
  ],
};
