// Geothermal generators on the three pure geysers of the plateau west of the basin, each 200 to 600 MW by the
// minute, joined to the quartz outpost's power line (specs/quartz-outpost.mjs), and one on the normal geyser (100 to
// 300 MW) at the corner of the engine hall, joined to the east line (specs/east-line.mjs).
const GEYSERS = { a: [443.26, 485.48, 238.64], b: [505.32, 440.56, 240.55], c: [465.22, 531.25, 239.43], d: [701.91, -141, 130.85] };
// The top of the quartz line's pole nearest them.
const LINE = { x: 360, y: 483, z: 241.3 };
const EAST_LINE = { x: 767, y: -136, z: 142.5 };

export default {
  name: "Geysers",
  P: 238,
  pads: [],
  pieces: [
    ...Object.entries(GEYSERS).map(([id, [x, y, z]]) => ({ id, part: "geothermal", x, y, z, yaw: 0, force: true })),
    { id: "poleA", part: "poleAt", x: 425, y: 466, z: 240.7 },
    { id: "poleB", part: "poleAt", x: 485, y: 452, z: 240.7 },
    { id: "poleC", part: "poleAt", x: 458, y: 510, z: 241.3 },
  ],
  belts: [],
  wires: [
    { id: "feed", a: LINE, b: "poleA" },
    { id: "wD", a: EAST_LINE, b: "d" },
    { id: "wA", a: "poleA", b: "a" },
    { id: "wAB", a: "poleA", b: "poleB" },
    { id: "wAC", a: "poleA", b: "poleC" },
    { id: "wB", a: "poleB", b: "b" },
    { id: "wC", a: "poleC", b: "c" },
  ],
};
