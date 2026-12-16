// The space elevator's approach: lamp pairs where the climb rests and where it arrives on the
// plaza, 1.5 m inside the 24 m approach's edges, heads over the walk. A Street Light takes two
// lines, so the lamps chain from the shed's light on the terrace, which has one line.
const lamp = (id, x, y, z, side) => ({ id, part: "light", x, y, z, yaw: side === "N" ? 0 : 180 });

const pieces = [
  // The power shed's light on the terrace (stands already).
  { id: "terrace", part: "light", x: -414.5, y: 2403, z: -25, yaw: 0 },
  // The landing between the flights, top -21.
  lamp("landing.S", -384, 2410.5, -21, "S"),
  lamp("landing.N", -384, 2389.5, -21, "N"),
  // The plaza's first bay, top -19, where the last flight arrives.
  lamp("plaza.N", -368, 2389.5, -19, "N"),
  lamp("plaza.S", -368, 2410.5, -19, "S"),
];

const chain = ["terrace", "landing.S", "landing.N", "plaza.N", "plaza.S"];
const wires = chain.slice(1).map((b, i) => ({ id: `${chain[i]}-${b}`, a: chain[i], b, ra: 2.5, rb: 2.5 }));

// The viewing deck: one bay west of the plaza, north of the last flight, level with the plaza,
// looking back over the basin. The flight's north wall, 1 m above the deck, guards its south
// side; railings close the other two, and the plaza's railings where it joins come out.
const deck = [[-376, 2376], [-376, 2384]];
// flatZ holds a railing at the deck's top; left free it can snap to the footing's edge below.
const rail = (x, y, yaw) => ({ id: `deck.rail@${x},${y}`, part: "railing", x, y, yaw, flatZ: -19 });
pieces.push(
  rail(-378, 2372, 90),
  rail(-374, 2372, 90),
  ...[2374, 2378, 2382, 2386].map((y) => rail(-380, y, 0)),
);
const remove = [2374, 2378, 2382, 2386].map((y) => ({ cls: "Build_Railing_01_C", x: -372, y, z: -19 }));

export default {
  name: "Space elevator decor",
  P: -19,
  remove,
  // The footings reach the ground under the ledge's edge, as the plaza's own do.
  pads: [
    { id: "deck.footing", t: 4, P: -23, cells: deck },
    { id: "deck", t: 4, cells: deck },
  ],
  pieces,
  wires,
};
