// The phase 1 factory as built in fxmas (2026-12-13): 2 Smart Plating a minute from one impure
// iron node, on a hall at ledge level south of the space elevator's approach. Its Smart Plating
// output waits for a belt to the elevator's south input, hidden in the floor and the rock.
import { cells, shed } from "../kit.mjs";

const P = -25;
const power = shed("shed", { cell: [-408, 2408], P, front: "N", door: "W", doorEnd: "N" });
const eastCells = cells(-368, 2440, 4, 5).filter(([x, y]) => !["-368,2440", "-360,2440", "-352,2456", "-352,2464", "-344,2456", "-344,2464"].includes(`${x},${y}`));

export default {
  name: "Phase 1 factory",
  P,
  pads: [
    { id: "hall-west", t: 4, cells: cells(-408, 2416, 5, 8) },
    { id: "hall-east", t: 4, cells: eastCells },
  ],
  pieces: [
    { id: "miner", part: "miner", x: -350.41, y: 2458.05, yaw: 0, clock: 108.3333, shards: true },
    { id: "smelter", part: "smelter", x: -368, y: 2471, yaw: 90, recipe: "Iron Ingot", clock: 108.3333, shards: true },
    { id: "c_plate", part: "constructor", x: -385, y: 2463, yaw: 180, recipe: "Iron Plate", clock: 33.3333 },
    { id: "c_rod2", part: "constructor", x: -394, y: 2463, yaw: 180, recipe: "Iron Rod", clock: 66.6667 },
    { id: "c_rod1", part: "constructor", x: -404, y: 2463, yaw: 180, recipe: "Iron Rod", clock: 83.3333 },
    { id: "c_screw", part: "constructor", x: -404, y: 2453, yaw: 180, recipe: "Screws", clock: 125, shards: true },
    { id: "a_rotor", part: "assembler", x: -404, y: 2436, yaw: 180, recipe: "Rotor", clock: 50 },
    {
      id: "a_stitch",
      part: "assembler",
      x: -383,
      y: 2449.5,
      yaw: 180,
      alternate: "Stitched Iron Plate",
      clock: 35.5556,
    },
    { id: "a_sp", part: "assembler", x: -392, y: 2418, yaw: -90, recipe: "Smart Plating", clock: 100 },
    { id: "wirebox", part: "box", x: -370, y: 2463, yaw: 90 },
    { id: "m_ore", part: "merger", x: -350.4, y: 2471, yaw: 180 },
    { id: "split_a", part: "splitter", x: -385, y: 2471, yaw: 180 },
    { id: "split_b", part: "splitter", x: -394, y: 2471, yaw: 180 },
    { id: "split_c", part: "splitter", x: -404, y: 2471, yaw: 180 },
    ...power.pieces,
    { id: "H1", part: "pole", x: -410.5, y: 2419 },
    { id: "H2", part: "pole", x: -410.5, y: 2446.5 },
    { id: "H3", part: "pole", x: -410.5, y: 2474.5 },
    { id: "H4", part: "pole", x: -376, y: 2450 },
  ],
  belts: [
    { id: "ore_a", from: "miner.Output0", to: "m_ore.Input2" },
    { id: "ore_b", from: "m_ore.Output1", to: "smelter.Input0" },
    { id: "ingot", from: "smelter.Output2", to: "split_a.Input1" },
    { id: "a_plate", from: "split_a.Output2", to: "c_plate.Input0" },
    { id: "a_b", from: "split_a.Output1", to: "split_b.Input1" },
    { id: "b_rod2", from: "split_b.Output2", to: "c_rod2.Input0" },
    { id: "b_c", from: "split_b.Output1", to: "split_c.Input1" },
    { id: "c_rod1", from: "split_c.Output2", to: "c_rod1.Input0", mode: "curve" },
    { id: "rod1_screw", from: "c_rod1.Output0", to: "c_screw.Input0" },
    { id: "screw_rotor", from: "c_screw.Output0", to: "a_rotor.Input0", mode: "curve" },
    { id: "rod2_rotor", from: "c_rod2.Output0", to: "a_rotor.Input1", mode: "curve" },
    { id: "plate_stitch", from: "c_plate.Output0", to: "a_stitch.Input0" },
    { id: "wire_stitch", from: "wirebox.Output1", to: "a_stitch.Input1", mode: "curve" },
    { id: "rotor_sp", from: "a_rotor.Output0", to: "a_sp.Input0", mode: "curve" },
    { id: "stitch_sp", from: "a_stitch.Output0", to: "a_sp.Input1", via: [{ x: -396, y: 2424, z: -24 }] },
  ],
  wires: [
    { id: "network", a: { x: -373.9, y: 2336.3, z: -17.6 }, b: power.feed, ra: 2, rb: 0.6 },
    ...power.wires,
    { id: "out-H1", a: power.out, b: "H1", ra: 0.6 },
    { id: "H1-a_sp", a: "H1", b: "a_sp" },
    { id: "H1-a_rotor", a: "H1", b: "a_rotor" },
    { id: "H1-H2", a: "H1", b: "H2" },
    { id: "H2-c_screw", a: "H2", b: "c_screw" },
    { id: "H2-c_rod1", a: "H2", b: "c_rod1" },
    { id: "H2-H3", a: "H2", b: "H3" },
    { id: "H3-c_rod2", a: "H3", b: "c_rod2" },
    { id: "H3-c_plate", a: "H3", b: "c_plate" },
    { id: "H3-H4", a: "H3", b: "H4" },
    { id: "H4-a_stitch", a: "H4", b: "a_stitch" },
    { id: "H4-smelter", a: "H4", b: "smelter" },
    { id: "H4-miner", a: "H4", b: "miner", rb: 3 },
  ],
};
