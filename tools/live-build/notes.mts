// Keeps "what's next" in the player's in-game notes (the public notes of the to-do list): the next thing to do toward
// the active milestone and the Space Elevator, with its supplies as needed, held, and still to get or spare; what comes
// after it; and each goal's parts. The moves come from mcp/src/now/moves.ts: what is held, made and unlocked from the
// newest save, what is still owed from the running game. It writes again when the game saves and when the progression
// changes. Text the player wrote in the notes stays: only the block between START and END is replaced.
// Usage, from the repo root: node --env-file=mcp/.env mcp/node_modules/tsx/dist/cli.mjs tools/live-build/notes.mts [--once] [--print]
import { join } from "node:path";
import { loadConfig } from "../../mcp/src/config.js";
import { loadCatalog } from "../../mcp/src/gamedata/catalog.js";
import { nextMoves, type Move, type Supply } from "../../mcp/src/now/moves.js";
import { SaveStore } from "../../mcp/src/save/saves.js";
import { standingOf, type Standing } from "../../mcp/src/start/parts.js";
import { WorldStore } from "../../mcp/src/world/world.js";
import { call, sleep } from "./live.mjs";

const START = "=== WHAT'S NEXT ===";
const END = "===================";
const LOOK_EVERY_MS = 10_000;
/** How many moves after the first the note names. */
const LATER = 4;

interface Progression {
  spaceElevator: { target: string; remainingCost: { item: string; remaining: number }[] };
  /** No activeMilestone when none is picked at the HUB. */
  hub: { activeMilestone?: { name: string; remaining: { item: string; amount: number }[]; paidOff: boolean } };
  research: { ongoing: { name: string; readyToClaim: boolean }[]; unclaimedHardDrives: unknown[] };
  schematicCounts: Record<string, { purchased: number }>;
}

const config = loadConfig();
const catalog = loadCatalog(join(config.install, "CommunityResources", "Docs", "en-US.json"));
const saves = new SaveStore(config.saveDirs);
const world = new WorldStore(config.worldData);

const name = (item: string): string => catalog.displayName(item);
const classes = new Map([...catalog.items.values()].map((i) => [i.displayName, i.className]));

/** The item's class by the name the running game gives it. */
function classOf(item: string): string {
  const found = classes.get(item);
  if (found === undefined) {
    throw new Error(`the game data has no item named ${item}`);
  }
  return found;
}

const spell = (minutes: number): string => (minutes < 90 ? `${String(minutes)} min` : `${String(Math.round(minutes / 60))} h`);
const supply = ({ item, needed, held }: Supply): string =>
  `- ${String(needed)} ${name(item)}: have ${String(held)}, ${held < needed ? `get ${String(needed - held)}` : `${String(held - needed)} spare`}`;

/** A move in full, its supplies a line each. */
function inFull(move: Move): string[] {
  switch (move.kind) {
    case "bring":
      return [`BRING ${String(move.amount)} ${name(move.item)}`, "You have all of them."];
    case "automate":
      return [
        `AUTOMATE ${name(move.item)}`,
        `Build a ${name(move.machine)}:`,
        ...move.build.map(supply),
        "Then feed it, in all:",
        ...move.feed.map(supply),
      ];
    case "speed up":
      return [
        `SPEED UP ${name(move.item)}`,
        `${String(Math.round(move.perMin * 10) / 10)}/min takes ${spell(move.minutes)}. Build one more ${name(move.machine)}:`,
        ...move.build.map(supply),
      ];
    case "craft":
      return [`CRAFT ${String(move.amount)} ${name(move.item)} at the craft bench:`, ...move.feed.map(supply)];
    case "mine":
      return [`MINE ${name(move.item)}: ${String(move.amount)} more`];
    case "unlock":
      return [`UNLOCK a recipe for ${name(move.item)}`];
  }
}

const inShort = (move: Move): string => {
  const [first = ""] = inFull(move);
  return move.kind === "speed up" ? `- ${first} (${spell(move.minutes)} to go)` : `- ${first}`;
};

/** What the milestone and the Space Elevator still ask for, by item class. */
interface Goal { name: string; owed: { item: string; amount: number }[] }

/** The note: what wants a click now, the next move in full, the moves after it by title, and each goal's parts as have/need. */
function note(goals: Goal[], standing: Standing, live: Progression): string {
  const lines: string[] = [];
  const active = live.hub.activeMilestone;
  for (const r of live.research.ongoing.filter((o) => o.readyToClaim)) {
    lines.push(`! Claim ${r.name} at the MAM`);
  }
  if (live.research.unclaimedHardDrives.length > 0) {
    lines.push(`! Pick a recipe from ${String(live.research.unclaimedHardDrives.length)} hard drive(s)`);
  }
  if (active === undefined) {
    lines.push("! Pick the next milestone at the HUB");
  } else if (active.paidOff) {
    lines.push(`! ${active.name} is paid: launch the ship`);
  }
  const [first, ...rest] = nextMoves(goals.flatMap((g) => g.owed), standing, catalog);
  lines.push(...(first === undefined ? ["Every part is made or on its way within the hour."] : inFull(first)));
  if (rest.length > 0) {
    lines.push("AFTER THAT:", ...rest.slice(0, LATER).map(inShort));
  }
  for (const { name: goal, owed } of goals) {
    lines.push(`${goal} (have/need):`, ...owed.map((o) => `- ${name(o.item)} ${String(standing.held.get(o.item) ?? 0)}/${String(o.amount)}`));
  }
  return [START, ...lines, END].join("\n");
}

/** The active milestone and the Space Elevator's phase, with what each still asks for. */
function goalsOf({ hub, spaceElevator }: Progression): Goal[] {
  const active = hub.activeMilestone;
  return [
    ...(active === undefined ? [] : [{ name: active.name, owed: active.remaining.map((p) => ({ item: classOf(p.item), amount: p.amount })) }]),
    { name: "Space Elevator", owed: spaceElevator.remainingCost.map((c) => ({ item: classOf(c.item), amount: c.remaining })) },
  ]
    .map((g) => ({ ...g, owed: g.owed.filter((o) => o.amount > 0) }))
    .filter((g) => g.owed.length > 0);
}

/** The notes with our block put in place of the last one, or above what the player wrote. */
function merged(text: string, block: string): string {
  const start = text.indexOf(START);
  const end = text.indexOf(END, start + START.length);
  if (start < 0 || end < 0) {
    return text === "" ? block : `${block}\n\n${text}`;
  }
  return text.slice(0, start) + block + text.slice(end + END.length);
}

async function playerState(): Promise<string> {
  const { objects } = await call("find_objects", { class: "BP_PlayerState_C", limit: 1 });
  if (objects.length === 0) {
    throw new Error("no player is in the game");
  }
  return objects[0].object;
}

async function write(block: string): Promise<boolean> {
  const object = await playerState();
  const text: string = (await call("call_function", { object, function: "GetPublicTodoList" })).outputs.return;
  const next = merged(text, block);
  if (next === text) {
    return false;
  }
  const by = (await call("call_function", { object, function: "GetPublicTodoListLastEditedBy" })).outputs.return;
  await call("call_function", { object, function: "SetPublicTodoList", args: { newTodoList: next, lastEditedBy: by } });
  return true;
}

const once = process.argv.includes("--once");
const print = process.argv.includes("--print");
let shown = "";
do {
  const live: Progression = await call("progression", {});
  const ref = saves.choose("latest");
  const state = JSON.stringify([ref.path, ref.saveTime, live.hub.activeMilestone, live.spaceElevator, live.research, live.schematicCounts]);
  if (state !== shown) {
    const { save } = await saves.load(ref);
    const block = note(goalsOf(live), standingOf(save, catalog, world.forBuild(ref.buildVersion)), live);
    if (print) {
      console.log(block);
    } else {
      console.log(new Date().toLocaleTimeString(), (await write(block)) ? "notes updated" : "no change");
    }
    shown = state;
  }
  if (!once) {
    await sleep(LOOK_EVERY_MS);
  }
} while (!once);
