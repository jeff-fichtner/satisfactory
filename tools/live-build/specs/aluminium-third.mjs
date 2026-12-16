// The third aluminium works, on the meadow south of the lake: another line from bauxite to 180 Aluminum Ingot a
// minute (kit.mjs, aluminiumLine). One pump of its own joins the southern works' two (specs/aluminium-south.mjs),
// which together give the 360 water a minute both lines take. The bauxite comes from the plateau.
import { cells, aluminiumLine } from "../kit.mjs";

const P = 100;
const X0 = 600;
const Y = 1228;
const line = aluminiumLine({ x0: X0, y: Y, P, pumps: [{ x: 546, y: 1064, z: 98, yaw: 90, to: "lakeWest.Connection0" }] });
// The only pump stands across the bay, on a pole of its own.
const PUMP_WIRES = ["pumps", "wp0", "wp1"];
// The free port of the southern works' joint by its pumps.
const LAKE = { x: 588, y: 1091, z: 102.8 };
const joint = (id, x, y, z) => ({ id, part: "junction", x, y, z, yaw: 0, force: true });

export const ROWS = [line.row];
export const { boxes: BOXES } = line;

export default {
  name: "Third aluminium works",
  P,
  pads: [
    { id: "refineries", t: 4, P, cells: cells(594, 1200, 6, 8), force: true },
    { id: "foundries", t: 4, P, cells: cells(642, 1200, 5, 7), force: true },
  ],
  pieces: [
    joint("lakeWest", 572, 1104, 102.8),
    joint("bay", 590, 1150, 102.8),
    joint("meadow", 586, 1200, 102.8),
    joint("corner", 586, 1230, 102.8),
    { id: "mid", part: "poleAt", x: 690, y: 1135, z: 98 },
    { id: "poleLake", part: "poleAt", x: 600, y: 1140, z: 99 },
    ...line.pieces.filter(({ id }) => id !== "poleP"),
  ],
  belts: line.belts,
  pipes: [
    ...line.pipes,
    { id: "lakeEast", from: LAKE, to: "lakeWest.Connection1", mode: "curve" },
    { id: "toBay", from: "lakeWest.Connection2", to: "bay.Connection3", mode: "curve" },
    { id: "toMeadow", from: "bay.Connection2", to: "meadow.Connection3", mode: "curve" },
    { id: "toCorner", from: "meadow.Connection2", to: "corner.Connection3", mode: "curve" },
    { id: "toFresh", from: "corner.Connection2", to: "fresh.Connection0", mode: "curve" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the southern works' pole on the shore.
    { id: "feed", a: { x: 700, y: 1040, z: 112 }, b: "mid" },
    { id: "toFoundries", a: "mid", b: "ingot3_pole" },
    { id: "toLake", a: "poleA", b: "poleLake" },
    { id: "wPump", a: "poleLake", b: "p0" },
    ...line.wires.filter(({ id }) => !PUMP_WIRES.includes(id)),
  ],
};
