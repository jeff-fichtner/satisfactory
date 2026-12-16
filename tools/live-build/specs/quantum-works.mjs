// The quantum works, on the flat ground north of the connector works, east of the matter works: Quantum Encoders in a
// row, fed with Excited Photonic Matter by a Converter, and east of them Particle Accelerators that make Dark Matter
// Crystal. They draw on one pipe, which carries what the encoders leave as Dark Matter Residue and what a Converter makes
// from Reanimated SAM: the encoders need crystals before they leave any residue. The hauler (haul.mjs) reads what each machine needs from here.
import { cells, boxFedRow } from "../kit.mjs";

const P = 107;
const ENCODERS_AT = { part: "quantumEncoder", x0: 924, row: 870, P };
const DARK_AT = { part: "accelerator", x0: 1010, row: 880, P };
const RESIDUE_AT = { part: "converter", x0: 1052, row: 832, P };
const OSCILLATOR = { recipe: "Superposition Oscillator", most: 300, parts: [["Dark Matter Crystal", 24, 120], ["Crystal Oscillator", 4, 15], ["Alclad Aluminum Sheet", 36, 135]] };
const PROCESSOR = { recipe: "Neural-Quantum Processor", most: 400, parts: [["Time Crystal", 25, 90], ["Supercomputer", 5, 18], ["Ficsite Trigon", 75, 270]] };
const SERVER = { recipe: "AI Expansion Server", most: 256, parts: [["Magnetic Field Generator", 3, 10], ["Neural-Quantum Processor", 3, 10], ["Superposition Oscillator", 3, 10]] };
const DARK = { recipe: "Dark Matter Crystal", most: 2000, parts: [["Diamonds", 40, 120]] };
const encoders = boxFedRow([{ id: "encoder1", ...OSCILLATOR }, { id: "encoder2", ...PROCESSOR }, { id: "encoder3", ...SERVER }], ENCODERS_AT);
const dark = boxFedRow([1, 2].map((i) => ({ id: `dark${i}`, ...DARK })), DARK_AT);
const residue = boxFedRow([{ id: "residue1", recipe: "Dark Matter Residue", parts: [["Reanimated SAM", 50, 200]] }], RESIDUE_AT);

export const ROWS = [[encoders, ENCODERS_AT], [dark, DARK_AT], [residue, RESIDUE_AT]];

const held = { flatZ: P, force: true };
const PHOTONIC = { x: 1004, y: 832 };
const joint = (id, x, y) => ({ id, part: "junction", x, y, z: P + 1.75, yaw: 0, force: true });
// Photonic matter runs west along the encoders' north side, their residue east along the south side.
const LIGHT_Y = ENCODERS_AT.row - 26.2;
const REST_Y = ENCODERS_AT.row + 25.5;
const DARK_Y = DARK_AT.row - 16;
const E = encoders.at;
const BEND = 986;
const light = [...E.map(({ id, x }) => ({ id: `${id}_light`, x: x + 6 })), { id: "lightEast", x: PHOTONIC.x - 2 }];
const rest = [...E.map(({ id, x }) => ({ id: `${id}_rest`, x: x + 2 })), { id: "restEast", x: BEND }];
const along = (list) => list.slice(1).map(({ id }, i) => ({ id: `${list[i].id}_on`, from: `${list[i].id}.Connection1`, to: `${id}.Connection0` }));
// Each accelerator takes its residue from a joint north of it; the Converter's comes in at the last one.
const inlets = dark.at.map(({ id, x }) => ({ id: `${id}In`, x: x + 8 }));

export default {
  name: "Quantum works",
  P,
  pads: [
    { id: "encoders", t: 4, P, cells: cells(916, 820, 9, 12), force: true },
    { id: "dark", t: 4, P, cells: cells(988, 812, 11, 12), force: true },
  ],
  pieces: [
    ...encoders.pieces,
    ...dark.pieces,
    { id: "lightPole", part: "pole", x: PHOTONIC.x + 10.3, y: PHOTONIC.y + 0.3 },
    ...light.map(({ id, x }) => joint(id, x, LIGHT_Y)),
    ...rest.map(({ id, x }) => joint(id, x, REST_Y)),
    joint("restNorth", BEND, DARK_Y),
    ...inlets.map(({ id, x }) => joint(id, x, DARK_Y)),
    ...residue.pieces.filter(({ id }) => id !== "residue1_out"),
    { id: "photonic", part: "converter", ...PHOTONIC, yaw: 0, recipe: "Excited Photonic Matter", ...held },
  ].map((p) => (p.part === "pole" ? { ...p, part: "poleAt", z: P } : p)),
  belts: [...encoders.belts, ...dark.belts, ...residue.belts.filter(({ id }) => id !== "residue1_put")],
  pipes: [
    ...along(light),
    ...E.map(({ id }) => ({ id: `${id}_lightIn`, from: `${id}_light.Connection2`, to: `${id}.PipeInput1` })),
    ...E.map(({ id }) => ({ id: `${id}_restOut`, from: `${id}.PipeOutput1`, to: `${id}_rest.Connection3` })),
    ...along(rest),
    { id: "restUp", from: "restEast.Connection3", to: "restNorth.Connection2" },
    ...along([{ id: "restNorth" }, ...inlets]),
    ...dark.at.map(({ id }) => ({ id: `${id}_residueIn`, from: `${id}In.Connection2`, to: `${id}.FGPipeConnectionFactory` })),
    { id: "residueOut", from: "residue1.FGPipeConnectionFactory", to: `${inlets.at(-1).id}.Connection3`, mode: "curve" },
    { id: "lightOut", from: "photonic.FGPipeConnectionFactory", to: "lightEast.Connection3" },
  ].map((p) => ({ ...p, force: true })),
  wires: [
    // From the last pole of the matter works' converters (specs/matter-works.mjs).
    { id: "feed", a: { x: 876.3, y: 880.3, z: 114 }, b: "encoder1_pole" },
    ...encoders.wires,
    { id: "toDark", a: "encoder1_pole", b: "dark1_pole" },
    ...dark.wires,
    { id: "toLight", a: "encoder1_pole", b: "lightPole" },
    { id: "toResidue", a: "lightPole", b: "residue1_pole" },
    ...residue.wires,
    { id: "wPhotonic", a: "lightPole", b: "photonic" },
  ],
};
