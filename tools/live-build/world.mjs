// The installed game's buildables: belt and pipe ports, power connectors and clearance boxes, from the
// world file tools/world-data extracted for the installed build. Positions here are metres in a
// piece's own frame (input side toward -y) and are turned into world positions by yaw.
//
// Settings: SATISFACTORY_INSTALL and SATISFACTORY_WORLD_DATA, from the environment or from the
// MCP server's settings file (mcp/.env), which holds the same two values.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const mcpEnv = path.resolve(here, "../../mcp/.env");

function setting(name) {
  if (process.env[name]) {
    return process.env[name];
  }
  if (fs.existsSync(mcpEnv)) {
    const line = fs
      .readFileSync(mcpEnv, "utf8")
      .split(/\r?\n/)
      .find((l) => l.startsWith(`${name}=`));
    const value = line?.slice(name.length + 1).trim();
    if (value) {
      return value;
    }
  }
  throw new Error(`${name} is not set (environment or ${mcpEnv})`);
}

function installedBuild() {
  const folder = path.join(setting("SATISFACTORY_INSTALL"), "Engine", "Binaries", "Win64");
  const files = fs.existsSync(folder) ? fs.readdirSync(folder).filter((f) => f.endsWith("-Win64-Shipping.version")) : [];
  if (files.length !== 1) {
    throw new Error(`expected one *-Win64-Shipping.version in ${folder}, found ${files.length}`);
  }
  const v = JSON.parse(fs.readFileSync(path.join(folder, files[0]), "utf8"));
  if (!v.Changelist) {
    throw new Error(`${files[0]} has no Changelist`);
  }
  return v.Changelist;
}

let byClass = null;

function load() {
  if (byClass) {
    return byClass;
  }
  const build = installedBuild();
  const file = path.join(setting("SATISFACTORY_WORLD_DATA"), `world-${build}.json`);
  if (!fs.existsSync(file)) {
    throw new Error(`no world file for the installed build ${build} (${file}); extract it with tools/world-data`);
  }
  const world = JSON.parse(fs.readFileSync(file, "utf8"));
  byClass = new Map();
  for (const b of world.buildables) {
    const ports = {};
    const power = [];
    for (const c of b.components) {
      if (!c.position) {
        continue;
      }
      const at = [c.position.x / 100, c.position.y / 100, c.position.z / 100];
      if (c.kind === "port" || c.kind === "pipe") {
        ports[c.name] = { at, yaw: c.yaw, dir: c.direction };
      } else if (c.kind === "power") {
        power.push({ name: c.name, at });
      }
    }
    const clearance = (b.clearance ?? []).map((k) => ({
      kind: k.kind,
      min: [k.min.x / 100, k.min.y / 100, k.min.z / 100],
      max: [k.max.x / 100, k.max.y / 100, k.max.z / 100],
    }));
    byClass.set(b.className, { ports, power, clearance });
  }
  // The world file leaves out what a Mk.3 miner inherits: its ports are the Mk.2's, and its body is the same size.
  const { ports, power } = byClass.get("Build_MinerMk2_C");
  Object.assign(byClass.get("Build_MinerMk3_C"), { ports, power });
  return byClass;
}

/** Ports, power connectors and clearance of a buildable class, or an error naming it. */
export function kind(cls) {
  const k = load().get(cls);
  if (!k) {
    throw new Error(`${cls} is not in the world file`);
  }
  return k;
}

const rad = (deg) => (deg * Math.PI) / 180;

/** A local offset turned by yaw: (lx, ly) -> (lx cos - ly sin, lx sin + ly cos). */
export function turn([lx, ly], yaw) {
  const c = Math.cos(rad(yaw));
  const s = Math.sin(rad(yaw));
  return [lx * c - ly * s, lx * s + ly * c];
}

const r2 = (v) => Math.round(v * 100) / 100;

/** A point in a piece's frame, in world metres. piece: {x, y, z, yaw}. */
export function toWorld([lx, ly, lz], piece) {
  const [dx, dy] = turn([lx, ly], piece.yaw ?? 0);
  return { x: r2(piece.x + dx), y: r2(piece.y + dy), z: r2(piece.z + lz) };
}

/** A belt or pipe port of a placed piece, in world metres, with the way it faces and, for a belt, whether it takes or gives. */
export function portOf(piece, name) {
  const p = kind(piece.cls).ports[name];
  if (!p) {
    throw new Error(`${piece.cls} has no port ${name}; it has ${Object.keys(kind(piece.cls).ports).join(", ")}`);
  }
  return { ...toWorld(p.at, piece), facing: (((p.yaw + (piece.yaw ?? 0)) % 360) + 540) % 360 - 180, dir: p.dir };
}

/** A power connector of a placed piece, in world metres (the first one unless named). */
export function powerOf(piece, name) {
  const list = kind(piece.cls).power;
  const p = name ? list.find((c) => c.name === name) : list[0];
  if (!p) {
    throw new Error(`${piece.cls} has no power connector${name ? ` ${name}` : ""}`);
  }
  return toWorld(p.at, piece);
}

/** The world box (x, y and z ranges) of a placed piece's solid clearance, for overlap checks. */
export function footprint(piece) {
  const solid = kind(piece.cls).clearance.filter((c) => c.kind === "solid");
  const xs = [];
  const ys = [];
  for (const c of solid) {
    for (const lx of [c.min[0], c.max[0]]) {
      for (const ly of [c.min[1], c.max[1]]) {
        const w = toWorld([lx, ly, 0], piece);
        xs.push(w.x);
        ys.push(w.y);
      }
    }
  }
  const z = [piece.z + Math.min(...solid.map((c) => c.min[2])), piece.z + Math.max(...solid.map((c) => c.max[2]))];
  return { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)], z };
}
