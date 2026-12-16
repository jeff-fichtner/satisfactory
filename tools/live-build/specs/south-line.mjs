// The south power line: from the board works (specs/board-works.mjs) down the cliff and south to the sand
// beside the nitrogen wells.
const points = [[760, 202, 137.3], [760, 280, 87.3], [760, 359, 112.1], [760, 437, 115], [760, 515, 111], [760, 594, 104.2], [760, 672, 124], [760, 750, 127.5], [760, 828, 126.7], [760, 907, 115.8], [760, 985, 103.4], [760, 1060, 104]];
const poles = points.map(([x, y, z], i) => ({ id: `s${i}`, part: "poleAt", x, y, z }));

export default {
  name: "South power line",
  P: 104,
  pads: [],
  pieces: poles,
  belts: [],
  wires: [
    { id: "start", a: { x: 766.3, y: 144.3, z: 144 }, b: "s0" },
    ...poles.slice(1).map((p, i) => ({ id: `l${i + 1}`, a: `s${i}`, b: p.id })),
  ],
};
