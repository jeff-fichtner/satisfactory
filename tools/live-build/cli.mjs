// Command line for building through the live mod. Usage is in RUNBOOK.md, "Commands".
import path from "node:path";
import { pathToFileURL } from "node:url";
import { call, listTools, sleep } from "./live.mjs";
import { plan, run, verify } from "./layout.mjs";
import { status, look, inventory } from "./check.mjs";
import { carry } from "./act.mjs";

const [cmd, ...args] = process.argv.slice(2);
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const plain = args.filter((a) => !a.startsWith("--"));

async function loadSpec(file) {
  if (!file) {
    throw new Error("give the layout spec file");
  }
  return (await import(pathToFileURL(path.resolve(file)).href)).default;
}

const commands = {
  async plan() {
    const warnings = plan(await loadSpec(plain[0]));
    process.exitCode = warnings.length ? 1 : 0;
  },
  async dry() {
    const refused = await run(await loadSpec(plain[0]), { dry: true, only: flag("only")?.split(",") });
    process.exitCode = refused.length ? 1 : 0;
  },
  async build() {
    const refused = await run(await loadSpec(plain[0]), { only: flag("only")?.split(",") });
    process.exitCode = refused.length ? 1 : 0;
  },
  async verify() {
    const problems = await verify(await loadSpec(plain[0]));
    process.exitCode = problems.length ? 1 : 0;
  },
  async status() {
    const [x, y, z, r = 40] = plain.map(Number);
    for (const s of await status(x, y, z, r)) {
      console.log(s.line);
    }
  },
  // look <name> x y z yaw pitch [fov] [exposure], or look <name> '{"x":..,"look_x":..,...}'
  async look() {
    const [name, x, y, z, yaw, pitch, fov = 90, exposure = 0] = plain;
    const view = x?.startsWith("{") ? JSON.parse(x) : { x: +x, y: +y, z: +z, yaw: +yaw, pitch: +pitch, fov: +fov, exposure: +exposure };
    const known = ["x", "y", "z", "yaw", "pitch", "fov", "exposure", "look_x", "look_y", "look_z", "clear_line"];
    for (const [k, v] of Object.entries(view)) {
      if (!known.includes(k)) {
        throw new Error(`look: no setting ${k}; the settings are ${known.join(", ")}`);
      }
      if (k !== "clear_line" && (typeof v !== "number" || Number.isNaN(v))) {
        throw new Error(`look: ${k} is not a number`);
      }
    }
    console.log(await look(name, view));
  },
  async call() {
    console.log(JSON.stringify(await call(plain[0], plain[1] ? JSON.parse(plain[1]) : {}), null, 1));
  },
  async tools() {
    for (const t of await listTools()) {
      if (!plain[0] || t.name.includes(plain[0])) {
        console.log(`${t.name} ${JSON.stringify(t.inputSchema?.properties ?? {})}\n   ${t.description}`);
      }
    }
  },
  // probe x0 x1 y0 y1 [step]: ground (or building) height on a grid, rows by y, columns by x.
  async probe() {
    const [x0, x1, y0, y1, step = 8] = plain.map(Number);
    const xs = [];
    for (let x = x0; x <= x1; x += step) {
      xs.push(x);
    }
    console.log(`${"y / x".padStart(7)}${xs.map((x) => String(x).padStart(7)).join("")}`);
    for (let y = y0; y <= y1; y += step) {
      const row = [];
      for (const x of xs) {
        row.push((await call("get_ground_z", { x, y })).groundZ_m);
      }
      console.log(`${String(y).padStart(7)}${row.map((z) => (z === null ? "-" : z.toFixed(1)).padStart(7)).join("")}`);
    }
  },
  async inventory() {
    console.log(JSON.stringify(await inventory()));
  },
  // move <item> <count | all> <from: player | x,y,z> <to: player | x,y,z>: takes first, then
  // gives what it took, and puts back whatever the destination could not take. A source holding
  // less than count moves what it holds and says so.
  async move() {
    const [item, n, from, to] = plain;
    const [source, destination] = [from, to].map((s) => (s === "player" ? s : s.split(",").map(Number)));
    const count = n === "all" ? Infinity : Number(n);
    let moved = 0;
    // give_item moves at most 10,000 a call.
    while (moved < count) {
      const { took, arrived } = await carry(item, Math.min(count - moved, 10000), source, destination);
      moved += arrived;
      if (arrived < took) {
        throw new Error(`moved ${moved}; the destination took ${arrived} of ${took}, the rest is back at ${from}`);
      }
      if (took < 10000) {
        break;
      }
    }
    if (!moved) {
      throw new Error(`no ${item} at ${from}`);
    }
    const short = n !== "all" && moved < count ? ` (the source held only ${moved} of ${count})` : "";
    console.log(`${item} ${moved}: ${from} -> ${to}${short}`);
  },
  // craft <product> <n> '{"Ingredient": perUnit}': a bench craft, the ingredients taken from Jeff.
  async craft() {
    const [product, n, recipeJson] = plain;
    const count = Number(n);
    const recipe = JSON.parse(recipeJson);
    const have = await inventory();
    for (const [item, per] of Object.entries(recipe)) {
      if ((have[item] ?? 0) < per * count) {
        throw new Error(`short of ${item}: need ${per * count}, have ${have[item] ?? 0}`);
      }
    }
    for (const [item, per] of Object.entries(recipe)) {
      const r = await call("give_item", { item, count: -per * count });
      if (r.removed !== per * count) {
        throw new Error(`took ${r.removed} of ${per * count} ${item}`);
      }
    }
    const g = await call("give_item", { item: product, count });
    console.log(`crafted ${count} ${product}${g.added === count ? "" : ` (GIVEN ONLY ${g.added})`}`);
  },
  // blip: the attention sound in the game, three codex blips.
  async blip() {
    for (let i = 0; i < 3; i++) {
      const r = await call("play_sound", { sound: "Play_UI_CodexMessage_Blip" });
      if (r.error) {
        throw new Error(JSON.stringify(r));
      }
      if (i < 2) {
        await sleep(600);
      }
    }
  },
};

if (!commands[cmd]) {
  console.log(`commands: ${Object.keys(commands).join(", ")}`);
  process.exitCode = 2;
} else {
  await commands[cmd]();
}
