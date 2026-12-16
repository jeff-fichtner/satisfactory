// The playthrough audit's log (artifacts/fxmas-playthrough/entries.json).
//   node audit.mjs add '<entry json>'     appends a step numbered after the last one
//   node audit.mjs status '<figures json>' replaces the figures at the top of the page
// A shot's src names a picture in img/ ("img/005-steel.jpg").
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(here, "../../artifacts/fxmas-playthrough/entries.json");
const [cmd, json] = process.argv.slice(2);
if (!json) {
  throw new Error("usage: audit.mjs add|status '<json>'");
}
const data = JSON.parse(fs.readFileSync(file, "utf8"));
const value = JSON.parse(json);
if (cmd === "add") {
  for (const s of value.shots ?? []) {
    if (!fs.existsSync(path.resolve(path.dirname(file), s.src))) {
      throw new Error(`no picture at ${s.src}`);
    }
  }
  const n = (data.entries.at(-1)?.n ?? 0) + 1;
  data.entries.push({ n, ...value });
  console.log(`step ${n} added`);
} else if (cmd === "status") {
  data.status = value;
  console.log("figures replaced");
} else {
  throw new Error(`no command ${cmd}; the commands are add, status`);
}
fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
