// The upper powder works, three storeys over the meadow's powder works and two over the mesa's (specs/wire-works.mjs,
// specs/wire-mesa.mjs): on each, eight smelters and sixteen presses (kit.mjs, smeltery) give 40 Copper Powder a
// minute for the Nuclear Pasta, half into each box. The hauler (haul.mjs) brings the ore and takes the powder.
import { cells, smeltery } from "../kit.mjs";

const powder = { recipe: "Copper Powder", rate: 2.5 };
const FLOORS = [
  // Each is fed from the north row's first pole on the floor below.
  { id: "a", x0: 1538, oreY: -6, P: 169.5, below: 158.5 },
  { id: "b", x0: 1402, oreY: 4, P: 183, below: 172 },
  { id: "c", x0: 1538, oreY: -6, P: 187.5, below: 176.5 },
  { id: "d", x0: 1402, oreY: 4, P: 201, below: 190 },
  { id: "e", x0: 1538, oreY: -6, P: 205.5, below: 194.5 },
].map((f) => {
  const works = smeltery({ ...f, ore: 240, ingot: "Copper Ingot", south: powder, north: powder });
  const ore = { id: `${f.id}in`, part: "box", x: f.x0 - 14, y: f.oreY, yaw: -90, flatZ: f.P, force: true };
  const boxes = works.pieces.filter((p) => p.part === "box").map(({ x, y }) => [x, y, f.P]);
  return { ...f, works, ore, boxes };
});

export const ORE_BOXES = FLOORS.map(({ ore, P }) => [ore.x, ore.y, P]);
export const POWDER_MADE = FLOORS.flatMap(({ boxes }) => boxes);

export default {
  name: "Upper powder works",
  P: FLOORS[0].P,
  pads: FLOORS.map(({ id, x0, oreY, P }) => ({ id: `${id}Floor`, t: 4, P, cells: cells(x0 - 22, oreY - 30, 13, 9), force: true })),
  pieces: FLOORS.flatMap(({ P, ore, works }) => [ore, ...works.pieces].map((p) => ({ ...p, P }))),
  belts: FLOORS.flatMap(({ id, works }) => [{ id: `${id}oreIn`, from: `${id}in.Output1`, to: `${id}ore0.Input1`, query: "Conveyor Belt Mk.3" }, ...works.belts]),
  wires: FLOORS.flatMap(({ id, x0, oreY, below, works }) => [{ id: `${id}feed`, a: { x: x0 + 59, y: oreY - 7, z: below }, b: `${id}npb3` }, ...works.wires]),
};
