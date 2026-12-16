// The north power line: from the second coal plant's north pole up two cliffs, east across the plateau and
// down to the lake, to the oil works (specs/oil-works.mjs), whose south pole takes its last span. A Mk.1 pole's line reaches 100 m, so the poles stand about 85 m
// apart on open ground; the first stands on a small pad against the lower cliff, too high for one span.
const points = [
  [-750, 1326, 25],
  [-747, 1302, 67.8],
  [-727, 1219, 81.4],
  [-706, 1137, 86.5],
  [-690, 1070, 87.5],
  [-680, 1030, 120.9],
  [-675, 1007, 208],
  [-655, 925, 210.3],
  [-635, 842, 202.35],
  [-614, 760, 194.25],
  [-594, 678, 199.4],
  [-574, 596, 208.6],
  [-554, 513, 210.1],
  [-549, 429, 211.2],
  [-544, 345, 200.6],
  [-539, 261, 207.7],
  [-536, 202, 228.8],
  [-530, 106, 233],
  [-444, 92, 241.4],
  [-357, 78, 235.1],
  [-271, 63, 247.6],
  [-185, 49, 245.7],
  [-98, 35, 239.2],
  [-12, 21, 247.1],
  [74, 7, 230.2],
  [161, -8, 230.3],
  [247, -22, 249.9],
  [333, -36, 207.7],
  [381, -38, 140.9],
  [470, -10, 132.3],
];

const poles = points.map(([x, y, z], i) => ({ id: `n${i}`, part: "poleAt", x, y, z }));

export default {
  name: "North power line",
  P: 25,
  pads: [{ id: "ledge", t: 4, cells: [[-750, 1326]], force: true }],
  pieces: poles,
  belts: [],
  wires: [
    { id: "start", a: { x: -735, y: 1390, z: -32.2 }, b: "n0" },
    ...poles.slice(1).map((p, i) => ({ id: `l${i + 1}`, a: `n${i}`, b: p.id })),
  ],
};
