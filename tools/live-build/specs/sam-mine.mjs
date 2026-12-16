// The SAM mine (plans/fxmas-cozy-outposts.md, "SAM mine"): only the step that folds the ore stays
// down in the pit; power and the store are up top, so Jeff never climbs down.
//
// Below, on the pit's pad (top -132.7): the miner on the normal SAM node feeds a constructor
// folding 4 SAM into 1 Reanimated SAM, and its output rises straight up the shaft in three lifts
// (built by hand, not here: each one's top is where the next starts) into the store up top.
// Up top, on a pad at -25 on the plateau over the pit: the store where the lifts arrive, and a
// Biomass Burner fed by a fuel box. Power goes down through a pole stood inside the west rock at
// mid-height, since one line cannot span the 107 m drop.

const PIT = -132.7;
const P = -25;

// The pit's first build: box, burner and light come out (power and store move up top); the
// miner and its pad stay. Its belt from the miner also came out; the ore belt now stands where it
// stood, so it is not listed here.
const old = [
  ["Build_StorageContainerMk1_C", -240.66, 2715.6, -132.7],
  ["Build_StreetLight_C", -243.5, 2714.0, -132.7],
  ["Build_GeneratorBiomass_Automated_C", -232.0, 2714.0, -132.7],
].map(([cls, x, y, z]) => ({ cls, x, y, z }));

// The miner (stands already): Output0 8 m south of the node, power socket on its head.
const minerOut = { x: -240.7, y: 2706.6, z: PIT + 1 };
const minerPower = { x: -239.44, y: 2698.76, z: -114.7 };

// The shaft (built by hand): three 36 m lifts, each joined to the last by its bellows, the
// first at the fold's output (-240.7, 2720.6), the second 4 m north inside the rock, the third
// back over the first. The third's top output faces north at -23.69.
const shaftTop = { x: -240.7, y: 2720.6, z: -23.69 };

// Ladders: 2 m segments, 10 at most, so one ledge every 18 m. Cell A lies against the landing's
// east face, B south of A. Each ladder stands on one ledge with its back to the next ledge's face
// (a ladder's back faces along its yaw), those on B at x -218 and those on A at x -214, so no
// ladder's foot stands where the one below lets Jeff off.
const A = [-216, 2714];
const B = [-216, 2722];
const ledges = [[-43, A], [-61, B], [-79, A], [-97, B], [-115, A]];
const onB = (id, z, segments) => ({ id, part: "ladder", x: -218, y: 2718.6, z, flatZ: z, yaw: -90, segments });
const onA = (id, z, segments, force) => ({ id, part: "ladder", x: -214, y: 2717.4, z, flatZ: z, yaw: 90, segments, force });
const ladders = [
  onB("ladder1", -131, 8),
  // The rock grazes the -115 ledge here ("surface too uneven").
  onA("ladder2", -115, 9, true),
  onB("ladder3", -97, 9),
  onA("ladder4", -79, 9),
  onB("ladder5", -61, 9),
  // On the top ledge, against the landing's east face.
  { id: "ladder6", part: "ladder", x: -219.4, y: 2714, z: -43, flatZ: -43, yaw: 180, segments: 9 },
];

// Railings (4 m each) on every edge Jeff could fall from: the ledges' edges but the one their
// ladders use (A's south, B's north, and the top ledge's west, where ladder6 stands), and the
// landing's north and south sides (its east side takes ladder6).
const rail = (x, y, z, yaw) => ({ id: `rail@${x},${y},${z}`, part: "railing", x, y, z, flatZ: z, yaw });
const along = ([cx, cy], side, z) => {
  if (side === "N" || side === "S") {
    const y = cy + (side === "N" ? -4 : 4);
    return [rail(cx - 2, y, z, 90), rail(cx + 2, y, z, 90)];
  }
  const x = cx + (side === "W" ? -4 : 4);
  return [rail(x, cy - 2, z, 0), rail(x, cy + 2, z, 0)];
};
const railings = [
  ...along(A, "N", -43),
  ...along(A, "E", -43),
  ...[-79, -115].flatMap((z) => ["N", "E", "W"].flatMap((side) => along(A, side, z))),
  ...[-61, -97].flatMap((z) => ["S", "E", "W"].flatMap((side) => along(B, side, z))),
  ...[[-232, 2714], [-224, 2714]].flatMap((cell) => ["N", "S"].flatMap((side) => along(cell, side, P))),
];

const cells = (xs, ys) => xs.flatMap((x) => ys.map((y) => [x, y]));

export default {
  name: "SAM mine",
  P,
  remove: old,
  pads: [
    // The plateau is grass at -25.7 to -26.5; 2 m slabs sit into it.
    { id: "top", t: 2, cells: cells([-256, -248, -240], [2698, 2706, 2714]), force: true },
    // The south row runs toward the pit's lip, where the ground falls to -31.
    { id: "topSouth", t: 4, cells: cells([-256, -248, -240], [2722]), force: true },
    // The way down: a landing from the pad's east edge out over the pit's lip (x -224 here), then
    // ledges every 18 m in the open pit, alternating between two cells, and a foot on the pit floor.
    { id: "landing", t: 4, cells: [[-232, 2714], [-224, 2714]], force: true },
    ...ledges.map(([z, cell]) => ({ id: `ledge${-z}`, t: 1, P: z, cells: [cell], force: true })),
    { id: "foot", t: 2, P: -131, cells: [B], force: true },
  ],
  pieces: [
    // Below. Constructor north-south on the miner's line: in 2711.6, out 2717.6.
    { id: "fold", part: "constructor", x: -240.7, y: 2714.6, z: PIT, yaw: 0, recipe: "Reanimated SAM" },
    { id: "pitPole", part: "pole", x: -243, y: 2724, z: PIT },
    { id: "pitLight", part: "light", x: -229.5, y: 2711.5, z: PIT, yaw: 90 },
    // In the west rock, halfway down.
    { id: "midPole", part: "poleAt", x: -250, y: 2720, z: -82 },
    // Up top. The store's input faces south at 2714.6, 6 m north of the shaft's top.
    { id: "store", part: "box", x: -240.7, y: 2710.6, yaw: 180 },
    { id: "fuel", part: "box", x: -256, y: 2704, yaw: 0 },
    { id: "burner", part: "burner", x: -256, y: 2714, yaw: 180 },
    { id: "topPole", part: "pole", x: -248, y: 2716 },
    { id: "topLight", part: "light", x: -245.5, y: 2712, yaw: -90 },
    ...ladders,
    ...railings,
  ],
  belts: [
    { id: "ore", from: minerOut, to: "fold.Input0" },
    { id: "fuel", from: "fuel.Output1", to: "burner.Input0" },
    // From the top lift's output, facing north 1.3 m above the pad.
    { id: "top", from: shaftTop, to: "store.Input0", force: true },
  ],
  wires: [
    { id: "burner", a: "topPole", b: "burner" },
    { id: "topLight", a: "topPole", b: "topLight", rb: 2.5 },
    { id: "down1", a: "topPole", b: "midPole" },
    { id: "down2", a: "midPole", b: "pitPole" },
    { id: "miner", a: "pitPole", b: minerPower, rb: 1 },
    { id: "fold", a: "pitPole", b: "fold" },
    { id: "pitLight", a: "pitPole", b: "pitLight", rb: 2.5 },
  ],
};
