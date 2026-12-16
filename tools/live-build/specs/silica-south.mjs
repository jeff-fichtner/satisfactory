// The southern silica works, east of the southern screw works: three storeys of six makers, 675 Silica a minute from 405
// Raw Quartz, for the aluminium works' foundries. The hauler (haul.mjs) reads what each one needs from here.
import { cells, boxFedRow } from "../kit.mjs";
import { SILICA } from "./silica-works.mjs";

// A pole is aimed from above, so each storey is built with nothing yet over it.
const FLOORS = [121, 135, 153];
const PER_STOREY = 6;
const STOREYS = FLOORS.map((z, n) => {
  const place = { part: "constructor", x0: 790, row: 874, P: z };
  const first = 4 + n * PER_STOREY;
  return { place, first, row: boxFedRow(Array.from({ length: PER_STOREY }, (_, i) => ({ id: `silica${first + i}`, ...SILICA })), place) };
});

export const ROWS = STOREYS.map(({ row, place }) => [row, place]);

export default {
  name: "Southern silica works",
  P: FLOORS[0],
  pads: STOREYS.map(({ place }, n) => ({ id: n ? `floor${n + 1}` : "floor", t: n ? 2 : 4, P: place.P, cells: cells(786, 854, 8, 6), force: true })),
  pieces: STOREYS.flatMap(({ row }) => row.pieces),
  belts: STOREYS.flatMap(({ row }) => row.belts),
  wires: [
    // From the batteries' eastern pole (specs/power-storage.mjs).
    { id: "feed", a: { x: 792, y: 796, z: 136 }, b: "silica4_pole" },
    ...STOREYS.slice(1).map(({ first }) => ({ id: `up${first}`, a: `silica${first - PER_STOREY}_pole`, b: `silica${first}_pole` })),
    ...STOREYS.flatMap(({ row }) => row.wires),
  ],
};
