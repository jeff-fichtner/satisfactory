// Acting in the live game: each action first looks for what it would make and skips it when it
// is already there, so a build that stopped part-way runs again from the top.
import { call, sleep } from "./live.mjs";

// The parts the outposts use. query: what the build tool matches (proven in fxmas); cls: the
// class it makes; lift: metres above the floor top it stands at; spawn: placed directly
// (the build tool cannot aim it) and charged to Jeff.
export const PART = {
  miner: { query: "Miner Mk.1", cls: "Build_MinerMk1_C" },
  miner2: { query: "Build_MinerMk2_C", cls: "Build_MinerMk2_C" },
  miner3: { query: "Build_MinerMk3_C", cls: "Build_MinerMk3_C" },
  smelter: { query: "Smelter", cls: "Build_SmelterMk1_C" },
  constructor: { query: "Constructor", cls: "Build_ConstructorMk1_C" },
  assembler: { query: "Assembler", cls: "Build_AssemblerMk1_C" },
  manufacturer: { query: "Build_ManufacturerMk1_C", cls: "Build_ManufacturerMk1_C" },
  foundry: { query: "Foundry", cls: "Build_FoundryMk1_C" },
  box: { query: "Storage Container", cls: "Build_StorageContainerMk1_C" },
  // Asked for by class: the display names also match the splitter and merger that stand on a lift.
  splitter: { query: "Build_ConveyorAttachmentSplitter_C", cls: "Build_ConveyorAttachmentSplitter_C", lift: 1 },
  merger: { query: "Build_ConveyorAttachmentMerger_C", cls: "Build_ConveyorAttachmentMerger_C", lift: 1 },
  pole: { query: "PowerPoleMk1", cls: "Build_PowerPoleMk1_C" },
  // Its top connector reaches 300 m, to another tower's; the lower one takes ordinary lines.
  tower: { query: "Build_PowerTower_C", cls: "Build_PowerTower_C" },
  light: { query: "StreetLight", cls: "Build_StreetLight_C" },
  support: { query: "Conveyor Pole", cls: "Build_ConveyorPole_C" },
  coalGenerator: { query: "Build_GeneratorCoal_C", cls: "Build_GeneratorCoal_C" },
  refinery: { query: "Build_OilRefinery_C", cls: "Build_OilRefinery_C" },
  oilPump: { query: "Build_OilPump_C", cls: "Build_OilPump_C" },
  fuelGenerator: { query: "Build_GeneratorFuel_C", cls: "Build_GeneratorFuel_C" },
  pressurizer: { query: "Build_FrackingSmasher_C", cls: "Build_FrackingSmasher_C" },
  wellHead: { query: "Build_FrackingExtractor_C", cls: "Build_FrackingExtractor_C" },
  blender: { query: "Build_Blender_C", cls: "Build_Blender_C" },
  geothermal: { query: "Build_GeneratorGeoThermal_C", cls: "Build_GeneratorGeoThermal_C" },
  powerStorage: { query: "Build_PowerStorageMk1_C", cls: "Build_PowerStorageMk1_C" },
  accelerator: { query: "Build_HadronCollider_C", cls: "Build_HadronCollider_C" },
  converter: { query: "Build_Converter_C", cls: "Build_Converter_C" },
  quantumEncoder: { query: "Build_QuantumEncoder_C", cls: "Build_QuantumEncoder_C" },
  augmenter: { query: "Build_AlienPowerBuilding_C", cls: "Build_AlienPowerBuilding_C" },
  packager: { query: "Build_Packager_C", cls: "Build_Packager_C" },
  reactor: { query: "Build_GeneratorNuclear_C", cls: "Build_GeneratorNuclear_C" },
  waterPump: { query: "Build_WaterPump_C", cls: "Build_WaterPump_C" },
  sink: { query: "Build_ResourceSink_C", cls: "Build_ResourceSink_C" },
  // Stands level with the machines' pipe ports.
  junction: { query: "Build_PipelineJunction_Cross_C", cls: "Build_PipelineJunction_Cross_C", lift: 1.75 },
  burner: { query: "GeneratorBiomass_Automated", cls: "Build_GeneratorBiomass_Automated_C" },
  // Built 2 m tall (one segment); its height is set with `segments` (setSegments).
  ladder: { query: "Ladder", cls: "Build_Ladder_C" },
  railing: { query: "Modern Railing", cls: "Build_Railing_01_C" },
  wall: { query: "Wall_8x4_01", cls: "Build_Wall_8x4_01_C" },
  wall1: { query: "Wall_Orange_8x1_C", cls: "Build_Wall_Orange_8x1_C" },
  doorWall: { query: "Wall_Door_8x4_03", cls: "Build_Wall_Door_8x4_03_C" },
  windowWall: { query: "Wall_Window_8x4_01", cls: "Build_Wall_Window_8x4_01_C" },
  roof: { spawn: "Build_Roof_Orange_01_C" },
  outlet: { spawn: "Build_PowerPoleWallDouble_C" },
  // A power pole stood at its exact point, in rock or mid-air where the build tool cannot aim.
  poleAt: { spawn: "Build_PowerPoleMk1_C" },
  sign2: { spawn: "Build_StandaloneWidgetSign_Small_C" },
  sign3: { spawn: "Build_StandaloneWidgetSign_SmallWide_C" },
  sign4: { spawn: "Build_StandaloneWidgetSign_SmallVeryWide_C" },
};

export const BELT = "Conveyor Belt Mk.1";
export const LIFT = "Conveyor Lift Mk.1";
export const PIPE = "Pipeline Mk.1";

/** The part's class: the build class or the spawned class. */
export const clsOf = (part) => PART[part].cls ?? PART[part].spawn;

const short = (o, n = 300) => JSON.stringify(o).slice(0, n);

/** The placed piece of a class nearest a point, or null when none is within tol metres (xy) and ztol (z). */
export async function findPiece(cls, x, y, z, tol = 0.6, ztol = 1.0) {
  const res = await call("find_buildables", { name: cls, near_x: x, near_y: y, near_z: z, radius_m: Math.max(tol, ztol) + 1, limit: 3 });
  const hit = (res.items ?? []).find((i) => Math.hypot(i.x - x, i.y - y) <= tol && Math.abs(i.z - z) <= ztol);
  return hit ?? null;
}

const BUSY = /Creature|Encroaching|Pawn/;

/**
 * Builds one part through the game's own placement, as a player would. Skips it when the same
 * class already stands there. A creature in the way is waited out (six tries, 4 s apart).
 * Returns { state: "exists" | "dry-ok" | "built", piece } or throws with the game's reason.
 */
export async function place(id, part, { x, y, z, yaw = 0, flatZ, force }, { dry = false } = {}) {
  const def = PART[part];
  const have = await findPiece(def.cls, x, y, z);
  if (have) {
    return { state: "exists", piece: have };
  }
  const args = { query: def.query, x, y, z, yaw };
  if (flatZ !== undefined) {
    args.flat_z = flatZ;
  }
  if (force) {
    args.force = true;
  }
  let res;
  for (let t = 0; t < 6; t++) {
    res = await call("build", dry ? { ...args, dry_run: true } : args);
    if ((dry ? res.valid : res.built) || !BUSY.test(JSON.stringify(res))) {
      break;
    }
    await sleep(4000);
  }
  if (dry) {
    if (!res.valid) {
      throw new Error(`${id}: dry run refused: ${short(res)}`);
    }
    return { state: "dry-ok" };
  }
  if (!res.built) {
    throw new Error(`${id}: not built: ${short(res)}`);
  }
  const got = await findPiece(def.cls, x, y, z, 1.0, 1.5);
  if (!got) {
    throw new Error(`${id}: built but not found within 1 m of (${x}, ${y}, ${z}): ${short(res)}`);
  }
  const off = Math.abs(((got.yaw - yaw) % 360 + 540) % 360 - 180);
  if (off > 1) {
    // The hologram sometimes drops a half turn, mostly on an upper storey; a spawned piece keeps it.
    await dismantle(id, def.cls, { x, y, z });
    return spawn(id, def.cls, { x, y, z: flatZ ?? z, yaw });
  }
  return { state: "built", piece: got };
}

/** Places a class directly (no build-tool aim) and charges its cost to Jeff. Skips it when present. */
export async function spawn(id, cls, { x, y, z, yaw = 0 }, { dry = false } = {}) {
  const have = await findPiece(cls, x, y, z);
  if (have) {
    return { state: "exists", piece: have };
  }
  if (dry) {
    return { state: "will-spawn" };
  }
  const res = await call("spawn_buildable", { query: cls, x, y, z, yaw, charge: true });
  if (!(res.spawned ?? res.ok ?? res.built)) {
    throw new Error(`${id}: spawn refused: ${short(res)}`);
  }
  return { state: "built", piece: await findPiece(cls, x, y, z, 1.0, 1.5) };
}

/**
 * Dismantles a piece the way the build gun does: its cost and contents go to Jeff, the overflow
 * into a crate. Lightweight pieces (foundations, walls, railings) go through their own tool.
 * Done when nothing of that class is left within 1.5 m.
 */
export async function dismantle(id, cls, { x, y, z }, { dry = false } = {}) {
  const have = await findPiece(cls, x, y, z, 1.5, 1.5);
  if (!have) {
    return { state: "gone" };
  }
  if (dry) {
    return { state: "will-remove" };
  }
  const tool = have.lightweight ? "lightweight_remove" : "dismantle";
  const r = await call(tool, { x: have.x, y: have.y, z: have.z, radius_m: have.lightweight ? 0.3 : 1, name: cls });
  for (let t = 0; t < 5; t++) {
    if (!(await findPiece(cls, have.x, have.y, have.z, 0.3, 0.3))) {
      return { state: "removed" };
    }
    await sleep(1000);
  }
  throw new Error(`${id}: still standing after dismantle: ${short(r)}`);
}

/** Foundations under a pad: 8 m cells turned by yaw, thickness t (1, 2 or 4 m), top at P. Skips cells already there. */
export async function pad(id, cells, P, t, { dry = false, force = false, yaw = 0 } = {}) {
  const zc = P - t / 2;
  const cls = `Build_Foundation_8x${t}_01_C`;
  const xs = cells.map((c) => c[0]);
  const ys = cells.map((c) => c[1]);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const radius = Math.hypot(Math.max(...xs) - cx, Math.max(...ys) - cy) + 6;
  const have = (await call("lightweight_list", { x: cx, y: cy, z: zc, radius_m: radius })).items ?? [];
  const missing = cells.filter(([x, y]) => !have.some((h) => h.cls === cls && Math.abs(h.x - x) < 0.3 && Math.abs(h.y - y) < 0.3 && Math.abs(h.z - zc) < 0.3));
  const out = { cells: cells.length, existed: cells.length - missing.length, done: 0, failed: [] };
  for (const [x, y] of missing) {
    const args = { query: `Foundation_8x${t}_01`, x, y, z: zc, flat_z: zc, yaw, ...(force ? { force: true } : {}) };
    let res;
    for (let k = 0; k < 6; k++) {
      res = await call("build", dry ? { ...args, dry_run: true } : args);
      if ((dry ? res.valid : res.built) || !BUSY.test(JSON.stringify(res))) {
        break;
      }
      await sleep(4000);
    }
    if (dry ? res.valid : res.built) {
      out.done++;
    } else {
      out.failed.push(`${x},${y}: ${short(res, 200)}`);
    }
  }
  return out;
}

/**
 * A line of this kind (belt, lift or pipe) located at this point. A belt's location is one of its two
 * ends: its start when built end to end, the far end for a leg built through a support.
 */
async function beltAt(p, kind) {
  const res = await call("logistics_details", { near_x: p.x, near_y: p.y, near_z: p.z, radius_m: 1.5, kind, limit: 6 });
  const line = { pipe: /Pipeline(MK2)?_C$/, belt: /Belt/, lift: /Lift/ }[kind];
  return (res.pieces ?? []).find((b) => line.test(b.class) && Math.hypot(b.at.x - p.x, b.at.y - p.y) < 0.6 && Math.abs(b.at.z - p.z) < 1.2) ?? null;
}

/** The belt, lift or pipe already standing between two points. A lift is located at its start's height, straight over or under its end. */
export async function lineStanding(from, to, query = BELT) {
  const kind = query.startsWith("Pipeline") ? "pipe" : query.includes("Lift") ? "lift" : "belt";
  const ends = kind === "lift" ? [from, to, { ...to, z: from.z }] : [from, to];
  for (const p of ends) {
    const line = await beltAt(p, kind);
    if (line) {
      return line;
    }
  }
  return null;
}

/**
 * Builds a belt, a lift or a pipe (as query says) between two ports or points; ends snap to a connector within 1.5 m.
 * mode "straight" makes right-angle legs, "curve" one smooth bend; each via point ends one leg
 * on a support. force places it through rock, terrain and buildings. Skips it when one
 * is already located at either end.
 */
export async function belt(id, from, to, { mode = "straight", via, query = BELT, force = false, dry = false } = {}) {
  if (await lineStanding(from, to, query)) {
    return { state: "exists" };
  }
  const args = { query, from_x: from.x, from_y: from.y, from_z: from.z, to_x: to.x, to_y: to.y, to_z: to.z, radius_m: 1.5, mode };
  if (via) {
    args.via = via;
  }
  if (force) {
    args.force = true;
  }
  const res = await call("build_line", dry ? { ...args, dry_run: true } : args);
  if (dry) {
    if (!res.valid) {
      throw new Error(`${id}: dry run refused: ${short(res, 400)}`);
    }
    return { state: "dry-ok", lengthM: res.path?.lengthM };
  }
  if (!(res.built ?? res.complete)) {
    throw new Error(`${id}: not built: ${short(res, 400)}`);
  }
  // A start that snapped to no connector stands free on whatever is there: on a pole, the belt
  // that ends on it stays unjoined and nothing flows. An end may stand free on a pole whose next
  // belt is not built yet; an end that snapped to a connector must join it.
  const unjoined = (res.legs ?? [res]).filter((l) => !l.from || l.connectedAfter?.from === false || l.connectedAfter?.to === false);
  if (unjoined.length) {
    throw new Error(`${id}: built but not joined at its start or end (take it down and build it again): ${short(unjoined[0], 400)}`);
  }
  return { state: "built", lengthM: res.path?.lengthM };
}

/**
 * A power line between the connectors nearest two points (within ra and rb metres). The line
 * itself is free in the mod, so one Cable is charged for each line built.
 */
export async function wire(id, a, b, { ra = 2, rb = 2, dry = false } = {}) {
  if (dry) {
    return { state: "will-wire" };
  }
  const res = await call("wire", { x1: a.x, y1: a.y, z1: a.z, x2: b.x, y2: b.y, z2: b.z, r1: ra, r2: rb });
  if (res.built) {
    await charge("Cable", 1);
    return { state: "built" };
  }
  // The game's side answers so whenever both ends share a grid, with or without a wire between them.
  if (res.connected || res.alreadyConnected) {
    return { state: (await wireStanding(a, b)) ? "exists" : "NOT LAID: its ends are on one grid another way" };
  }
  throw new Error(`${id}: not wired: ${short(res)}`);
}

/** Whether a power line hangs between two points: it is located at its middle. */
export async function wireStanding(a, b) {
  return (await findPiece("Build_PowerLine_C", (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, 1.5, 1.5)) !== null;
}

/** Takes items from Jeff's inventory (what a free placement would have cost him). */
export async function charge(item, n) {
  const r = await call("give_item", { item, count: -n });
  if (r.removed !== n) {
    throw new Error(`charge ${n} ${item}: removed ${r.removed} (${short(r)})`);
  }
}

const holder = (at) => (at === "player" ? {} : { storage_x: at[0], storage_y: at[1], storage_z: at[2] });

/**
 * Carries up to `count` (at most 10,000) of an item between holders, each "player" or a storage's
 * [x, y, z]. A full destination takes only part, and give_item then drops the rest, so what did not
 * fit goes back to the source. Returns what left the source and what arrived.
 */
export async function carry(item, count, from, to) {
  const took = (await call("give_item", { item, count: -count, ...holder(from) })).removed ?? 0;
  if (!took) {
    return { took: 0, arrived: 0 };
  }
  const arrived = (await call("give_item", { item, count: took, ...holder(to) })).added ?? 0;
  if (arrived < took) {
    const back = (await call("give_item", { item, count: took - arrived, ...holder(from) })).added ?? 0;
    if (arrived + back < took) {
      throw new Error(`${took - arrived - back} ${item} lost between ${from} and ${to}`);
    }
  }
  return { took, arrived };
}

/** Sets a machine's recipe: by product name (the standard recipe), or an alternate by its name. */
export async function setRecipe(id, at, { recipe, alternate }) {
  const how = alternate ? { recipe: alternate } : { product: recipe };
  const r = await call("set_recipe", { x: at.x, y: at.y, z: at.z + 1, radius_m: 2, ...how });
  if (r.error) {
    throw new Error(`${id}: set_recipe ${alternate ?? recipe}: ${short(r)}`);
  }
  return r.recipe;
}

/** Sets a machine's clock (percent); shards: move Power Shards from Jeff as the game's auto-fill does. */
export async function setClock(id, at, clock, shards = false) {
  const r = await call("set_machine", { x: at.x, y: at.y, z: at.z + 1, radius_m: 2, clock, ...(shards ? { shards_from_player: true } : {}) });
  if (r.error) {
    throw new Error(`${id}: clock ${clock}: ${short(r)}`);
  }
}

/**
 * Sets a ladder's height in 2 m segments (the game allows 1 to 10) and charges Jeff 2 Iron Rod
 * for each segment added, as the build gun would. The build tool places one segment; the game
 * rebuilds the ladder's mesh and climbable height from mNumSegments.
 */
export async function setSegments(id, at, n) {
  const piece = await findPiece("Build_Ladder_C", at.x, at.y, at.z);
  if (!piece) {
    throw new Error(`${id}: no ladder at (${at.x}, ${at.y}, ${at.z})`);
  }
  const height = await call("call_function", { object: piece.object, function: "GetLadderHeight" });
  const have = Math.round(Number(height.outputs.return) / 200);
  if (have === n) {
    return have;
  }
  if (n < have) {
    throw new Error(`${id}: stands ${have} segments, asked ${n}; take it down to shorten it`);
  }
  await charge("Iron Rod", 2 * (n - have));
  await call("set_property", { object: piece.object, property: "mNumSegments", value: String(n) });
  await call("call_function", { object: piece.object, function: "OnRep_NumSegments" });
  return n;
}

/** Writes a label sign's text (first line; the second line cleared). */
export async function signText(id, at, text) {
  const r = await call("set_sign", { x: at.x, y: at.y, z: at.z, radius_m: 1.5, texts: { Name: text, Label: "" } });
  if (r.texts?.Name !== text) {
    throw new Error(`${id}: sign text not set: ${short(r)}`);
  }
}
