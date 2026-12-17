// Puts a session's places on the in-game map, in the style guide's marker system.
// Usage: node tools/live-build/markers.mjs <list.json> [--apply]
// The list names its session, and every write first checks that this session is the one loaded. A marker whose name is
// already on the map is left as it is, so a run can be repeated. Without --apply it only says what it would add.
import { readFileSync } from "node:fs";
import { call, connect } from "./live.mjs";

const STYLE = {
  Outposts: { color: "#FA9549", scale: 1 },
  Ways: { color: "#FFFFFF", scale: 0.8 },
  New: { color: "#3FD0E0", scale: 1.2 },
  Planned: { color: "#8A8A8A", scale: 0.8 },
  Finds: { color: "#B266FF", scale: 0.8 },
  Hazards: { color: "#E03C31", scale: 1 },
};

const [file, mode] = process.argv.slice(2);
if (!file) {
  throw new Error("Give the marker list: node tools/live-build/markers.mjs <list.json> [--apply]");
}
const { session, places } = JSON.parse(readFileSync(file, "utf8"));

async function checkSession() {
  const { currentSession } = await call("game_saves", { limit: 1 });
  if (currentSession !== session) {
    throw new Error(`The loaded session is "${currentSession}", and this list is for "${session}". Nothing more is written.`);
  }
}

await connect();
await checkSession();
const onMap = new Set((await call("list_markers", {})).markers.map((marker) => marker.name));
let added = 0;
for (const [category, name, icon, x, y, z] of places) {
  const style = STYLE[category];
  if (!style) {
    throw new Error(`${name}: no category "${category}" in the style guide.`);
  }
  if (onMap.has(name)) {
    console.log(`on the map already: ${name}`);
    continue;
  }
  if (mode === "--apply") {
    await checkSession();
    await call("set_marker", { x, y, z, name, category, icon, ...style, compass: "off" });
  }
  added += 1;
}
await checkSession();
console.log(`${mode === "--apply" ? "added" : "would add"} ${added} of ${places.length}`);
const counts = {};
for (const marker of (await call("list_markers", {})).markers) {
  counts[marker.category] = (counts[marker.category] ?? 0) + 1;
}
console.log(counts);
