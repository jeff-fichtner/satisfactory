// Reading the game back: Jeff's inventory (for the ledger), machines, power and pictures.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { call } from "./live.mjs";

/** Jeff's inventory as { item: count }. */
export async function inventory() {
  const r = await call("get_player_inventory", {});
  const t = {};
  for (const i of r.items) {
    t[i.item] = (t[i.item] ?? 0) + i.count;
  }
  return t;
}

/** What changed between two inventories: { item: +n | -n }. */
export function diff(a, b) {
  const o = {};
  for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const d = (b[k] ?? 0) - (a[k] ?? 0);
    if (d) {
      o[k] = d;
    }
  }
  return o;
}

/** What a build cost Jeff, from his inventory before and after. Noisy while he plays. */
export async function ledger(work) {
  const before = await inventory();
  await work();
  return diff(before, await inventory());
}

const items = (inv) => (inv?.items ?? []).map((i) => `${i.item}×${i.amount}`).join(",") || "-";

/** One line per machine near a point: running or idle, productivity, clock, input and output. */
export async function status(x, y, z, radius = 40) {
  const m = await call("machine_details", { near_x: x, near_y: y, near_z: z, radius_m: radius, limit: 40 });
  return (m.machines ?? []).map((k) => ({
    at: k.at,
    cls: k.class,
    recipe: k.recipe ?? null,
    producing: k.producing,
    productivity: k.productivity,
    clock: k.clock?.currentPct,
    pending: k.clock?.pendingPct,
    line: `${(k.recipe ?? k.class).padEnd(28)} (${Math.round(k.at.x)},${Math.round(k.at.y)}) ${k.producing ? "RUN " : "idle"} ${(100 * (k.productivity ?? 0)).toFixed(0).padStart(3)}% clk ${k.clock?.currentPct?.toFixed(1)}→${k.clock?.pendingPct?.toFixed(1)} in[${items(k.input)}] out[${items(k.output)}]`,
  }));
}

/** Every machine port near a point with its connected flag: [{ x, y, z, dir, connected, cls }]. */
export async function ports(x, y, z, radius = 40) {
  const m = await call("get_machine_status", { near_x: x, near_y: y, near_z: z, radius_m: radius, limit: 60 });
  const out = [];
  for (const k of m.machines ?? []) {
    for (const c of k.connections ?? []) {
      out.push({ x: c.cx, y: c.cy, z: c.cz, dir: c.dir, connected: c.connected, carries: c.carries, cls: k.class });
    }
  }
  return out;
}

/** Power consumers near a point: on a network or not. */
export async function power(x, y, radius = 40) {
  const r = await call("power_check", { near_x: x, near_y: y, radius_m: radius });
  return r.powerConsumers ?? [];
}

const pictures = path.join(os.tmpdir(), "live-build-pictures");

/**
 * A picture from a camera that does not move Jeff, taken twice because the first often lags a
 * fresh build. Returns the file path. At night use exposure 2-6. The view tool moves the camera
 * in front of anything between it and a look_x target unless clear_line is false: wide shots
 * over a site want false.
 */
export async function look(name, { x, y, z, yaw, pitch, fov = 90, exposure = 0, look_x, look_y, look_z, clear_line = true }) {
  fs.mkdirSync(pictures, { recursive: true });
  const args = { x, y, z, fov, width: 1600, height: 900, exposure_bias: exposure, frames: 12, clear_line };
  if (look_x !== undefined) {
    Object.assign(args, { look_x, look_y, look_z });
  } else {
    Object.assign(args, { yaw, pitch });
  }
  await call("view", args);
  const r = await call("view", args);
  if (!r.path) {
    throw new Error(`view ${name}: ${JSON.stringify(r).slice(0, 300)}`);
  }
  const out = path.join(pictures, `${name}.png`);
  fs.copyFileSync(r.path, out);
  return out;
}
