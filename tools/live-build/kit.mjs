// Assemblies from the style guide (plans/fxmas-style-guide.md), as layout pieces and wires for
// layout.mjs. Cells are 8 m foundations given by their centre; sides are N (-y), S (+y),
// W (-x) and E (+x).
import { turn, footprint, kind, powerOf } from "./world.mjs";
import { clsOf } from "./act.mjs";

export const OUT = { N: [0, -1], S: [0, 1], W: [-1, 0], E: [1, 0] };

/** Cell centres of a rectangle of nx by ny cells starting at the centre (x0, y0). */
export function cells(x0, y0, nx, ny) {
  const out = [];
  for (let i = 0; i < nx; i++) {
    for (let j = 0; j < ny; j++) {
      out.push([x0 + 8 * i, y0 + 8 * j]);
    }
  }
  return out;
}

/** The cells whose 8 m square stays off every box ({ x: [min, max], y: [min, max] }). */
export function clear(list, boxes) {
  const hits = ([cx, cy], b) => Math.min(cx + 4, b.x[1]) - Math.max(cx - 4, b.x[0]) > 0.1 && Math.min(cy + 4, b.y[1]) - Math.max(cy - 4, b.y[0]) > 0.1;
  return list.filter((c) => !boxes.some((b) => hits(c, b)));
}

/** The middle of a cell's edge and the yaw a wall there takes (walls run along y at yaw 0). */
export function edge([cx, cy], side) {
  const [ox, oy] = OUT[side];
  return { x: cx + 4 * ox, y: cy + 4 * oy, yaw: ox ? 0 : 90 };
}

/** A label sign's face points along its local +y; this yaw faces it out of the given side. */
export const signYaw = { N: 180, S: 0, W: 90, E: -90 };

/**
 * Yaw for a Side Door Wall on a side with its door at one end. At yaw 0 the door sits 2 m
 * toward -y of the wall's middle (seen on the factory shed), so the door is at turn([0, -2], yaw).
 */
function doorWallYaw(side, end) {
  for (const yaw of [0, 180, 90, -90]) {
    if ((OUT[side][0] !== 0) !== (yaw === 0 || yaw === 180)) {
      continue;
    }
    const [dx, dy] = turn([0, -2], yaw);
    const [ex, ey] = OUT[end];
    if (Math.round(dx) === 2 * ex && Math.round(dy) === 2 * ey) {
      return yaw;
    }
  }
  throw new Error(`a door on the ${side} side cannot be at its ${end} end`);
}

/** Street Light yaw whose head points along (hx, hy): the head is on the light's local +y. */
function lightYaw([hx, hy]) {
  for (const yaw of [0, 90, 180, -90]) {
    const [x, y] = turn([0, 1], yaw);
    if (Math.round(x) === hx && Math.round(y) === hy) {
      return yaw;
    }
  }
  throw new Error(`no light yaw for head direction ${hx},${hy}`);
}

/**
 * The power shed (style guide, "Power shed"): one cell, floor top P. The incoming line lands on
 * a double wall outlet at P+3 on the front wall; a wire crosses the room to its partner on the
 * back wall, whose outer face feeds the outpost. Side Door Wall on the door side with the door
 * at doorEnd, Windowed Wall opposite, 1 m parapets, flat roof at P+4, a 3 m POWER sign over the
 * door at P+4.5 and a Street Light 2.5 m out from the door wall, beyond the door, its head
 * over the doorway.
 *
 * Returns { pieces, wires, feed, out }: feed is the front outlet's outer connector (wire the
 * network to it), out the back outlet's outer connector (wire the outpost from it).
 */
export function shed(id, { cell, P, front, door, doorEnd }) {
  const opposite = { N: "S", S: "N", W: "E", E: "W" };
  const back = opposite[front];
  const window = opposite[door];
  if (door === front || door === back) {
    throw new Error(`${id}: the door goes on a side wall, not the front or back`);
  }
  const at = (side, z, part, yaw) => {
    const e = edge(cell, side);
    return { id: `${id}.${part}.${side}${z === P ? "" : ".top"}`, part, x: e.x, y: e.y, z, flatZ: z, yaw: yaw ?? e.yaw };
  };
  const pieces = [
    at(front, P, "wall"),
    at(back, P, "wall"),
    at(door, P, "doorWall", doorWallYaw(door, doorEnd)),
    at(window, P, "windowWall"),
    ...["N", "S", "W", "E"].map((s) => at(s, P + 4, "wall1")),
  ];
  const outlet = (side) => {
    const e = edge(cell, side);
    return { id: `${id}.outlet.${side}`, part: "outlet", x: e.x, y: e.y, z: P + 3, yaw: e.yaw };
  };
  pieces.push({ id: `${id}.roof`, part: "roof", x: cell[0], y: cell[1], z: P + 4, yaw: 0 });
  pieces.push(outlet(front), outlet(back));

  const face = (side, dist) => {
    const e = edge(cell, side);
    const [ox, oy] = OUT[side];
    return { x: e.x + dist * ox, y: e.y + dist * oy, z: P + 3 };
  };
  const feed = face(front, 0.7);
  const out = face(back, 0.7);

  const d = edge(cell, door);
  const [ux, uy] = OUT[door];
  const [ex, ey] = OUT[doorEnd];
  const doorAt = { x: d.x + 2 * ex, y: d.y + 2 * ey };
  pieces.push({ id: `${id}.sign`, part: "sign3", x: doorAt.x + 0.35 * ux, y: doorAt.y + 0.35 * uy, z: P + 4.5, yaw: signYaw[door], text: "POWER" });
  const light = { id: `${id}.light`, part: "light", x: doorAt.x + 2.5 * ux + 3 * ex, y: doorAt.y + 2.5 * uy + 3 * ey, z: P, yaw: lightYaw([-ex, -ey]) };
  pieces.push(light);

  const lightFrom = doorEnd === front ? feed : out;
  const wires = [
    { id: `${id}.across`, a: face(front, -0.7), b: face(back, -0.7), ra: 0.6, rb: 0.6 },
    { id: `${id}.light`, a: lightFrom, b: light.id, ra: 0.6, rb: 2.5 },
  ];
  return { pieces, wires, feed, out };
}

/** Half the piece's depth along world y when it stands at this yaw. */
function halfY(part, yaw) {
  const f = footprint({ cls: clsOf(part), x: 0, y: 0, z: 0, yaw });
  return Math.max(-f.y[0], f.y[1]);
}

const outPort = (part) => Object.keys(kind(clsOf(part)).ports).find((p) => p.startsWith("Output"));

/** Flow direction to the turn applied to a band laid out flowing south. */
const FLOW = { S: 0, W: 90, N: 180, E: -90 };

/**
 * A production line folded between two buses beside a miner (style guide, "Mining outpost";
 * the iron outpost's pattern). Described here flowing south: the miner stands on its node at
 * yaw 0 and its ore runs south (+y) down the west bus at the node's x; the east bus runs 16 m
 * east of it. Each stage's machines stand in rows between the buses: a splitter on one bus turns
 * each machine's input off it and a merger on the other takes its output, so stage 1 takes from
 * the west and gives east, stage 2 takes from the east and gives west, and so on. Every belt is
 * straight; the ones off and onto the buses are 3.5-5.5 m. Rows are as close as the machines
 * allow and never under 6 m apart. flow (S, E, N, W) turns the whole band about the node: flowing
 * east, the "east" bus lies 16 m north of the ore bus.
 *
 * row0: the first row's distance along the flow from the node. clock: the miner's, with shards
 * (true) taking power shards from Jeff when it runs over 100%. stages: [{ name, part, recipe,
 * n, clock?, bus? }] in flow order; bus is the belt query for that stage's output bus (default
 * Mk.1). store: { side: "S" | "in", label }: the last bus ends in a box straight on, or turns
 * inward at a merger corner into a box across the band's foot. rest: { label }: what the last
 * stage leaves on its input bus runs on into a box of its own beside the store. light: where the
 * street light at the miner's foot stands, [across, along] from the node (default [-3, 11.5]).
 * Returns { pieces, belts, consumers } (consumers: the ids that take power).
 */
export function band(id, { node: [nx, ny, nz], P, flow = "S", row0, clock, shards, stages, store, rest, light = [-3, 11.5] }) {
  const made = foldedBand(id, { nz, P, row0, clock, shards, stages, store, rest, light });
  const rot = FLOW[flow];
  if (rot === undefined) {
    throw new Error(`${id}: flow ${flow} is not one of S, E, N, W`);
  }
  for (const p of made.pieces) {
    const [dx, dy] = turn([p.x, p.y], rot);
    p.x = nx + dx;
    p.y = ny + dy;
    p.yaw = p.yaw + rot;
  }
  return made;
}

/** The band flowing south from a node at the origin. */
function foldedBand(id, { nz, P, row0, clock, shards, stages, store, rest, light }) {
  const nx = 0;
  const ny = 0;
  const W = nx;
  const E = nx + 16;
  const miner = { id: `${id}.miner`, part: "miner", x: nx, y: ny, z: nz, yaw: 0 };
  if (clock !== undefined) {
    miner.clock = clock;
    miner.shards = shards;
  }
  const pieces = [miner, { id: `${id}.light`, part: "light", x: nx + light[0], y: ny + light[1], yaw: lightYaw([0, -1]) }];
  const belts = [];
  const consumers = [miner.id, `${id}.light`];
  let inFeed = `${miner.id}.Output0`;
  let inQuery;
  let y = null;
  let lastHalf = 0;
  let inX = W;
  let outX = W;
  let outFeed = null;
  let outQuery;
  let restFeed = null;
  let restQuery;
  stages.forEach((st, s) => {
    const fromWest = s % 2 === 0;
    inX = fromWest ? W : E;
    outX = fromWest ? E : W;
    const yaw = fromWest ? -90 : 90;
    const half = halfY(st.part, yaw);
    const cx = nx + (st.part === "smelter" ? 8.5 : 8);
    outFeed = null;
    outQuery = st.bus;
    for (let k = 1; k <= st.n; k++) {
      y = y === null ? row0 : y + Math.max(6, lastHalf + half);
      lastHalf = half;
      const m = `${id}.${st.name}${k}`;
      const machine = { id: m, part: st.part, x: cx, y, yaw, recipe: st.recipe };
      if (st.clock !== undefined) {
        machine.clock = st.clock;
      }
      pieces.push(
        machine,
        { id: `${m}.split`, part: "splitter", x: inX, y, yaw: 90 },
        { id: `${m}.merge`, part: "merger", x: outX, y, yaw: 90 },
      );
      consumers.push(m);
      belts.push(
        { id: `${m}.feed`, from: inFeed, to: `${m}.split.Input1`, query: inQuery },
        { id: `${m}.in`, from: `${m}.split.${fromWest ? "Output3" : "Output2"}`, to: `${m}.Input0` },
        { id: `${m}.out`, from: `${m}.${outPort(st.part)}`, to: `${m}.merge.${fromWest ? "Input2" : "Input3"}` },
      );
      if (outFeed) {
        belts.push({ id: `${m}.bus`, from: outFeed, to: `${m}.merge.Input1`, query: outQuery });
      }
      inFeed = `${m}.split.Output1`;
      outFeed = `${m}.merge.Output1`;
    }
    restFeed = inFeed;
    restQuery = inQuery;
    inFeed = outFeed;
    inQuery = outQuery;
  });

  const signOn = (box, at, label) => {
    const south = at.y + halfY("box", at.yaw);
    pieces.push({ id: `${box}.sign`, part: "sign3", x: at.x, y: south + 0.05, z: P + 2, yaw: signYaw.S, text: label });
  };
  if (rest) {
    const box = `${id}.rest`;
    const at = { x: inX, y: y + 9, yaw: 0 };
    pieces.push({ id: box, part: "box", ...at });
    belts.push({ id: `${box}.feed`, from: restFeed, to: `${box}.Input0`, query: restQuery });
    signOn(box, at, rest.label);
  }
  const box = `${id}.store`;
  let boxAt;
  if (store.side === "S") {
    boxAt = { x: outX, y: y + 9, yaw: 0 };
    belts.push({ id: `${box}.feed`, from: outFeed, to: `${box}.Input0`, query: outQuery });
  } else {
    // The corner turns toward the band's middle; the box lies across the foot of the band.
    const inward = outX === W ? 1 : -1;
    const yc = y + Math.max(6, lastHalf + halfY("box", 90));
    const corner = `${id}.corner`;
    pieces.push({ id: corner, part: "merger", x: outX, y: yc, yaw: inward > 0 ? 0 : 180 });
    boxAt = { x: outX + inward * 9, y: yc, yaw: inward > 0 ? -90 : 90 };
    belts.push(
      { id: `${corner}.feed`, from: outFeed, to: `${corner}.${inward > 0 ? "Input3" : "Input2"}`, query: outQuery },
      { id: `${box}.feed`, from: `${corner}.Output1`, to: `${box}.Input0`, query: outQuery },
    );
  }
  pieces.push({ id: box, part: "box", ...boxAt });
  signOn(box, boxAt, store.label);
  for (const b of belts) {
    if (!b.query) {
      delete b.query;
    }
  }
  return { pieces, belts, consumers };
}

/**
 * Power for an outpost: from the root point (the power shed's out connector), each pole joins
 * the nearest pole already on the tree, nearest first; then each consumer and tap goes to the
 * nearest pole with a free socket. A Power Pole Mk.1 takes 4 lines; the root takes 1. pieces:
 * the spec's pieces, for positions. taps: [{ id, at, r }], outside points to join (another
 * grid's pole). Throws when one finds no free pole within reach metres.
 */
export function autoWire({ root, pieces, poles, consumers, taps = [], max = 4, reach = 40 }) {
  const at = new Map(pieces.map((p) => [p.id, p]));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const used = new Map([["root", 0], ...poles.map((p) => [p, 0])]);
  const free = (n) => used.get(n) < (n === "root" ? 1 : max);
  const pos = (n) => (n === "root" ? root : at.get(n));
  const wires = [];
  const on = ["root"];
  const off = new Set(poles);
  while (off.size) {
    let best = null;
    for (const p of off) {
      for (const q of on.filter(free)) {
        const d = dist(pos(p), pos(q));
        if (!best || d < best.d) {
          best = { p, q, d };
        }
      }
    }
    if (!best) {
      throw new Error(`autoWire: no free socket left for pole ${[...off][0]}`);
    }
    wires.push(best.q === "root" ? { id: `root-${best.p}`, a: root, b: best.p, ra: root.r } : { id: `${best.q}-${best.p}`, a: best.q, b: best.p });
    used.set(best.q, used.get(best.q) + 1);
    used.set(best.p, 1);
    on.push(best.p);
    off.delete(best.p);
  }
  const socket = (id) => {
    const p = at.get(id);
    if (!p) {
      throw new Error(`autoWire: no piece ${id}`);
    }
    return { ...powerOf({ ...p, cls: clsOf(p.part), z: 0, yaw: p.yaw ?? 0 }), part: p.part };
  };
  const ends = [...consumers.map((c) => ({ id: c, at: socket(c) })), ...taps];
  // The closest pair of an end and a free pole goes first, so no end takes a socket another
  // needed more.
  const left = new Set(ends);
  while (left.size) {
    let best = null;
    for (const e of left) {
      for (const p of poles.filter(free)) {
        const d = dist(at.get(p), e.at);
        if (d <= reach && (!best || d < best.d)) {
          best = { e, pole: p, d };
        }
      }
    }
    if (!best) {
      const load = poles.map((p) => `${p} ${used.get(p)}/${max}`).join(", ");
      throw new Error(`autoWire: no free pole within ${reach} m of ${[...left].map((e) => e.id).join(", ")} (sockets used: ${load})`);
    }
    const { e, pole } = best;
    left.delete(e);
    used.set(pole, used.get(pole) + 1);
    const wire = { id: `${pole}-${e.id}`, a: pole, b: e.r ? e.at : e.id };
    if (e.r) {
      wire.rb = e.r;
    } else if (e.at.part.startsWith("miner")) {
      wire.rb = 3;
    } else if (e.at.part === "light") {
      wire.rb = 2.5;
    }
    wires.push(wire);
  }
  return wires;
}

// Box-fed cells by machine: how far apart they stand, where the box of each input stands from the
// machine (neighbouring inputs' boxes one behind the other, the far one's belt passing beside the
// near one), and where the output box stands from it, with the port that fills it.
const CELL = {
  smelter: { pitch: 10, feeds: [{ dx: 0, dy: -13 }], store: { dx: 0, dy: 12, port: "Output2" } },
  constructor: { pitch: 10, feeds: [{ dx: 0, dy: -13 }], store: { dx: 0, dy: 13, port: "Output0" } },
  foundry: { pitch: 12, feeds: [{ dx: 2, dy: -13 }, { dx: -2, dy: -24 }], store: { dx: -2, dy: 12, port: "Output2" } },
  assembler: { pitch: 12, feeds: [{ dx: 2, dy: -14 }, { dx: -2, dy: -25 }], store: { dx: 0, dy: 14, port: "Output0" } },
  blender: { pitch: 20, feeds: [{ dx: 2, dy: -26.5 }, { dx: 6, dy: -15.5 }], store: { dx: -2, dy: 15, port: "Output1" } },
  manufacturer: { pitch: 20, feeds: [{ dx: 6, dy: -17 }, { dx: 2, dy: -28 }, { dx: -2, dy: -17 }, { dx: -6, dy: -28 }], store: { dx: 0, dy: 16, port: "Output0" } },
  converter: { pitch: 20, feeds: [{ dx: -2, dy: -17 }, { dx: 2, dy: -28 }], store: { dx: 2, dy: 17, port: "Output0" } },
  accelerator: { pitch: 42, feeds: [{ dx: 16, dy: -21 }, { dx: 12, dy: -32 }], store: { dx: 14, dy: 21, port: "Output0" } },
  // Its first belt port is Input1.
  quantumEncoder: { pitch: 24, first: 1, feeds: [{ dx: 2, dy: -34.6 }, { dx: -2, dy: -45.6 }, { dx: -6, dy: -33 }], store: { dx: -2, dy: 33, port: "Output0" } },
};

/**
 * A row of box-fed machines of one `part` facing south, the first at x0: each takes its parts from the
 * boxes north of it and fills the box south of it. A row of constructors reaches 18.5 m to both sides of
 * row, one of foundries from row - 29.5 to row + 17.5, one of assemblers from row - 30.5 to row + 19.5, one of
 * manufacturers from row - 33.5 to row + 21.5, one of converters from row - 33.5 to row + 22.5, one of blenders from row - 32 to row + 20.5, one of
 * accelerators from row - 37.5 to row + 26.5, one of quantum encoders from row - 51.1 to row + 38.5. A blender's pipes
 * come from the north at x - 2 and x - 6.
 * `list` gives each one's id, recipe, alternate and `parts`, its items as [item, low mark, fill mark, belt]:
 * belt is the query of a faster one for a part the machine takes over 60 of a minute. `most` is how many
 * of its product its box may hold before the hauler stops bringing parts, `put` the query of a faster belt to that box. A pole stands between each two.
 */
export function boxFedRow(list, { part, x0, row, P }) {
  const { pitch, feeds, store, first = 0 } = CELL[part];
  const held = { z: P, flatZ: P, force: true };
  const at = list.map((c, i) => ({ ...c, x: x0 + pitch * i }));
  const poles = at.filter((_, i) => i % 2 === 0);
  return {
    at,
    pieces: [
      ...at.flatMap(({ id, x, recipe, alternate, parts }) => [
        { id, part, x, y: row, yaw: 0, recipe, alternate, ...held },
        ...parts.map((_, i) => ({ id: `${id}_in${i}`, part: "box", x: x + feeds[i].dx, y: row + feeds[i].dy, yaw: 0, ...held })),
        { id: `${id}_out`, part: "box", x: x + store.dx, y: row + store.dy, yaw: 0, ...held },
      ]),
      // A pole aimed at the seam of two floor cells falls through it, so it stands a little aside both ways.
      ...poles.map(({ id, x }) => ({ id: `${id}_pole`, part: "pole", x: x + pitch / 2 + 0.3, y: row + 0.3, z: P })),
    ],
    belts: at.flatMap(({ id, parts, put }) => [
      ...parts.map(([, , , query], i) => ({ id: `${id}_feed${i}`, from: `${id}_in${i}.Output1`, to: `${id}.Input${first + i}`, query })),
      { id: `${id}_put`, from: `${id}.${store.port}`, to: `${id}_out.Input0`, query: put },
    ]),
    wires: [
      ...at.map(({ id }, i) => ({ id: `${id}_w`, a: `${at[i - (i % 2)].id}_pole`, b: id })),
      ...poles.slice(1).map(({ id }, i) => ({ id: `${id}_chain`, a: `${poles[i].id}_pole`, b: `${id}_pole` })),
    ],
  };
}

/** What the hauler brings to a row's boxes: one entry per part, with the box, the machine it feeds and, where the row sets one, the stock that stops it. */
export function rowNeeds({ at }, { part, row, P }) {
  const { feeds, store } = CELL[part];
  return at.flatMap(({ x, parts, recipe, most }) => parts.map(([item, low, fill], i) => ({
    item, low, fill, box: [x + feeds[i].dx, row + feeds[i].dy, P], machine: [x, row, P],
    ...(most === undefined ? {} : { until: { item: recipe, box: [x + store.dx, row + store.dy, P], most } }),
  })));
}

/** The boxes a row fills with an item. */
export function rowStores({ at }, { part, row, P }, item) {
  const { store } = CELL[part];
  return at.filter((c) => c.recipe === item).map(({ x }) => [x + store.dx, row + store.dy, P]);
}

const MK2 = "Conveyor Belt Mk.2";
const MK3 = "Conveyor Belt Mk.3";
const MK4 = "Conveyor Belt Mk.4";

/**
 * Eight smelters and sixteen makers on one line of `ore` a minute, 480 at most; `clock` is the smelters'. The line runs east along oreY
 * from ore0's Input1; each of its four splitters, 18 m apart from x0, feeds a smelter to the south (s)
 * and one to the north (n), and each smelter two makers. The south row's line runs east and ends at
 * "end", the north row's west to the box `north.box`. Ids begin with `id`, then the row's letter.
 */
export function smeltery({ id = "", x0, oreY, P, ore, ingot, south, north, clock }) {
  const held = { flatZ: P, force: true };
  const cols = [0, 1, 2, 3].map((i) => x0 + 18 * i);
  const makers = cols.flatMap((x) => [x - 5, x + 5]);
  const n = makers.length;
  const endX = makers.at(-1) + 9;
  const sides = [{ s: `${id}s`, dir: 1, ...south }, { s: `${id}n`, dir: -1, ...north }];
  const at = (dir, d) => oreY + dir * d;
  const carry = (k, rate) => (k * rate <= 60 ? undefined : k * rate <= 120 ? MK2 : k * rate <= 270 ? MK3 : MK4);
  return {
    pieces: [
      ...cols.map((x, i) => ({ id: `${id}ore${i}`, part: "splitter", x, y: oreY, yaw: 0 })),
      ...sides.flatMap(({ s, dir, recipe }) => [
        ...cols.flatMap((x, i) => [
          { id: `${s}sm${i}`, part: "smelter", x, y: at(dir, 6), yaw: dir > 0 ? 0 : 180, recipe: ingot, ...(clock === undefined ? {} : { clock, shards: true }), ...held },
          { id: `${s}in${i}`, part: "splitter", x, y: at(dir, 11), yaw: 90 * dir },
          { id: `${s}pa${i}`, part: "pole", x: x - 5, y: at(dir, 7) },
          { id: `${s}pb${i}`, part: "pole", x: x + 5, y: at(dir, 7) },
        ]),
        ...makers.flatMap((x, k) => [
          { id: `${s}w${k}`, part: "constructor", x, y: at(dir, 18), yaw: dir > 0 ? 0 : 180, recipe, ...held },
          { id: `${s}o${k}`, part: "merger", x, y: at(dir, 26), yaw: dir > 0 ? 0 : 180 },
        ]),
      ]),
      { id: `${id}end`, part: "merger", x: endX, y: at(1, 26), yaw: -90 },
      { id: `${id}boxS`, part: "box", x: endX, y: at(1, 15), yaw: 180, ...held },
      { id: `${id}boxN`, part: "box", x: makers[0] - 13, y: at(-1, 26), yaw: 90, ...held },
    ],
    belts: [
      ...[0, 1, 2].map((i) => ({ id: `${id}oreL${i}`, from: `${id}ore${i}.Output1`, to: `${id}ore${i + 1}.Input1`, query: carry(3 - i, ore / 4) })),
      ...sides.flatMap(({ s, dir, rate }) => {
        const along = dir > 0 ? (k) => k : (k) => n - 1 - k;
        // Facing south a splitter's Output3 is on its east; facing north, its Output2 is.
        const [west, east] = dir > 0 ? ["Output2", "Output3"] : ["Output3", "Output2"];
        return [
          ...cols.flatMap((_, i) => [
            { id: `${s}oreF${i}`, from: `${id}ore${i}.${dir > 0 ? "Output2" : "Output3"}`, to: `${s}sm${i}.Input0` },
            { id: `${s}ing${i}`, from: `${s}sm${i}.Output2`, to: `${s}in${i}.Input1` },
            { id: `${s}inA${i}`, from: `${s}in${i}.${west}`, to: `${s}w${2 * i}.Input0`, mode: "curve" },
            { id: `${s}inB${i}`, from: `${s}in${i}.${east}`, to: `${s}w${2 * i + 1}.Input0`, mode: "curve" },
          ]),
          ...makers.map((_, k) => ({ id: `${s}wo${k}`, from: `${s}w${k}.Output0`, to: `${s}o${k}.Input3` })),
          ...makers.slice(1).map((_, k) => ({ id: `${s}l${k}`, from: `${s}o${along(k)}.Output1`, to: `${s}o${along(k + 1)}.Input1`, query: carry(k + 1, rate) })),
        ];
      }),
      { id: `${id}endIn`, from: `${id}so${n - 1}.Output1`, to: `${id}end.Input3`, query: carry(n, south.rate) },
      { id: `${id}inS`, from: `${id}end.Output1`, to: `${id}boxS.Input0`, query: carry(n, south.rate) },
      { id: `${id}inN`, from: `${id}no0.Output1`, to: `${id}boxN.Input0`, query: carry(n, north.rate) },
    ],
    // Power comes in at npa0; spa0 has one line free.
    wires: [
      { id: `${id}ns`, a: `${id}npa0`, b: `${id}spa0` },
      ...sides.flatMap(({ s }) => [
        ...cols.flatMap((_, i) => [
          { id: `${s}ab${i}`, a: `${s}pa${i}`, b: `${s}pb${i}` },
          { id: `${s}wA${i}`, a: `${s}pa${i}`, b: `${s}w${2 * i}` },
          { id: `${s}wB${i}`, a: `${s}pb${i}`, b: `${s}w${2 * i + 1}` },
          { id: `${s}wS${i}`, a: `${s}p${i ? "a" : "b"}${i}`, b: `${s}sm${i}` },
        ]),
        ...cols.slice(1).map((_, i) => ({ id: `${s}ba${i}`, a: `${s}pb${i}`, b: `${s}pa${i + 1}` })),
      ]),
    ],
  };
}

/**
 * A closed room on the given floor cells, 4 m high and roofed, for the player to stand in while the
 * country around it is built: out of reach of what walks and flies outside, since the game loads the
 * ground only around the player. `door` is the wall with the door, as "side.x,y" of its cell;
 * `parts` gives each side's wall.
 */
export function closedRoom(floor, { P, door, parts }) {
  const walls = floor.flatMap((cell) =>
    Object.keys(OUT)
      .filter((side) => !floor.some(([x, y]) => x === cell[0] + 8 * OUT[side][0] && y === cell[1] + 8 * OUT[side][1]))
      .map((side) => {
        const e = edge(cell, side);
        const name = `${side}.${cell.join(",")}`;
        return { id: `wall.${name}`, part: name === door ? "doorWall" : parts[side], x: e.x, y: e.y, z: P, flatZ: P, yaw: e.yaw };
      }),
  );
  return [...walls, ...floor.map(([x, y]) => ({ id: `roof.${x},${y}`, part: "roof", x, y, z: P + 4, yaw: 0 }))];
}

/**
 * Five foundries on one iron node, 225 Steel Ingot a minute, each feeding one maker. The iron comes off
 * the Mk.2 miner at `node` and runs west along y, 2.5 m over the coal line; the coal starts at the box
 * `coal` at the west end, which the hauler fills. The foundries stand 12 m apart from x0 west, the makers
 * (`makers` names each one's recipe, the easternmost first) north of them, and all they make runs west
 * into the box `store`. Ids begin with `id`. The miner has no line yet; the poles p0 and p4 have one
 * connection left each.
 */
export function steelLine({ id = "", node, x0, y, P, makers }) {
  const held = { flatZ: P, force: true };
  const upper = { z: P + 3.5, force: true };
  const cols = makers.map((_, i) => x0 - 12 * i);
  const last = cols.length - 1;
  const foundryY = y - 14;
  const coalY = foundryY + 9;
  const storeY = foundryY - 17;
  // What is left to carry along an ore line sets its belt.
  const share = (i) => (i < 2 ? MK3 : i < 4 ? MK2 : undefined);
  const round = (v) => Math.round(v * 10) / 10;
  const coal = [cols[last] - 9, round(coalY), P];
  const store = [cols[last] - 11, round(storeY), P];
  return {
    coal,
    store,
    pads: [{ id: `${id}floor`, t: 4, P, cells: cells(cols[last] - 12, foundryY - 17, 9, 5), force: true }],
    pieces: [
      { id: `${id}ironMiner`, part: "miner2", ...node, yaw: 90, force: true },
      { id: `${id}coalBox`, part: "box", x: coal[0], y: coalY, yaw: -90, ...held },
      ...cols.flatMap((x, i) => [
        { id: `${id}iron${i}`, part: "splitter", x: x - 2, y, yaw: 180, ...upper },
        { id: `${id}coal${i}`, part: "splitter", x: x + 2, y: coalY, yaw: 0 },
        { id: `${id}f${i}`, part: "foundry", x, y: foundryY, yaw: 180, recipe: "Steel Ingot", ...held },
        { id: `${id}b${i}`, part: "constructor", x: x + 2, y: foundryY - 10, yaw: 180, recipe: makers[i], ...held },
        { id: `${id}o${i}`, part: "merger", x: x + 2, y: storeY, yaw: 180 },
        { id: `${id}p${i}`, part: "pole", x: x - 4.3, y: foundryY - 6.5 },
      ]),
      { id: `${id}store`, part: "box", x: store[0], y: storeY, yaw: 90, ...held },
    ],
    belts: [
      { id: `${id}ironIn`, from: `${id}ironMiner.Output0`, to: `${id}iron0.Input1`, query: MK3, mode: "curve", force: true },
      { id: `${id}coalIn`, from: `${id}coalBox.Output1`, to: `${id}coal${last}.Input1`, query: MK3 },
      ...cols.slice(1).flatMap((_, i) => [
        { id: `${id}ironL${i + 1}`, from: `${id}iron${i}.Output1`, to: `${id}iron${i + 1}.Input1`, query: share(i + 1), force: true },
        { id: `${id}coalL${i + 1}`, from: `${id}coal${last - i}.Output1`, to: `${id}coal${last - i - 1}.Input1`, query: share(i + 1) },
        { id: `${id}outL${i + 1}`, from: `${id}o${i}.Output1`, to: `${id}o${i + 1}.Input1`, query: i === last - 1 ? MK2 : undefined },
      ]),
      ...cols.flatMap((_, i) => [
        { id: `${id}ironF${i}`, from: `${id}iron${i}.Output2`, to: `${id}f${i}.Input0`, mode: "curve", force: true },
        { id: `${id}coalF${i}`, from: `${id}coal${i}.Output3`, to: `${id}f${i}.Input1` },
        { id: `${id}steel${i}`, from: `${id}f${i}.Output2`, to: `${id}b${i}.Input0` },
        { id: `${id}made${i}`, from: `${id}b${i}.Output0`, to: `${id}o${i}.Input3` },
      ]),
      { id: `${id}toStore`, from: `${id}o${last}.Output1`, to: `${id}store.Input0`, query: MK2 },
    ],
    wires: [
      ...cols.flatMap((_, i) => [
        { id: `${id}wf${i}`, a: `${id}p${i}`, b: `${id}f${i}` },
        { id: `${id}wb${i}`, a: `${id}p${i}`, b: `${id}b${i}` },
      ]),
      ...cols.slice(1).map((_, i) => ({ id: `${id}wp${i + 1}`, a: `${id}p${i}`, b: `${id}p${i + 1}` })),
    ],
  };
}

/**
 * A fuel plant for one normal oil node (120 crude oil a minute): two refineries that make Fuel (80 a
 * minute) and four generators that burn it all, 1,000 MW. The refineries' polymer resin goes into a
 * sink, so it never backs up and stops them. u runs along the refineries from the first to the
 * generators, v from them toward the crude side; `yaw` turns the whole plant about `origin` (yaw 0: u
 * east, v south). `at` gives the world point of a (u, v). The crude arrives at crude0 or crude1's
 * Connection2, or at the line's free ends; poleA has one connection left, poleB one, poleR one.
 */
export function fuelPlant({ origin, yaw, P }) {
  const at = (u, v) => {
    const [dx, dy] = turn([u, v], yaw);
    return { x: origin.x + dx, y: origin.y + dy };
  };
  const refineries = [0, 1];
  const fuelLine = -18;
  // The generators stand in two rows face to face across the fuel pipe.
  const generators = [[26, 0], [47, 1]];
  const held = { flatZ: P, force: true };
  const floor = (us, vs) => us.flatMap((u) => vs.map((v) => Object.values(at(u, v))));
  return {
    at,
    pads: [
      { id: "refineries", t: 4, P, yaw, cells: floor([-4, 4, 12], [12, 4, -4, -12, -20]), force: true },
      { id: "sink", t: 4, P, yaw, cells: floor([-20, -12], [-12, -20]), force: true },
      { id: "generators", t: 4, P, yaw, cells: floor([20, 28, 36, 44, 52], [4, -4, -12, -20, -28, -36]), force: true },
    ],
    pieces: [
      ...refineries.flatMap((i) => [
        { id: `r${i}`, part: "refinery", ...at(10 * i, 0), yaw, recipe: "Fuel", ...held },
        { id: `crude${i}`, part: "junction", ...at(10 * i - 2, 12.5), yaw },
        { id: `fuel${i}`, part: "junction", ...at(10 * i - 2, fuelLine), yaw },
        { id: `m${i}`, part: "merger", ...at(10 * i + 2, -13), yaw: yaw + 180 },
      ]),
      { id: "sink", part: "sink", ...at(-13, -13), yaw: yaw - 90, ...held },
      ...generators.flatMap(([u, k]) => [
        { id: `gen${k}`, part: "junction", ...at(u, fuelLine), yaw },
        { id: `gA${k}`, part: "fuelGenerator", ...at(u, fuelLine + 12.5), yaw, ...held },
        { id: `gB${k}`, part: "fuelGenerator", ...at(u, fuelLine - 12.5), yaw: yaw + 180, ...held },
      ]),
      { id: "poleR", part: "pole", ...at(5, fuelLine - 1.7) },
      { id: "poleA", part: "pole", ...at(36.5, fuelLine + 1.7) },
      { id: "poleB", part: "pole", ...at(36.5, fuelLine - 1.7) },
    ],
    belts: [
      ...refineries.map((i) => ({ id: `resin${i}`, from: `r${i}.Output1`, to: `m${i}.Input3` })),
      { id: "resinBus", from: "m1.Output1", to: "m0.Input1" },
      { id: "toSink", from: "m0.Output1", to: "sink.Input0" },
    ],
    pipes: [
      { id: "crude0-1", from: "crude0.Connection1", to: "crude1.Connection0" },
      ...refineries.flatMap((i) => [
        { id: `crudeIn${i}`, from: `crude${i}.Connection3`, to: `r${i}.PipeInputFactory` },
        { id: `fuelOut${i}`, from: `r${i}.PipeOutputFactory`, to: `fuel${i}.Connection2` },
      ]),
      { id: "fuel0-1", from: "fuel0.Connection1", to: "fuel1.Connection0" },
      { id: "fuel1-gen0", from: "fuel1.Connection1", to: "gen0.Connection0" },
      { id: "gen0-1", from: "gen0.Connection1", to: "gen1.Connection0" },
      ...generators.flatMap(([, k]) => [
        { id: `burnA${k}`, from: `gen${k}.Connection2`, to: `gA${k}.FGPipeConnectionFactory` },
        { id: `burnB${k}`, from: `gen${k}.Connection3`, to: `gB${k}.FGPipeConnectionFactory` },
      ]),
    ].map((p) => ({ ...p, force: true })),
    wires: [
      ...refineries.map((i) => ({ id: `wr${i}`, a: "poleR", b: `r${i}` })),
      { id: "wSink", a: "poleR", b: "sink" },
      { id: "wAB", a: "poleA", b: "poleB" },
      ...generators.flatMap(([, k]) => [
        { id: `wgA${k}`, a: "poleA", b: `gA${k}` },
        { id: `wgB${k}`, a: "poleB", b: `gB${k}` },
      ]),
    ],
  };
}

/**
 * A row of refineries 10 m apart that turn crude oil into Plastic or Rubber, in the site's own grid (at(u, v):
 * u along the row, v positive toward the wells). One pipe runs along the crude side and one along the residue
 * side, and the products run along belts to a box at each end of the row: the first `split` refineries into
 * the first box of `stores`, the rest into the second. `crudeBreaks` lists the refineries whose crude pipe
 * is not joined to the one before, so that each stretch has a well of its own. `bus` is the belt along the row.
 */
export function oilRow({ at, yaw, P, products, split, stores, bus, crudeBreaks = [] }) {
  const row = products.map((_, i) => i);
  const toFirst = (i) => i < split;
  const last = row.at(-1);
  const pairs = row.slice(1).map((i) => [i - 1, i]);
  const poles = row.filter((i) => i % 2 === 0).map((i) => i / 2);
  return {
    pieces: [
      ...row.flatMap((i) => [
        { id: `a${i}`, part: "refinery", ...at(10 * i, 0), yaw, recipe: products[i], flatZ: P, force: true },
        { id: `crude${i}`, part: "junction", ...at(10 * i - 2, 12.5), yaw },
        { id: `residue${i}`, part: "junction", ...at(10 * i - 2, -18), yaw },
        { id: `m${i}`, part: "merger", ...at(10 * i + 2, -13), yaw: yaw + (toFirst(i) ? 180 : 0) },
      ]),
      { id: stores[0], part: "box", ...at(-10.6, -13), yaw: yaw + 90 },
      { id: stores[1], part: "box", ...at(10 * last + 10.5, -13), yaw: yaw - 90 },
      ...poles.map((k) => ({ id: `pole${k}`, part: "pole", ...at(20 * k + 5, -15.5) })),
    ],
    belts: [
      ...row.map((i) => ({ id: `out${i}`, from: `a${i}.Output1`, to: `m${i}.${toFirst(i) ? "Input3" : "Input2"}` })),
      ...row.filter((i) => i > 0 && toFirst(i)).map((i) => ({ id: `bus${i}`, from: `m${i}.Output1`, to: `m${i - 1}.Input1`, query: bus })),
      ...row.filter((i) => i < last && !toFirst(i)).map((i) => ({ id: `bus${i}`, from: `m${i}.Output1`, to: `m${i + 1}.Input1`, query: bus })),
      { id: "toFirst", from: "m0.Output1", to: `${stores[0]}.Input0`, query: bus },
      { id: "toSecond", from: `m${last}.Output1`, to: `${stores[1]}.Input0`, query: bus },
    ],
    pipes: [
      ...row.flatMap((i) => [
        { id: `crudeIn${i}`, from: `crude${i}.Connection3`, to: `a${i}.PipeInputFactory` },
        { id: `residueOut${i}`, from: `a${i}.PipeOutputFactory`, to: `residue${i}.Connection2` },
      ]),
      ...pairs.filter(([, k]) => !crudeBreaks.includes(k)).map(([i, k]) => ({ id: `crude${i}-${k}`, from: `crude${i}.Connection1`, to: `crude${k}.Connection0` })),
      ...pairs.map(([i, k]) => ({ id: `residue${i}-${k}`, from: `residue${i}.Connection1`, to: `residue${k}.Connection0` })),
    ].map((p) => ({ ...p, force: true })),
    wires: [
      ...poles.slice(1).map((k) => ({ id: `w${k - 1}-${k}`, a: `pole${k - 1}`, b: `pole${k}` })),
      ...row.map((i) => ({ id: `wa${i}`, a: `pole${Math.floor(i / 2)}`, b: `a${i}` })),
    ],
  };
}

/**
 * Refineries behind an oilRow that turn its residue into Residual Fuel, and the generators that burn it.
 * `columns` gives the generators' places along the fuel pipe: [u, sides], where side A stands between
 * the pipe and the row and side B across the pipe from it.
 */
export function residueFuel({ at, yaw, P, refineries, columns }) {
  const line = -46.5;
  const count = Array.from({ length: refineries }, (_, j) => j);
  const sides = { A: { v: line + 12.5, turned: 0, port: "Connection2" }, B: { v: line - 12.5, turned: 180, port: "Connection3" } };
  const generators = columns.flatMap(([u, letters], k) => [...letters].map((s) => ({ ...sides[s], s, u, k })));
  return {
    line,
    pieces: [
      ...count.flatMap((j) => [
        { id: `b${j}`, part: "refinery", ...at(10 * j, -31.5), yaw, recipe: "Fuel", alternate: "Residual Fuel" },
        { id: `fuel${j}`, part: "junction", ...at(10 * j - 2, line), yaw },
      ]),
      ...columns.map(([u], k) => ({ id: `gen${k}`, part: "junction", ...at(u, line), yaw })),
      ...generators.map(({ s, u, k, v, turned }) => ({ id: `g${s}${k}`, part: "fuelGenerator", ...at(u, v), yaw: yaw + turned, flatZ: P, force: true })),
    ],
    pipes: [
      ...count.flatMap((j) => [
        { id: `residueIn${j}`, from: `residue${j}.Connection3`, to: `b${j}.PipeInputFactory` },
        { id: `fuelOut${j}`, from: `b${j}.PipeOutputFactory`, to: `fuel${j}.Connection2` },
      ]),
      ...count.slice(1).map((j) => ({ id: `fuel${j - 1}-${j}`, from: `fuel${j - 1}.Connection1`, to: `fuel${j}.Connection0` })),
      { id: `fuel${refineries - 1}-gen0`, from: `fuel${refineries - 1}.Connection1`, to: "gen0.Connection0" },
      ...columns.slice(1).map((_, k) => ({ id: `gen${k}-${k + 1}`, from: `gen${k}.Connection1`, to: `gen${k + 1}.Connection0` })),
      ...generators.map(({ s, k, port }) => ({ id: `burn${s}${k}`, from: `gen${k}.${port}`, to: `g${s}${k}.FGPipeConnectionFactory` })),
    ].map((p) => ({ ...p, force: true })),
  };
}

export const ALUMINUM_INGOT = { recipe: "Aluminum Ingot", parts: [["Aluminum Scrap", 180, 400, MK2], ["Silica", 150, 400, MK2]] };

/**
 * A line from bauxite to Aluminum Ingot, running east from its first refinery at (x0, y): two refineries make
 * Alumina Solution from 180 bauxite a minute, a third turns it into 270 Aluminum Scrap, and three foundries
 * into 180 Aluminum Ingot. Everything solid comes and goes by box. The scrap refinery gives water back. The
 * second alumina refinery (a1) runs on that water alone, so it never backs up behind the pumps' and stops
 * the scrap; the first (a0) runs on the pumps', which lead to the joint "fresh" or wherever each one's `to`
 * says. Power comes in at poleE, which has one line free.
 */
export function aluminiumLine({ x0, y, P, pumps }) {
  const held = { flatZ: P, force: true };
  const box = (id, x, by, yaw) => ({ id, part: "box", x, y: by, yaw, ...held });
  const joint = (id, x, jy) => ({ id, part: "junction", x, y: jy, z: P + 1.8, yaw: 0 });
  const point = (b) => [b.x, b.y, P];
  const A = [x0, x0 + 14];
  const scrapX = x0 + 28;
  // The alumina runs along the north side, the water along the south.
  const north = y - 25;
  const south = y + 27;
  const bauxite = A.map((x, i) => box(`bauxite${i}`, x + 2, y + 17, 180));
  const silica = A.map((x, i) => box(`silica${i}`, x + 2, y - 17, 180));
  const coal = box("coal", scrapX - 2, y - 17, 0);
  const scrap = box("scrap", scrapX - 2, y + 17, 0);
  const foundriesAt = { part: "foundry", x0: x0 + 46, row: y, P };
  const foundries = boxFedRow([1, 2, 3].map((i) => ({ id: `ingot${i}`, ...ALUMINUM_INGOT })), foundriesAt);
  return {
    row: [foundries, foundriesAt],
    boxes: { bauxite: bauxite.map(point), silica: silica.map(point), coal: point(coal), scrap: point(scrap) },
    pieces: [
      ...A.map((x, i) => ({ id: `a${i}`, part: "refinery", x, y, yaw: 0, recipe: "Alumina Solution", ...held })),
      { id: "s", part: "refinery", x: scrapX, y, yaw: 180, recipe: "Aluminum Scrap", ...held },
      ...bauxite,
      ...silica,
      coal,
      scrap,
      ...A.map((x, i) => joint(`alumina${i}`, x - 2, north)),
      joint("alumina2", scrapX + 2, north),
      joint("fresh", A[0] - 2, south),
      joint("back1", A[1] - 2, south),
      joint("back2", scrapX + 2, south),
      ...pumps.map(({ to, ...pump }, i) => ({ id: `p${i}`, part: "waterPump", ...pump })),
      { id: "poleA", part: "pole", x: x0 + 7, y: y + 0.3 },
      { id: "poleS", part: "pole", x: x0 + 21, y: y + 0.3 },
      { id: "poleP", part: "pole", x: x0 - 8, y: y + 30 },
      { id: "poleE", part: "pole", x: x0 + 36, y: y + 29 },
      ...foundries.pieces,
    ],
    belts: [
      ...A.flatMap((_, i) => [
        { id: `bauxiteIn${i}`, from: `bauxite${i}.Output1`, to: `a${i}.Input0`, query: MK2 },
        { id: `silicaOut${i}`, from: `a${i}.Output1`, to: `silica${i}.Input0` },
      ]),
      { id: "coalIn", from: "coal.Output1", to: "s.Input0", query: MK2 },
      { id: "scrapOut", from: "s.Output1", to: "scrap.Input0", query: MK4 },
      ...foundries.belts,
    ],
    pipes: [
      ...A.map((_, i) => ({ id: `aluminaOut${i}`, from: `a${i}.PipeOutputFactory`, to: `alumina${i}.Connection2` })),
      { id: "alumina0-1", from: "alumina0.Connection1", to: "alumina1.Connection0" },
      { id: "alumina1-2", from: "alumina1.Connection1", to: "alumina2.Connection0" },
      { id: "aluminaIn", from: "alumina2.Connection2", to: "s.PipeInputFactory" },
      { id: "freshIn", from: "fresh.Connection3", to: "a0.PipeInputFactory" },
      { id: "backOut", from: "s.PipeOutputFactory", to: "back2.Connection3" },
      { id: "back", from: "back2.Connection0", to: "back1.Connection1" },
      { id: "backIn", from: "back1.Connection3", to: "a1.PipeInputFactory" },
      ...pumps.map(({ to }, i) => ({ id: `pump${i}`, from: `p${i}.FGPipeConnectionFactory`, to, mode: "curve" })),
    ].map((p) => ({ ...p, force: true })),
    wires: [
      { id: "east", a: "poleE", b: "ingot1_pole" },
      { id: "west", a: "poleE", b: "poleS" },
      { id: "ws", a: "poleS", b: "s" },
      { id: "poles", a: "poleS", b: "poleA" },
      { id: "wa0", a: "poleA", b: "a0" },
      { id: "wa1", a: "poleA", b: "a1" },
      { id: "pumps", a: "poleS", b: "poleP" },
      { id: "wp0", a: "poleP", b: "p0" },
      { id: "wp1", a: "poleP", b: "p1" },
      ...foundries.wires,
    ],
  };
}
