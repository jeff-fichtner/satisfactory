// The east power line: from the oil works (specs/oil-works.mjs) over the lake and the canyon to the steel
// site, with branches to three crash sites whose pods open on power.
const runs = {
  // Starts at the north power line's last pole, on the lake shore.
  t: [[535, -72, 135.7], [610, -115, 130], [689, -126, 131.1], [767, -136, 135.5], [846, -147, 136.3], [925, -157, 133.7], [1003, -168, 109.2], [1082, -179, 123.4], [1161, -189, 140.2], [1239, -200, 92.3]],
};

const poles = Object.entries(runs).flatMap(([run, points]) => points.map(([x, y, z], i) => ({ id: `${run}${i}`, part: "poleAt", x, y, z })));
const along = (run) => runs[run].slice(1).map((p, i) => ({ id: `l.${run}${i + 1}`, a: `${run}${i}`, b: `${run}${i + 1}` }));

export default {
  name: "East power line",
  P: 130,
  pads: [],
  pieces: poles,
  belts: [],
  // The fuel works between t0 and t1 (specs/fuel-works.mjs) joins the two through its own poles.
  wires: [{ id: "start", a: { x: 470, y: -10, z: 139.3 }, b: "t0" }, ...along("t").filter(({ id }) => id !== "l.t1")],
};
