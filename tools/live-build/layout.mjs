// Runs a layout spec: plan (offline checks), dry (the game's own placement checks), build
// (stage by stage, skipping what stands, stopping at the first refusal) and verify (what stands,
// what connects, what has power, what runs). The spec format is in RUNBOOK.md.
import { PART, PIPE, clsOf, place, spawn, pad, belt, wire, setRecipe, setClock, setSegments, signText, findPiece, lineStanding, wireStanding, dismantle } from "./act.mjs";
import { kind, portOf, powerOf, footprint } from "./world.mjs";
import { inventory, diff, ports, power, status } from "./check.mjs";
import { call } from "./live.mjs";

const MACHINES = new Set(["miner", "miner2", "miner3", "smelter", "constructor", "assembler", "manufacturer", "foundry", "coalGenerator", "fuelGenerator", "box", "refinery", "oilPump", "waterPump", "sink"]);
const POWERED = new Set(["miner", "miner2", "miner3", "smelter", "constructor", "assembler", "manufacturer", "foundry", "light", "refinery", "oilPump", "waterPump", "sink"]);
const r1 = (v) => Math.round(v * 10) / 10;
const removeId = (r) => r.id ?? `${r.cls.replace(/^Build_|_C$/g, "")}@${r.x},${r.y}`;

function pieces(spec) {
  const byId = new Map();
  for (const p of spec.pieces ?? []) {
    if (!PART[p.part]) {
      throw new Error(`${p.id}: unknown part ${p.part}`);
    }
    if (byId.has(p.id)) {
      throw new Error(`${p.id}: two pieces have this id`);
    }
    const lift = PART[p.part].lift ?? 0;
    const z = p.z ?? (p.P ?? spec.P) + lift;
    byId.set(p.id, { ...p, cls: clsOf(p.part), z, yaw: p.yaw ?? 0, flatZ: p.flatZ ?? (lift ? z : undefined) });
  }
  return byId;
}

/** A belt or pipe end: "pieceId.PortName" or a literal { x, y, z }. Ids may hold dots; the port is after the last. */
function beltEnd(byId, ref) {
  if (typeof ref !== "string") {
    return { ...ref, piece: null };
  }
  const cut = ref.lastIndexOf(".");
  const piece = byId.get(ref.slice(0, cut));
  if (!piece) {
    throw new Error(`belt end ${ref}: no piece ${ref.slice(0, cut)}`);
  }
  return { ...portOf(piece, ref.slice(cut + 1)), piece };
}

/** A wire end: "pieceId" (its first power connector), "pieceId.Connector", or a literal point. */
function wireEnd(byId, ref) {
  if (typeof ref !== "string") {
    return ref;
  }
  if (byId.has(ref)) {
    return powerOf(byId.get(ref));
  }
  const cut = ref.lastIndexOf(".");
  const piece = byId.get(ref.slice(0, cut));
  if (!piece) {
    throw new Error(`wire end ${ref}: no piece`);
  }
  return powerOf(piece, ref.slice(cut + 1));
}

const angle = (a, b) => Math.abs((((a - b) % 360) + 540) % 360 - 180);

/** How a belt between two ports runs: straight, a turn (with how far along and aside), or wrong. */
function beltShape(a, b) {
  if (a.facing === undefined || b.facing === undefined) {
    return { kind: "points", warn: null };
  }
  const f = [Math.cos((a.facing * Math.PI) / 180), Math.sin((a.facing * Math.PI) / 180)];
  const d = [b.x - a.x, b.y - a.y];
  const along = d[0] * f[0] + d[1] * f[1];
  const side = Math.abs(d[0] * f[1] - d[1] * f[0]);
  const dz = b.z - a.z;
  if (a.dir !== "out" || b.dir !== "in") {
    return { kind: "wrong", warn: `runs ${a.dir} -> ${b.dir}; a belt runs from an output to an input` };
  }
  if (along <= 0.5) {
    return { kind: "backward", warn: `the input is ${r1(along)} m along the output's facing: the belt would double back` };
  }
  if (side < 0.1 && angle(b.facing, a.facing + 180) < 1 && Math.abs(dz) < 0.1) {
    return { kind: `straight ${r1(along)} m`, warn: along < 1 ? "shorter than 1 m" : null };
  }
  const shape = `turn: ${r1(along)} m along, ${r1(side)} m aside${Math.abs(dz) >= 0.1 ? `, ${r1(dz)} m up` : ""}`;
  const tight = along < 4 || (side > 0.1 && side < 2);
  return { kind: shape, warn: tight ? "tight turn: the curve mode refuses these; use a splitter or merger as the corner" : null };
}

function overlaps(byId) {
  const boxes = [...byId.values()].filter((p) => MACHINES.has(p.part)).map((p) => ({ p, b: footprint(p) }));
  const out = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].b;
      const b = boxes[j].b;
      const ox = Math.min(a.x[1], b.x[1]) - Math.max(a.x[0], b.x[0]);
      const oy = Math.min(a.y[1], b.y[1]) - Math.max(a.y[0], b.y[0]);
      const oz = Math.min(a.z[1], b.z[1]) - Math.max(a.z[0], b.z[0]);
      if (ox > 0.1 && oy > 0.1 && oz > 0.1) {
        out.push(`${boxes[i].p.id} and ${boxes[j].p.id} overlap by ${r1(ox)} x ${r1(oy)} m`);
      }
    }
  }
  return out;
}

/**
 * Pieces given no z stand on the pad top, so a pad cell must be under them. Over a cell left out
 * of the pad (around a miner, say) the game refuses them ("Invalid aim location"), and one built
 * before the pad stood sits on the ground below it, where nothing finds it at the pad's height.
 */
function offPad(spec) {
  if (!spec.pads?.length) {
    return [];
  }
  const under = (P, x, y) =>
    spec.pads.some((pd) => (pd.P ?? spec.P) === P && pd.cells.some(([cx, cy]) => Math.abs(x - cx) <= 4.05 && Math.abs(y - cy) <= 4.05));
  const out = [];
  for (const p of spec.pieces ?? []) {
    // A miner stands on its node, whatever the pad does around it.
    if (p.z !== undefined || p.part.startsWith("miner")) {
      continue;
    }
    const P = p.P ?? spec.P;
    if (!under(P, p.x, p.y)) {
      out.push(`${p.id} stands on the pad top at (${r1(p.x)}, ${r1(p.y)}) but no pad cell is under it`);
    } else if (MACHINES.has(p.part)) {
      // The game refuses a machine or box whose edge hangs 1 m off the pad ("Surface is too
      // uneven"); half a metre passes.
      const { x, y } = footprint({ ...p, cls: clsOf(p.part), z: P, yaw: p.yaw ?? 0 });
      const xs = [x[0] + 0.6, x[1] - 0.6];
      const ys = [y[0] + 0.6, y[1] - 0.6];
      const off = xs.flatMap((cx) => ys.map((cy) => [cx, cy])).find(([cx, cy]) => !under(P, cx, cy));
      if (off) {
        out.push(`${p.id} hangs over the pad's edge at (${r1(off[0])}, ${r1(off[1])})`);
      }
    }
  }
  return out;
}

/** Offline: every piece's class known, no machine overlaps, pieces over the pad, every belt's shape, every wire's ends. */
export function plan(spec, log = console.log) {
  const byId = pieces(spec);
  const warnings = [];
  for (const p of byId.values()) {
    if (MACHINES.has(p.part) || p.part === "splitter" || p.part === "merger" || p.part === "pole" || p.part === "light") {
      kind(p.cls);
    }
  }
  warnings.push(...overlaps(byId));
  warnings.push(...offPad(spec));
  for (const b of spec.belts ?? []) {
    const a = beltEnd(byId, b.from);
    const z = beltEnd(byId, b.to);
    const s = beltShape(a, z);
    log(`belt ${b.id.padEnd(16)} (${r1(a.x)},${r1(a.y)},${r1(a.z)}) -> (${r1(z.x)},${r1(z.y)},${r1(z.z)})  ${s.kind}${b.mode ? ` [${b.mode}]` : ""}`);
    if (s.warn) {
      warnings.push(`belt ${b.id}: ${s.warn}`);
    }
  }
  for (const p of spec.pipes ?? []) {
    const a = beltEnd(byId, p.from);
    const z = beltEnd(byId, p.to);
    const m = Math.hypot(z.x - a.x, z.y - a.y, z.z - a.z);
    log(`pipe ${p.id.padEnd(16)} (${r1(a.x)},${r1(a.y)},${r1(a.z)}) -> (${r1(z.x)},${r1(z.y)},${r1(z.z)})  ${r1(m)} m${p.mode ? ` [${p.mode}]` : ""}`);
    if (m > 56) {
      warnings.push(`pipe ${p.id}: over 56 m, the longest the game lays in one piece`);
    }
  }
  for (const w of spec.wires ?? []) {
    const a = wireEnd(byId, w.a);
    const z = wireEnd(byId, w.b);
    log(`wire ${w.id.padEnd(16)} (${r1(a.x)},${r1(a.y)},${r1(a.z)}) -> (${r1(z.x)},${r1(z.y)},${r1(z.z)})  ${r1(Math.hypot(z.x - a.x, z.y - a.y, z.z - a.z))} m`);
  }
  for (const w of warnings) {
    log(`WARN ${w}`);
  }
  log(`plan: ${byId.size} pieces, ${(spec.belts ?? []).length} belts, ${(spec.pipes ?? []).length} pipes, ${(spec.wires ?? []).length} wires, ${warnings.length} warnings`);
  return warnings;
}

const STAGES = ["remove", "pads", "pieces", "belts", "pipes", "wires", "settings"];

/**
 * dry: the game checks every placement and keeps going past refusals, to list them all.
 * build: builds stage by stage and stops at the first refusal. only: a list of stages.
 */
export async function run(spec, { dry = false, only = STAGES, log = console.log } = {}) {
  const byId = pieces(spec);
  const refused = [];
  const attempt = async (label, fn) => {
    try {
      const r = await fn();
      log(`${label.padEnd(30)} ${r.state ?? JSON.stringify(r)}`);
      return r;
    } catch (e) {
      log(`${label.padEnd(30)} REFUSED ${e.message}`);
      refused.push(label);
      if (!dry) {
        throw e;
      }
      return null;
    }
  };
  const before = dry ? null : await inventory();
  try {
    if (only.includes("remove")) {
      for (const r of spec.remove ?? []) {
        await attempt(`remove ${removeId(r)}`, () => dismantle(removeId(r), r.cls, r, { dry }));
      }
    }
    if (only.includes("pads")) {
      for (const p of spec.pads ?? []) {
        await attempt(`pad ${p.id}`, async () => {
          const r = await pad(p.id, p.cells, p.P ?? spec.P, p.t, { dry, force: p.force, yaw: p.yaw });
          if (r.failed.length) {
            throw new Error(`${r.failed.length} cells refused: ${r.failed.join(" | ")}`);
          }
          return { state: `${r.existed} stood, ${r.done} ${dry ? "can go" : "built"}, of ${r.cells}` };
        });
      }
    }
    if (only.includes("pieces")) {
      for (const p of byId.values()) {
        const at = { x: p.x, y: p.y, z: p.z, yaw: p.yaw, flatZ: p.flatZ, force: p.force };
        await attempt(`piece ${p.id}`, () => (PART[p.part].spawn ? spawn(p.id, p.cls, at, { dry }) : place(p.id, p.part, at, { dry })));
      }
    }
    for (const [stage, label, query] of [["belts", "belt", undefined], ["pipes", "pipe", PIPE]]) {
      if (!only.includes(stage)) {
        continue;
      }
      for (const b of spec[stage] ?? []) {
        const a = beltEnd(byId, b.from);
        const z = beltEnd(byId, b.to);
        if (dry) {
          const missing = [];
          for (const end of [a, z]) {
            if (end.piece && !(await findPiece(end.piece.cls, end.piece.x, end.piece.y, end.piece.z))) {
              missing.push(end.piece.id);
            }
          }
          if (missing.length) {
            log(`${`${label} ${b.id}`.padEnd(30)} waits on ${missing.join(", ")}`);
            continue;
          }
        }
        await attempt(`${label} ${b.id}`, () => belt(b.id, a, z, { mode: b.mode, via: b.via, query: b.query ?? query, force: b.force, dry }));
      }
    }
    if (only.includes("wires")) {
      for (const w of spec.wires ?? []) {
        await attempt(`wire ${w.id}`, () => wire(w.id, wireEnd(byId, w.a), wireEnd(byId, w.b), { ra: w.ra, rb: w.rb, dry }));
      }
    }
    if (only.includes("settings") && !dry) {
      for (const p of byId.values()) {
        if (p.recipe || p.alternate) {
          await attempt(`recipe ${p.id}`, async () => ({ state: await setRecipe(p.id, p, p) }));
        }
        if (p.clock !== undefined) {
          await attempt(`clock ${p.id}`, async () => {
            await setClock(p.id, p, p.clock, p.shards);
            return { state: `${p.clock}%${p.shards ? " with shards" : ""}` };
          });
        }
        if (p.segments) {
          await attempt(`segments ${p.id}`, async () => ({ state: `${await setSegments(p.id, p, p.segments)} x 2 m` }));
        }
        if (p.text) {
          await attempt(`sign ${p.id}`, async () => {
            await signText(p.id, p, p.text);
            return { state: p.text };
          });
        }
      }
    }
  } finally {
    if (before) {
      log(`cost to Jeff (inventory diff, noisy while he plays): ${JSON.stringify(diff(before, await inventory()))}`);
    }
  }
  log(`${dry ? "dry" : "build"}: ${refused.length ? `${refused.length} refused: ${refused.join(", ")}` : "nothing refused"}`);
  return refused;
}

/** What stands, what connects, what has power, what runs. Returns the problems found. */
export async function verify(spec, log = console.log) {
  const byId = pieces(spec);
  const problems = [];
  for (const p of spec.pads ?? []) {
    const P = p.P ?? spec.P;
    const zc = P - p.t / 2;
    for (const [x, y] of p.cells) {
      const have = (await call("lightweight_list", { x, y, z: zc, radius_m: 1 })).items ?? [];
      if (!have.some((h) => h.cls === `Build_Foundation_8x${p.t}_01_C` && Math.abs(h.z - zc) < 0.3)) {
        problems.push(`pad ${p.id}: no cell at ${x},${y}`);
      }
    }
  }
  // A removal where the spec builds the same class again (a miner back on its node) is not
  // told apart from the new piece, so it is not checked.
  const near = (r, p) => p.cls === r.cls && Math.hypot(p.x - r.x, p.y - r.y) <= 1.5 && Math.abs(p.z - r.z) <= 1.5;
  for (const r of spec.remove ?? []) {
    if ([...byId.values()].some((p) => near(r, p))) {
      continue;
    }
    if (await findPiece(r.cls, r.x, r.y, r.z, 1.5, 1.5)) {
      problems.push(`remove ${removeId(r)}: still standing`);
    }
  }
  for (const p of byId.values()) {
    if (!(await findPiece(p.cls, p.x, p.y, p.z))) {
      problems.push(`piece ${p.id}: not standing at (${p.x}, ${p.y}, ${p.z})`);
    }
  }
  const report = (allGood) => {
    for (const q of problems) {
      log(`PROBLEM ${q}`);
    }
    log(`verify: ${problems.length ? `${problems.length} problems` : allGood}`);
    return problems;
  };
  // A spec that only takes things down has nothing to connect or power.
  if (!byId.size) {
    return report("everything listed to come down is gone");
  }
  const xs = [...byId.values()].map((p) => p.x);
  const ys = [...byId.values()].map((p) => p.y);
  const zs = [...byId.values()].map((p) => p.z);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  const radius = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy, Math.max(...zs) - cz) + 10;
  // Each machine is asked for its own ports: the game lists a limited number of machines around a point.
  const portLists = new Map();
  const portsOf = async (p) => {
    if (!portLists.has(p.id)) {
      portLists.set(p.id, await ports(p.x, p.y, p.z, 3));
    }
    return portLists.get(p.id);
  };
  for (const b of spec.belts ?? []) {
    const a = beltEnd(byId, b.from);
    const z = beltEnd(byId, b.to);
    // A machine's own port flag is the truth; a splitter or merger end has none, so there the
    // check is that a belt is located at that end or the other.
    const machineEnds = [a, z].filter((end) => end.piece && MACHINES.has(end.piece.part));
    for (const end of machineEnds) {
      // A miner stands where its node lets it, up to a metre off the node's reported height.
      const port = (await portsOf(end.piece)).find((q) => Math.hypot(q.x - end.x, q.y - end.y) < 0.6 && Math.abs(q.z - end.z) < 1.0);
      if (!port?.connected) {
        problems.push(`belt ${b.id}: ${end.piece.id}'s port at (${r1(end.x)}, ${r1(end.y)}) is ${port ? "not connected" : "not found"}`);
      }
    }
    if (machineEnds.length < 2 && !(await lineStanding(a, z, b.query))) {
      problems.push(`belt ${b.id}: no belt at (${r1(a.x)}, ${r1(a.y)}, ${r1(a.z)}) or (${r1(z.x)}, ${r1(z.y)}, ${r1(z.z)})`);
    }
  }
  for (const p of spec.pipes ?? []) {
    const a = beltEnd(byId, p.from);
    const z = beltEnd(byId, p.to);
    if (!(await lineStanding(a, z, PIPE))) {
      problems.push(`pipe ${p.id}: no pipe at (${r1(a.x)}, ${r1(a.y)}, ${r1(a.z)}) or (${r1(z.x)}, ${r1(z.y)}, ${r1(z.z)})`);
    }
  }
  for (const w of spec.wires ?? []) {
    if (!(await wireStanding(wireEnd(byId, w.a), wireEnd(byId, w.b)))) {
      problems.push(`wire ${w.id}: not laid`);
    }
  }
  // Each powered piece is asked about where it stands.
  for (const p of byId.values()) {
    if (POWERED.has(p.part)) {
      const c = (await power(p.x, p.y, 3)).find((k) => Math.hypot(k.x - p.x, k.y - p.y) < 1.5);
      if (!c?.net) {
        problems.push(`power ${p.id}: ${c ? "not on a network" : "not found"}`);
      } else if (c.fuseTriggered) {
        problems.push(`power ${p.id}: its network's fuse has blown`);
      } else if (c.hasPower === false) {
        problems.push(`power ${p.id}: on a network that gives no power`);
      }
    }
  }
  for (const s of await status(cx, cy, cz, radius)) {
    log(s.line);
  }
  return report("all pieces stand, belts connect, machines and lights have power");
}
