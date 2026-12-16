// The pasta works, on the sand north of the eastern quickwire works: six Particle Accelerators. The
// two western ones make Diamonds, one from Coal alone, 30 a minute, and one from Coal and Limestone, 20 a minute, which
// takes 12 Coal for each where the other takes 20; the other four, north and east of them, make Nuclear Pasta from
// Copper Powder and Pressure Conversion Cubes, out of the two boxes on the west side. An assembler east of
// them makes the cubes. The hauler (haul.mjs) fills every box.
import { cells, boxFedRow } from "../kit.mjs";

const P = 98;
const Y = 1085;
const CLOUDY = { id: "diamonds2", x: 1062, y: Y, recipe: "Diamonds", alternate: "Cloudy Diamonds" };
const DIAMONDS = [{ id: "diamonds", x: 1104, y: Y, recipe: "Diamonds" }, CLOUDY];
const PASTA = [[1146, Y], [1146, Y - 65], [1146, Y - 130], [1104, Y - 65]].map(([x, y], i) => ({ id: `pasta${i + 2}`, x, y, recipe: "Nuclear Pasta" }));
const MAKERS = [...DIAMONDS, ...PASTA];
const held = { flatZ: P, force: true };
const CUBES_AT = { part: "assembler", x0: 1186, row: 1092, P };
const cubeRow = boxFedRow([{ id: "cube1", recipe: "Pressure Conversion Cube", most: 50, parts: [["Fused Modular Frame", 2, 6], ["Radio Control Unit", 4, 12]] }], CUBES_AT);
export const ROWS = [[cubeRow, CUBES_AT]];
const box = (id, x, y) => ({ id, part: "box", x, y, yaw: 0, ...held });
const point = ({ x, y }) => [x, y, P];

const powder = PASTA.map(({ id, x, y }) => box(`${id}_powder`, x + 16, y - 20));
const coal = DIAMONDS.map(({ id, x }) => box(`${id}_coal`, x + 16, Y - 20));
const limestone = box("diamonds2_limestone", CLOUDY.x + 12, Y - 31);
const cubes = PASTA.map(({ id, x, y }) => box(`${id}_cubes`, x + 12, y - 31));
const out = MAKERS.map(({ id, x, y }) => box(`${id}_out`, x + 14, y + 19));
const stores = [box("powder", 1086, Y - 30), box("cubes", 1092, Y - 30)];

export const [POWDER_STORE, CUBE_STORE] = stores.map(point);
export const POWDER_BOXES = powder.map(point);
export const CUBE_BOXES = cubes.map(point);
export const LIMESTONE_BOX = point(limestone);
export const COAL_BOXES = coal.map(point);
export const DIAMOND_BOXES = out.slice(0, DIAMONDS.length).map(point);
export const PASTA_MACHINES = PASTA.map(point);
export const PASTA_BOXES = out.slice(DIAMONDS.length).map(point);

export default {
  name: "Pasta works",
  P,
  pads: [{ id: "floor", t: 4, P, cells: cells(1054, Y - 32, 20, 8), force: true }, { id: "north", t: 4, P, cells: cells(1130, Y - 97, 6, 8), force: true }, { id: "north2", t: 4, P, cells: cells(1130, Y - 161, 6, 8), force: true }, { id: "northwest", t: 4, P, cells: cells(1082, Y - 97, 6, 8), force: true }],
  pieces: [
    ...MAKERS.map(({ id, x, y, recipe, alternate }) => ({ id, part: "accelerator", x, y, yaw: 0, recipe, alternate, ...held })),
    ...coal,
    limestone,
    ...powder,
    ...cubes,
    ...out,
    ...stores,
    ...cubeRow.pieces,
    ...MAKERS.map(({ id, x, y }) => ({ id: `${id}_pole`, part: "pole", x: x + 6.3, y: y + 18.3 })),
  ],
  belts: [
    ...DIAMONDS.map(({ id }) => ({ id: `${id}_coalIn`, from: `${id}_coal.Output1`, to: `${id}.Input0`, query: "Conveyor Belt Mk.5" })),
    { id: "diamonds2_limestoneIn", from: "diamonds2_limestone.Output1", to: "diamonds2.Input1", query: "Conveyor Belt Mk.4" },
    ...PASTA.flatMap(({ id }) => [
      { id: `${id}_powderIn`, from: `${id}_powder.Output1`, to: `${id}.Input0`, query: "Conveyor Belt Mk.3" },
      { id: `${id}_cubesIn`, from: `${id}_cubes.Output1`, to: `${id}.Input1` },
    ]),
    ...cubeRow.belts,
    ...MAKERS.map(({ id }) => ({ id: `${id}_put`, from: `${id}.Output0`, to: `${id}_out.Input0` })),
  ],
  wires: [
    // From the eastern quickwire works' north row (specs/quickwire-east.mjs), whose last pole has a line free.
    { id: "feed", a: { x: 1171, y: 1183, z: 111 }, b: "pasta2_pole" },
    { id: "west", a: "pasta2_pole", b: "diamonds_pole" },
    { id: "west2", a: "diamonds_pole", b: "diamonds2_pole" },
    { id: "north", a: "diamonds_pole", b: "pasta3_pole" },
    { id: "north2", a: "pasta3_pole", b: "pasta4_pole" },
    { id: "northwest", a: "pasta3_pole", b: "pasta5_pole" },
    { id: "toCubes", a: "pasta2_pole", b: "cube1_pole" },
    ...cubeRow.wires,
    ...MAKERS.map(({ id }) => ({ id: `w_${id}`, a: `${id}_pole`, b: id })),
  ],
};
