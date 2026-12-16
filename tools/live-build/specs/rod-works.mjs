// The rod works, on the low flat north of the pipe works: eight smelters make 240 Iron Ingot a minute
// from a pure node, and from them come 240 Iron Rod, half into each box. Three rows of box-fed makers north of them turn rods into 720 Screws a minute. The hauler
// (haul.mjs) reads what each one needs from here.
import { cells, smeltery, boxFedRow } from "../kit.mjs";

const P = 97;
const ORE_Y = -862;
const X0 = 694;
const NODE = { x: 680.8, y: -810, z: 99.4 };
const MK3 = "Conveyor Belt Mk.3";
const works = smeltery({ x0: X0, oreY: ORE_Y, P, ore: 240, ingot: "Iron Ingot", south: { recipe: "Iron Rod", rate: 15 }, north: { recipe: "Iron Rod", rate: 15 } });

export const ROD_BOXES = ["boxS", "boxN"].map((id) => works.pieces.find((p) => p.id === id)).map(({ x, y }) => [x, y, P]);

export const ROWS = [[4, ORE_Y - 52], [10, ORE_Y - 90], [16, ORE_Y - 128]].map(([first, row]) => {
  const place = { part: "constructor", x0: X0, row, P };
  return [boxFedRow([0, 1, 2, 3, 4, 5].map((i) => ({ id: `screws${first + i}`, recipe: "Screws", most: 600, parts: [["Iron Rod", 20, 60]] })), place), place];
});
const screws = (key) => ROWS.flatMap(([row]) => row[key]);

export default {
  name: "Rod works",
  P,
  pads: [
    { id: "floor", t: 4, P, cells: [...cells(X0 - 6, ORE_Y - 28, 10, 8), [X0 - 14, ORE_Y - 28], [X0 - 22, ORE_Y - 28]], force: true },
    { id: "screws", t: 4, P, cells: cells(X0 - 6, ORE_Y - 148, 8, 15), force: true },
  ],
  pieces: [
    { id: "miner", part: "miner2", ...NODE, yaw: 180, force: true },
    { id: "v1", part: "pole", x: 691, y: -813, z: 99.3, force: true },
    { id: "v2", part: "pole", x: 747.4, y: -969 },
    ...works.pieces,
    ...screws("pieces"),
  ],
  belts: [
    { id: "oreIn", from: "miner.Output0", to: "ore0.Input1", query: MK3, mode: "curve", force: true },
    ...works.belts,
    ...screws("belts"),
  ],
  wires: [
    // From the pipe works' pole beside its first steel splitter (specs/pipe-works.mjs).
    { id: "feed", a: { x: 688, y: -757.8, z: 113 }, b: "v1" },
    { id: "wMiner", a: "v1", b: "miner" },
    { id: "v1s", a: "v1", b: "spa0" },
    { id: "toScrews", a: "npb3", b: "screws8_pole" },
    ...works.wires,
    { id: "screwRows", a: "screws4_pole", b: "screws10_pole" },
    // The third row's power, from the steel mill's pole sp4 (specs/steel-mill.mjs).
    { id: "feed2", a: { x: 775.7, y: -884.4, z: 104 }, b: "v2" },
    { id: "thirdRow", a: "v2", b: "screws20_pole" },
    ...screws("wires"),
  ],
};
