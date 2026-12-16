// Keeps the box-fed machines stocked: each round, every box below its low mark is topped up to
// its fill mark from the first source that holds the item. A route's `machine` is one whose
// own stock counts as the box's; one with `keep` takes only what a source holds beyond that;
// one with `until` rests while its machine's product fills the box named there. Runs until stopped; usage in
// RUNBOOK.md, "Commands". Prints a line only when something is short or a call fails, so its
// output can be watched for trouble; `--verbose` prints every move, and `--skip="Modular Frame"`
// leaves an item's routes out while it is wanted elsewhere.
import { pathToFileURL } from "node:url";
import { call, sleep } from "./live.mjs";
import { carry } from "./act.mjs";
import { rowNeeds, rowStores } from "./kit.mjs";
import { ROW as HALL, PLACE as HALL_AT } from "./specs/parts-hall.mjs";
import { ROW as ELECTRONICS, PLACE as ELECTRONICS_AT } from "./specs/electronics.mjs";
import { ROW as PARTS_ROW, PLACE as PARTS_ROW_AT } from "./specs/parts-row.mjs";
import { ROW as FRAME_ROW, PLACE as FRAME_ROW_AT } from "./specs/frame-row.mjs";
import { ROW as FRAME_NORTH, PLACE as FRAME_NORTH_AT } from "./specs/frame-north.mjs";
import { ROW as PLATING_ROW, PLACE as PLATING_ROW_AT } from "./specs/plating-row.mjs";
import { ROW as PLATE_ROW, PLACE as PLATE_ROW_AT } from "./specs/plate-row.mjs";
import { ROW as SCREWS_ROW, PLACE as SCREWS_AT } from "./specs/screw-row.mjs";
import { WIRE_BOXES as WIRE_NORTH, ORE_BOX as WIRE_NORTH_ORE } from "./specs/wire-north.mjs";
import { ORE_LEFT as ORE_MESA, POWDER_MADE as POWDER_MESA } from "./specs/wire-mesa.mjs";
import { ORE_LEFT as ORE_MEADOW, POWDER_MADE as POWDER_MEADOW } from "./specs/wire-works.mjs";
import { ORE_BOXES as POWDER_ORE, POWDER_MADE as POWDER_UPPER } from "./specs/powder-upper.mjs";
import { ROWS as ROD_SCREWS, ROD_BOXES } from "./specs/rod-works.mjs";
import { ROW as BEAM_ROW, PLACE as BEAM_ROW_AT, BEAM_BOX, COAL_BOX } from "./specs/beam-works.mjs";
import { SILICA_BOX, BOXES as CONCRETE_EAST } from "./specs/concrete-east.mjs";
import { PURE_BOX, NORMAL_BOX } from "./specs/coal-outpost.mjs";
import { COAL_BOX as PIPE_WORKS_COAL, PIPE_BOX } from "./specs/pipe-works.mjs";
import { COAL_BOXES as WEST_COAL } from "./specs/coal-west.mjs";
import { COAL_BOXES as MILL_COAL, BEAM_BOX as MILL_BEAMS, PIPE_BOX as MILL_PIPES } from "./specs/steel-mill.mjs";
import { ROWS as ENGINES, PLACES as ENGINES_AT } from "./specs/engine-hall.mjs";
import { ROWS as CONTROL_ROWS } from "./specs/control-works.mjs";
import { ROWS as HEAVY_WEST_ROWS } from "./specs/heavy-west.mjs";
import { ROW as HEAVY_ROW, PLACE as HEAVY_ROW_AT } from "./specs/heavy-works.mjs";
import { ROWS as ALUMINIUM_ROWS, BOXES as ALUMINIUM } from "./specs/aluminium-works.mjs";
import { ROWS as SHORE_ROWS } from "./specs/aluminium-shore.mjs";
import { BAUXITE_BOXES as EASTERN_BAUXITE } from "./specs/bauxite-east.mjs";
import { ROWS as SOUTH_ALUMINIUM_ROWS, BOXES as SOUTH_ALUMINIUM } from "./specs/aluminium-south.mjs";
import { ROWS as THIRD_ALUMINIUM_ROWS, BOXES as THIRD_ALUMINIUM } from "./specs/aluminium-third.mjs";
import { ROWS as FOURTH_ALUMINIUM_ROWS, BOXES as FOURTH_ALUMINIUM } from "./specs/aluminium-fourth.mjs";
import { ROWS as FIFTH_ALUMINIUM_ROWS, BOXES as FIFTH_ALUMINIUM } from "./specs/aluminium-fifth.mjs";
import { COAL_BOXES as PLATEAU_COAL } from "./specs/coal-plateau.mjs";
import { BAUXITE_BOXES as PLATEAU_BAUXITE } from "./specs/bauxite-plateau.mjs";
import { BAUXITE_BOX } from "./specs/bauxite-outpost.mjs";
import { QUICKWIRE_BOX } from "./specs/caterium-outpost.mjs";
import { QUARTZ_BOXES } from "./specs/quartz-east.mjs";
import { PIPE_BOX as BASIN_PIPES } from "./specs/east-frames.mjs";
import { CATERIUM_BOXES } from "./specs/caterium-east.mjs";
import { ORE_BOXES as CATERIUM_FAR } from "./specs/caterium-far.mjs";
import { ORE_BOX as CATERIUM_IN, QUICKWIRE_BOXES } from "./specs/quickwire-works.mjs";
import { ORE_BOX as CATERIUM_IN_EAST, QUICKWIRE_BOXES as QUICKWIRE_EAST, MINED as CATERIUM_SOUTH } from "./specs/quickwire-east.mjs";
import { ORE_BOX as CATERIUM_IN_NORTH, QUICKWIRE_BOXES as QUICKWIRE_NORTH } from "./specs/quickwire-north.mjs";
import { ORE_BOX as CATERIUM_IN_UPPER, QUICKWIRE_BOXES as QUICKWIRE_UPPER } from "./specs/quickwire-upper.mjs";
import { ROW as LOGIC_ROW, PLACE as LOGIC_ROW_AT } from "./specs/logic-works.mjs";
import { ROWS as SYSTEMS_ROWS } from "./specs/systems-works.mjs";
import { ROWS as UNIT_ROWS } from "./specs/unit-works.mjs";
import { ROWS as SOUTH_UNIT_ROWS } from "./specs/unit-works-south.mjs";
import { ROWS as BOARD_ROWS } from "./specs/board-works.mjs";
import { ROWS as CONNECTOR_ROWS } from "./specs/connector-works.mjs";
import { ROWS as SCREW_SOUTH_ROWS } from "./specs/screw-south.mjs";
import { ROWS as SILICA_SOUTH_ROWS } from "./specs/silica-south.mjs";
import { ROWS as CONCRETE_HOLLOW_ROWS, MINED as LIMESTONE_MINED } from "./specs/concrete-hollow.mjs";
import { ROWS as SAM_ROWS, MINED as SAM_MINED } from "./specs/sam-works.mjs";
import { ROWS as COPPER_INGOT_ROWS, MINED as COPPER_IMPURE } from "./specs/copper-ingots.mjs";
import { ROWS as BOARD_NORTH_ROWS } from "./specs/board-north.mjs";
import { ROWS as COMPUTER_ROWS } from "./specs/computer-works.mjs";
import { MINED as COPPER_MINED, ORE_BOX as SHEET_ORE, SHEET_BOXES } from "./specs/sheet-works-east.mjs";
import { MINED as FAR_COPPER } from "./specs/copper-far.mjs";
import { MINED as SOUTH_COPPER, ORE_BOX as SHEET_SOUTH_ORE, SHEET_BOXES as SOUTH_SHEETS } from "./specs/sheet-works-south.mjs";
import { PLASTIC_BOX, RUBBER_BOX } from "./specs/west-oil.mjs";
import { PLASTIC_BOXES as CANYON_PLASTIC } from "./specs/oil-canyon.mjs";
import { ROWS as NITROGEN_ROWS } from "./specs/nitrogen-works.mjs";
import { ROWS as SUMMIT_ROWS, SUPERCOMPUTER_BOX } from "./specs/summit-works.mjs";
import { ROWS as NUCLEAR_ROWS, PLANTS, ROD_BOXES as FUEL_ROD_BOXES, SULFUR_BOXES, URANIUM_BOX } from "./specs/nuclear-works.mjs";
import { ROWS as NUCLEAR_NORTH_ROWS, PLANTS as NORTH_PLANTS, ROD_BOXES as NORTH_ROD_BOXES, SULFUR_BOX as NORTH_SULFUR_BOX } from "./specs/nuclear-north.mjs";
import { CABLE_ROW, ROCKET_ROW, TURBO_BOX } from "./specs/rocket-works.mjs";
import { COAL_BOXES as DIAMOND_COAL, CUBE_BOXES, CUBE_STORE, DIAMOND_BOXES, LIMESTONE_BOX, PASTA_BOXES, PASTA_MACHINES, POWDER_BOXES, POWDER_STORE, ROWS as CUBE_ROWS } from "./specs/pasta-works.mjs";
import { ROWS as MATTER_ROWS } from "./specs/matter-works.mjs";
import { SULFUR_MINED } from "./specs/sulfur-summit.mjs";
import { ROWS as QUANTUM_ROWS } from "./specs/quantum-works.mjs";
import { ROW as SILICA_ROW, PLACE as SILICA_ROW_AT } from "./specs/silica-works.mjs";
import { ROW as FRAMEWORK_ROW, PLACE as FRAMEWORK_ROW_AT } from "./specs/framework-row.mjs";
import { ROWS as DRIVE_ROWS } from "./specs/drive-works.mjs";
import { ROWS as NORTH_ROWS } from "./specs/north-works.mjs";

/** The box-fed rows and where they stand, in the order they are served: the elevator's own parts before what goes into them. */
const ROWS = [
  ...NUCLEAR_ROWS,
  ...NUCLEAR_NORTH_ROWS,
  // Ahead of the Adaptive Control Unit makers, which draw on the same parts: the rockets and all that goes into them, and
  // the Radio Control Units.
  // Diamonds go to the Time Crystals before the Dark Matter Crystals.
  ...MATTER_ROWS,
  ...QUANTUM_ROWS,
  ...CUBE_ROWS,
  ROCKET_ROW,
  ...DRIVE_ROWS,
  ...NITROGEN_ROWS,
  ...SYSTEMS_ROWS,
  ...CONNECTOR_ROWS,
  ...SUMMIT_ROWS,
  [LOGIC_ROW, LOGIC_ROW_AT],
  ...COMPUTER_ROWS,
  [FRAMEWORK_ROW, FRAMEWORK_ROW_AT],
  ...ENGINES.map((row, i) => [row, ENGINES_AT[i]]),
  ...CONTROL_ROWS,
  [HEAVY_ROW, HEAVY_ROW_AT],
  ...HEAVY_WEST_ROWS,
  [PLATING_ROW, PLATING_ROW_AT],
  ...NORTH_ROWS,
  ...UNIT_ROWS,
  ...SOUTH_UNIT_ROWS,
  ...BOARD_ROWS,
  ...BOARD_NORTH_ROWS,
  ...SCREW_SOUTH_ROWS,
  ...SILICA_SOUTH_ROWS,
  ...COPPER_INGOT_ROWS,
  ...SAM_ROWS,
  ...CONCRETE_HOLLOW_ROWS,
  CABLE_ROW,
  ...ALUMINIUM_ROWS,
  ...SOUTH_ALUMINIUM_ROWS,
  ...THIRD_ALUMINIUM_ROWS,
  ...FOURTH_ALUMINIUM_ROWS,
  ...FIFTH_ALUMINIUM_ROWS,
  ...SHORE_ROWS,
  [SILICA_ROW, SILICA_ROW_AT],
  [ELECTRONICS, ELECTRONICS_AT],
  [BEAM_ROW, BEAM_ROW_AT],
  [SCREWS_ROW, SCREWS_AT],
  ...ROD_SCREWS,
  [PARTS_ROW, PARTS_ROW_AT],
  [FRAME_ROW, FRAME_ROW_AT],
  [FRAME_NORTH, FRAME_NORTH_AT],
  [PLATE_ROW, PLATE_ROW_AT],
  [HALL, HALL_AT],
];

/** Every box a box-fed row fills with an item. */
const made = (item) => ROWS.flatMap(([row, place]) => rowStores(row, place, item));

const OIL_BOXES = { plastic: [...CANYON_PLASTIC, PLASTIC_BOX, [543, -52, 134], [543, 39, 134]], rubber: [RUBBER_BOX, PLASTIC_BOX, [543, 39, 134]] };

// The two works that press Copper Powder; their boxes hold Wire as well.
const PRESSED = [...POWDER_MESA, ...POWDER_MEADOW];

export const YARD = {
  plates: [ROD_BOXES[1], [1312, 146, 113], [1398, 187, 113], [-68, 2826, -10], [-604, 2572, -37], [-482, 2358, -37.5], [-516, 2354, -37.5]],
  ingots: [[-562, 2308, -37.5], [-527, 2408, -37.5]],
  wire: [...PRESSED, ...WIRE_NORTH, [-299.6, 2831.2, -24.5], [-943, 1591, -35.5], [-266, 2316, -12], [-370, 2463, -25]],
  rods: [...ROD_BOXES, [1398, 187, 113], [1312, 146, 113], [-516, 2354, -37.5], [-545, 2408, -37.5]],
  screws: [...made("Screws"), [-572, 2572, -37], [-525, 2356, -37.5], [-539, 2408, -37.5]],
  // The last one also feeds the east motor works by belt (specs/motor-works.mjs), so it is drawn on last.
  pipes: [PIPE_BOX, MILL_PIPES, BEAM_BOX, [-84.5, 2788, -10], [-57, 2866, -10], [-68, 2838, -10], [1242, -188, 96], BASIN_PIPES],
  sheets: [...SOUTH_SHEETS, ...SHEET_BOXES, [-299.6, 2831.2, -24.5], [-500, 2576, -37]],
  beams: [[1338, -188, 96], MILL_BEAMS, BEAM_BOX, [-68, 2838, -10], [-84.5, 2788, -10], [-436, 2956, -24], [-476, 2956, -24], [-68, 2849, -10]],
  frames: [...made("Modular Frame"), [-688, 2522, -37], [-548, 2495, -37]],
  stitched: [...made("Reinforced Iron Plate"), [-664, 2495, -37]],
  rotors: [...made("Rotor"), [-604, 2513, -37], [-628, 2495, -37], [-652, 2495, -37], [-560, 2495, -37]],
  stators: [...made("Stator"), [-512, 2495, -37], [-524, 2495, -37], [-536, 2495, -37]],
  concrete: [...made("Concrete"), ...CONCRETE_EAST, [654, 107, 140], [654, 61, 140], [-485, 2408, -37.5], [-457, 2411.5, -37.5]],
  cable: [[1240, -415, 83], [-266, 2300, -12], ...made("Cable")],
  silica: [...ALUMINIUM.silica, ...SOUTH_ALUMINIUM.silica, ...THIRD_ALUMINIUM.silica, ...FOURTH_ALUMINIUM.silica, ...FIFTH_ALUMINIUM.silica, ...made("Silica"), [393, 1226, 134], [393, 1192, 134], [-917, 645, 21.7]],
  rawQuartz: [...QUARTZ_BOXES, [402, 1209.4, 134.2]],
  quickwire: [...QUICKWIRE_BOXES, ...QUICKWIRE_EAST, ...QUICKWIRE_NORTH, ...QUICKWIRE_UPPER, QUICKWIRE_BOX, [-884.5, 2826, -45], [-884.5, 2826, -41]],
  motors: [...made("Motor"), [1325, -320.5, 83], [-500, 2495, -37], [-640, 2495, -37]],
  beamsInConcrete: [...made("Encased Industrial Beam"), [-488, 2495, -37], [-572, 2495, -37], [-584, 2495, -37]],
  plating: [...made("Smart Plating"), [-627, 2519, -37], [-677, 2519, -37]],
  plastic: [...OIL_BOXES.plastic, [-509, 2408, -37.5]],
  rubber: [...OIL_BOXES.rubber, [-509, 2408, -37.5]],
  boards: made("Circuit Board"),
  wiring: made("Automated Wiring"),
  computers: made("Computer"),
  heavyFrames: made("Heavy Modular Frame"),
  engines: made("Modular Engine"),
  controlUnits: made("Adaptive Control Unit"),
  oscillators: made("Crystal Oscillator"),
  connectors: made("High-Speed Connector"),
  limiters: made("AI Limiter"),
  radioUnits: made("Radio Control Unit"),
  supercomputers: [SUPERCOMPUTER_BOX, ...made("Supercomputer")],
  controlRods: made("Electromagnetic Control Rod"),
  heatSinks: made("Heat Sink"),
  coolers: made("Cooling System"),
  fusedFrames: made("Fused Modular Frame"),
  fieldGenerators: made("Magnetic Field Generator"),
  uranium: [URANIUM_BOX],
  uraniumCells: made("Encased Uranium Cell"),
  turbos: [TURBO_BOX, ...made("Turbo Motor")],
  rockets: made("Thermal Propulsion Rocket"),
  powder: [...PRESSED, ...POWDER_UPPER, POWDER_STORE],
  pasta: PASTA_BOXES,
  diamonds: DIAMOND_BOXES,
  ficsite: made("Ficsite Ingot"),
  trigons: made("Ficsite Trigon"),
  timeCrystals: made("Time Crystal"),
  darkCrystals: made("Dark Matter Crystal"),
  // Only what the SAM works makes: what the cave mine folds is Jeff's.
  reanimated: made("Reanimated SAM"),
  fluctuators: made("SAM Fluctuator"),
  superpositions: made("Superposition Oscillator"),
  cells: made("Singularity Cell"),
  drives: made("Ballistic Warp Drive"),
  processors: made("Neural-Quantum Processor"),
  directors: made("Assembly Director System"),
  sculptors: made("Biochemical Sculptor"),
  servers: made("AI Expansion Server"),
  scrap: [ALUMINIUM.scrap, SOUTH_ALUMINIUM.scrap, THIRD_ALUMINIUM.scrap, FOURTH_ALUMINIUM.scrap, FIFTH_ALUMINIUM.scrap],
  aluminium: made("Aluminum Ingot"),
  casing: made("Aluminum Casing"),
  alclad: made("Alclad Aluminum Sheet"),
  copper: made("Copper Ingot"),
  crystals: [...made("Quartz Crystal"), [-917, 645, 21.7]],
  copperOre: [COPPER_IMPURE, [-933.7, 1630.4, -35.5]],
  frameworks: [...made("Versatile Framework"), [1209, -349.5, 80], [-97, 2851, -10], [-474, 2927, -24], [-434, 2927, -24]],
};

/** Where the parts of the box-fed rows come from. */
export const PARTS = {
  "Copper Sheet": YARD.sheets,
  "Reinforced Iron Plate": YARD.stitched,
  "Steel Pipe": YARD.pipes,
  Wire: YARD.wire,
  "Iron Plate": YARD.plates,
  Rotor: YARD.rotors,
  Motor: YARD.motors,
  Rubber: YARD.rubber,
  "Smart Plating": YARD.plating,
  "Modular Frame": YARD.frames,
  "Encased Industrial Beam": YARD.beamsInConcrete,
  "Steel Beam": YARD.beams,
  Concrete: YARD.concrete,
  Screws: YARD.screws,
  "Circuit Board": YARD.boards,
  Cable: YARD.cable,
  Plastic: YARD.plastic,
  "Automated Wiring": YARD.wiring,
  "Heavy Modular Frame": YARD.heavyFrames,
  Computer: YARD.computers,
  Quickwire: YARD.quickwire,
  "Iron Rod": YARD.rods,
  Stator: YARD.stators,
  Silica: YARD.silica,
  "Raw Quartz": YARD.rawQuartz,
  "Aluminum Scrap": YARD.scrap,
  "Aluminum Ingot": YARD.aluminium,
  "Copper Ingot": YARD.copper,
  "Copper Ore": YARD.copperOre,
  SAM: SAM_MINED,
  "Reanimated SAM": YARD.reanimated,
  "Ficsite Ingot": YARD.ficsite,
  Diamonds: YARD.diamonds,
  "Dark Matter Crystal": YARD.darkCrystals,
  "Time Crystal": YARD.timeCrystals,
  "Superposition Oscillator": YARD.superpositions,
  "Assembly Director System": YARD.directors,
  "Magnetic Field Generator": YARD.fieldGenerators,
  "Neural-Quantum Processor": YARD.processors,
  "Nuclear Pasta": YARD.pasta,
  "Singularity Cell": YARD.cells,
  "Thermal Propulsion Rocket": YARD.rockets,
  "Ficsite Trigon": YARD.trigons,
  Limestone: [LIMESTONE_MINED],
  "Quartz Crystal": YARD.crystals,
  "Adaptive Control Unit": YARD.controlUnits,
  "Aluminum Casing": YARD.casing,
  "Crystal Oscillator": YARD.oscillators,
  "High-Speed Connector": YARD.connectors,
  "AI Limiter": YARD.limiters,
  Supercomputer: YARD.supercomputers,
  "Versatile Framework": YARD.frameworks,
  "Electromagnetic Control Rod": YARD.controlRods,
  Uranium: YARD.uranium,
  "Encased Uranium Cell": YARD.uraniumCells,
  "Modular Engine": YARD.engines,
  "Radio Control Unit": YARD.radioUnits,
  "Turbo Motor": YARD.turbos,
  "Cooling System": YARD.coolers,
  "Fused Modular Frame": YARD.fusedFrames,
  "Heat Sink": YARD.heatSinks,
  "Alclad Aluminum Sheet": YARD.alclad,
};

const to = (item, from, low, fill, ...boxes) => boxes.map((box) => ({ item, from, low, fill, box }));

export const ROUTES = [
  // The two concrete works, which take little Silica for what they give, before the machines that take it all.
  ...to("Silica", YARD.silica, 150, 400, [664, 83.8, 140.1], SILICA_BOX),
  ...ROWS.flatMap(([row, place]) => rowNeeds(row, place)).map((need) => ({ ...need, from: PARTS[need.item] })),
  // Plates and wire to the two stitching cells (frame works, frame triple), pipes to
  // the frame cells.
  ...to("Iron Plate", YARD.plates, 40, 120, [-662, 2464, -37], [-686, 2464, -37]),
  ...to("Wire", YARD.wire, 80, 240, [-666, 2452, -37], [-690, 2452, -37]),
  ...[[-698, -696], [-678, -680]].flatMap(([box, x]) => to("Steel Pipe", YARD.pipes, 20, 50, [box, 2487, -37]).map((r) => ({ ...r, machine: [x, 2502, -37] }))),
  // Special orders: the third frame cell.
  ...to("Steel Pipe", YARD.pipes, 10, 40, [-550, 2452, -37]).map((r) => ({ ...r, machine: [-548, 2480, -37] })),
  ...to("Reinforced Iron Plate", YARD.stitched, 4, 10, [-546, 2464, -37]).map((r) => ({ ...r, machine: [-548, 2480, -37] })),
  // The cable works' wire, and the east motor works'.
  ...to("Wire", YARD.wire, 400, 1000, [1194, -427.5, 83]),
  ...to("Wire", YARD.wire, 600, 1500, [1254, -301.5, 83]),
  // The east frame works: ore for its foundries.
  ...to("Iron Ore", [[1285.7, 35, 155.4]], 1200, 2400, [1225, -295, 80]),
  ...to("Caterium Ore", CATERIUM_BOXES, 1200, 2400, CATERIUM_IN),
  ...to("Caterium Ore", [CATERIUM_SOUTH, ...CATERIUM_BOXES], 800, 1600, CATERIUM_IN_EAST),
  ...to("Caterium Ore", [...CATERIUM_FAR, ...CATERIUM_BOXES], 800, 1600, CATERIUM_IN_NORTH),
  ...to("Caterium Ore", CATERIUM_FAR, 600, 1200, CATERIUM_IN_UPPER),
  ...to("Copper Ore", [COPPER_MINED], 1200, 2400, SHEET_ORE),
  ...to("Copper Ore", SOUTH_COPPER, 600, 1200, SHEET_SOUTH_ORE),
  ...to("Sulfur", [SULFUR_MINED, [-1001, 933, 85]], 400, 2000, ...SULFUR_BOXES, NORTH_SULFUR_BOX),
  // What an hour of Diamonds takes is more than the coal mines spare, so the hauler stops at a store of them.
  ...to("Coal", [...PLATEAU_COAL, ...WEST_COAL, PURE_BOX, NORMAL_BOX], 600, 1200, ...DIAMOND_COAL).map((r, i) => ({ ...r, until: { item: "Diamonds", box: DIAMOND_BOXES[i], most: 1500 } })),
  { ...to("Limestone", [LIMESTONE_MINED], 600, 1800, LIMESTONE_BOX)[0], until: { item: "Diamonds", box: DIAMOND_BOXES[1], most: 1500 } },
  // The beam works' coal, the pipe works', and the steel mill's.
  ...to("Coal", [PURE_BOX, NORMAL_BOX], 400, 800, COAL_BOX),
  ...to("Coal", [NORMAL_BOX], 300, 600, PIPE_WORKS_COAL),
  ...MILL_COAL.flatMap((box, i) => to("Coal", [WEST_COAL[i], NORMAL_BOX], 400, 800, box)),
  // The aluminium works' bauxite and coal.
  ...to("Bauxite", [BAUXITE_BOX, ...PLATEAU_BAUXITE], 300, 800, ...ALUMINIUM.bauxite),
  ...to("Bauxite", [...EASTERN_BAUXITE, ...PLATEAU_BAUXITE, BAUXITE_BOX], 300, 800, ...SOUTH_ALUMINIUM.bauxite, ...THIRD_ALUMINIUM.bauxite, ...FOURTH_ALUMINIUM.bauxite, ...FIFTH_ALUMINIUM.bauxite),
  ...to("Coal", [...PLATEAU_COAL, ...WEST_COAL, PURE_BOX, NORMAL_BOX], 200, 600, ALUMINIUM.coal, SOUTH_ALUMINIUM.coal, THIRD_ALUMINIUM.coal, FOURTH_ALUMINIUM.coal, FIFTH_ALUMINIUM.coal),
  // The nuclear works' rods to its two plants.
  // A plant burns a rod in five minutes and takes all it is given, so what it holds counts as stock. One each, so that
  // none lies in one plant while another is out.
  ...[[PLANTS, FUEL_ROD_BOXES], [NORTH_PLANTS, NORTH_ROD_BOXES]].flatMap(([plants, boxes]) => plants.flatMap(({ x, y }, i) => to("Uranium Fuel Rod", made("Uranium Fuel Rod"), 1, 1, boxes[i]).map((r) => ({ ...r, machine: [x, y, boxes[i][2]] })))),
  // The upper wire works' ore.
  ...to("Copper Ore", [...YARD.copperOre, FAR_COPPER], 400, 1200, WIRE_NORTH_ORE),
  // The upper powder works' ore.
  ...to("Copper Ore", [FAR_COPPER, ORE_MEADOW, ORE_MESA, COPPER_MINED], 800, 1600, ...POWDER_ORE),
  // The pasta works' parts, from the boxes the shop's go into.
  ...to("Copper Powder", YARD.powder, 200, 800, ...POWDER_BOXES),
  // An accelerator takes 50 and uses one a minute, so what it holds counts as stock and the cubes go round all of them.
  ...to("Pressure Conversion Cube", [CUBE_STORE, ...made("Pressure Conversion Cube")], 3, 6, ...CUBE_BOXES).map((r, i) => ({ ...r, machine: PASTA_MACHINES[i] })),
  // The iron works' ore.
  ...to("Iron Ore", [[1267, 52.3, 155.7], [1285.7, 35, 155.4]], 1200, 2400, [1321, 172, 113]),
  // Plate press: what the cast line leaves over.
  ...to("Iron Ingot", YARD.ingots, 30, 120, [-604, 2536, -37]),
  // Screw press.
  ...to("Iron Rod", YARD.rods, 40, 150, [-572, 2536, -37]),
  // Sheet press.
  ...to("Copper Ore", YARD.copperOre, 100, 400, [-500, 2530, -37]),
  // Steel Cast Plate at the steel works.
  ...to("Iron Ingot", YARD.ingots, 100, 400, [-41, 2826, -10]),
  // Frame works and special orders: Stators, Rotors, Motors and Encased Industrial Beams. An
  // assembler would take a hundred of each part ahead, so what it holds counts as stock.
  ...[
    ...[-512, -524, -536].flatMap((x) => [
      ["Steel Pipe", YARD.pipes, 15, 45, [x + 2, 2464, -37], x],
      ["Wire", YARD.wire, 40, 120, [x - 2, 2452, -37], x],
    ]),
    ...[-628, -652, -560].flatMap((x) => [
      ["Steel Pipe", YARD.pipes, 10, 30, [x + 2, 2464, -37], x],
      ["Wire", YARD.wire, 30, 90, [x - 2, 2452, -37], x],
    ]),
    ...[-500, -640].flatMap((x) => [
      ["Rotor", YARD.rotors, 10, 30, [x + 2, 2464, -37], x],
      ["Stator", YARD.stators, 10, 30, [x - 2, 2452, -37], x],
    ]),
    ...[-488, -572, -584].flatMap((x) => [
      ["Steel Beam", YARD.beams, 15, 45, [x + 2, 2464, -37], x],
      ["Concrete", YARD.concrete, 30, 90, [x - 2, 2452, -37], x],
    ]),
  ].flatMap(([item, from, low, fill, box, x]) => to(item, from, low, fill, box).map((r) => ({ ...r, machine: [x, 2480, -37] }))),
  // What a box holds over its third figure goes into the AWESOME Sink's box. Heavy Modular Frames and Motors are
  // what the factory has far more of than it needs, and they buy coupons. The oil works stop, and the generators
  // on their residue with them, once the Plastic or the Rubber box is full; the south box holds both.
  ...[
    ...YARD.heavyFrames.map((box) => ["Heavy Modular Frame", box, 400]),
    ...YARD.motors.map((box) => ["Motor", box, 350]),
    ...OIL_BOXES.plastic.map((box) => ["Plastic", box, 2000]),
    ...OIL_BOXES.rubber.map((box) => ["Rubber", box, 2000]),
  ].map(([item, from, keep]) => ({ item, from: [from], keep, low: 300, fill: 500, box: [-564.9, 2318.1, -38.4], quiet: true })),
  // Rotor cell: its sheets (its screws are below).
  ...to("Copper Sheet", YARD.sheets, 60, 200, [-606, 2452, -37]),
  // Smart Plating line and rotor cell.
  ...to("Iron Rod", YARD.rods, 100, 400, [-650, 2544, -37]),
  ...to("Screws", YARD.screws, 200, 600, [-654, 2556, -37], [-602, 2485, -37]),
];

/** Every storage in a circle. The game lists 200 at most, so a fuller circle is read as four smaller ones, which overlap. */
export async function storagesIn(x, y, radius) {
  const r = await call("list_storages", { limit: 1000, include_empty: true, near_x: x, near_y: y, radius_m: radius });
  if (r.storages.length === r.totalStorages) {
    return r.storages;
  }
  const half = radius / 2;
  const quarters = [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([dx, dy]) => storagesIn(x + dx * half, y + dy * half, half * Math.SQRT2));
  return (await Promise.all(quarters)).flat();
}

/**
 * What every storage in the world holds. `count` answers for the storage at a point, and `add`
 * keeps its answer right as the round moves things.
 */
async function readBoxes() {
  // The circles overlap, so most boxes come back many times over.
  const storages = new Map((await storagesIn(0, 0, 5000)).map((s) => [[s.x, s.y, s.z].join(), s]));
  const boxes = [...storages.values()].map((s) => ({ at: [s.x, s.y, s.z], totals: new Map(s.totals.map((t) => [t.item, t.count])) }));
  const find = (at) => {
    const near = boxes.map((box) => ({ box, d: Math.hypot(...box.at.map((v, i) => v - at[i])) })).filter(({ d }) => d < 3).sort((a, b) => a.d - b.d)[0];
    if (!near) {
      throw new Error(`no box at ${at.join(",")}`);
    }
    return near.box.totals;
  };
  return {
    count: (at, item) => find(at).get(item) ?? 0,
    add: (at, item, n) => find(at).set(item, (find(at).get(item) ?? 0) + n),
  };
}

/** What the machine at a point holds of an item, in or out. */
async function held([x, y, z], item) {
  const r = await call("list_inventories", { x, y, z, radius_m: 3 });
  if (!r.inventories) {
    throw new Error(`no machine at ${x},${y},${z}`);
  }
  return r.inventories.flatMap((i) => i.totals).filter((t) => t.item === item).reduce((sum, t) => sum + t.amount, 0);
}

/** Tops one route's box up. Returns what it then holds, or Infinity when its machine has made enough. */
async function topUp(route, boxes, log) {
  let have = boxes.count(route.box, route.item);
  if (route.until && boxes.count(route.until.box, route.until.item) >= route.until.most) {
    return Infinity;
  }
  if (have < route.low && route.machine) {
    have += await held(route.machine, route.item);
  }
  if (have >= route.low) {
    return have;
  }
  for (const from of route.from) {
    const want = Math.min(route.fill - have, boxes.count(from, route.item) - (route.keep ?? 0));
    if (want <= 0) {
      continue;
    }
    const { took, arrived } = await carry(route.item, want, from, route.box);
    boxes.add(from, route.item, -took);
    boxes.add(route.box, route.item, arrived);
    if (arrived) {
      log(`${route.item} ${arrived}: ${from} -> ${route.box}`);
      have += arrived;
    }
    if (have >= route.fill) {
      break;
    }
  }
  return have;
}

/** One pass over the routes. Returns the routes left under their low mark, and those that failed. */
export async function round(log = () => {}, routes = ROUTES) {
  const short = [];
  const failed = [];
  const boxes = await readBoxes();
  for (const route of routes) {
    try {
      const have = await topUp(route, boxes, log);
      if (have < route.low && !route.quiet) {
        short.push({ ...route, have });
      }
    } catch (e) {
      failed.push({ ...route, reason: String(e.message ?? e).slice(0, 200) });
    }
  }
  return { short, failed };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const verbose = process.argv.includes("--verbose");
  const once = process.argv.includes("--once");
  // --skip=<item> leaves out every route of an item, --skip=<item>@x,y,z the one into the box there.
  const skip = process.argv.filter((a) => a.startsWith("--skip=")).map((a) => a.slice("--skip=".length));
  const named = (r) => [r.item, `${r.item}@${r.box.join(",")}`];
  for (const name of skip) {
    if (!ROUTES.some((r) => named(r).includes(name))) {
      throw new Error(`--skip: no route is ${name}`);
    }
  }
  const routes = ROUTES.filter((r) => !named(r).some((name) => skip.includes(name)));
  const stamp = () => new Date().toLocaleTimeString();
  const told = new Set();
  do {
    const { short, failed } = await round(verbose ? (line) => console.log(stamp(), line) : undefined, routes);
    const now = new Set([
      ...short.map((s) => `SHORT ${s.item} at ${s.box.join(",")}`),
      ...failed.map((f) => `ERROR ${f.item} at ${f.box.join(",")}: ${f.reason}`),
    ]);
    for (const key of now) {
      if (!told.has(key)) {
        console.log(stamp(), key);
        told.add(key);
      }
    }
    for (const key of told) {
      if (!now.has(key)) {
        told.delete(key);
      }
    }
    if (!once) {
      await sleep(5000);
    }
  } while (!once);
}
