// The plate press: the yard's spare Iron Ingots pressed into Iron Plate, on the meadow south of the
// rotor cell. Three constructors in a row make 60 plates a minute, fed from one box and
// gathered in another; haul.mjs empties the second. Three ingots make two plates here, where the
// steel works' cast line makes three plates from one, so the first box is filled by hand.
import { cells } from "../kit.mjs";

const P = -37;

/**
 * Three lines side by side from one box to another: each of `stages` ({ part, recipe }) is a row of
 * three machines 10 m south of the one before, each machine passing straight to the one below it.
 * The first box stands at (X, Y). `feed` is the pole that powers it, one line to each row's
 * pole; `out` is the last belt's type, for a recipe whose three machines make more than 60 a minute.
 */
export function press({ name, X, Y, stages, feed, out }) {
  const lanes = [["W", X - 8, "Output2", "Input2"], ["M", X, "Output1", "Input1"], ["E", X + 8, "Output3", "Input3"]];
  const outPort = (s) => (s.part === "smelter" ? "Output2" : "Output0");
  const rowY = (k) => Y + 18 + 10 * k;
  const last = stages.length - 1;
  const pieces = [
    { id: "stock", part: "box", x: X, y: Y, yaw: 0 },
    { id: "split", part: "splitter", x: X, y: Y + 8, yaw: 90 },
    { id: "join", part: "merger", x: X, y: rowY(last) + 10, yaw: 90 },
    { id: "made", part: "box", x: X, y: rowY(last) + 18, yaw: 0 },
  ];
  const belts = [
    { id: "in", from: "stock.Output1", to: "split.Input1" },
    { id: "out", from: "join.Output1", to: "made.Input0", query: out },
  ];
  const wires = [];
  stages.forEach((s, k) => {
    pieces.push({ id: `pole${k}`, part: "pole", x: X + 4.5, y: rowY(k) - 6 });
    wires.push({ id: `feed${k}`, a: feed, b: `pole${k}` });
    for (const [lane, x, fromSplit, toJoin] of lanes) {
      const id = `${lane}${k}`;
      pieces.push({ id, part: s.part, x, y: rowY(k), yaw: 0, recipe: s.recipe });
      belts.push({ id: `${id}_in`, from: k ? `${lane}${k - 1}.${outPort(stages[k - 1])}` : `split.${fromSplit}`, to: `${id}.Input0` });
      if (k === last) {
        belts.push({ id: `${id}_out`, from: `${id}.${outPort(s)}`, to: `join.${toJoin}` });
      }
      wires.push({ id: `w${id}`, a: `pole${k}`, b: id });
    }
  });
  const rows = Math.ceil((rowY(last) + 24 - (Y - 12)) / 8);
  return { name, P, pads: [{ id: "floor", t: 4, cells: cells(X - 8, Y - 8, 3, rows), force: true }], pieces, belts, wires };
}

export default press({
  name: "Plate press",
  X: -604,
  Y: 2536,
  stages: [{ part: "constructor", recipe: "Iron Plate" }],
  feed: { x: -611, y: 2490, z: -30 },
});
