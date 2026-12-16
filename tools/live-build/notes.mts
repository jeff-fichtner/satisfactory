// Keeps the player's to-do panel on the one thing to do now, toward the active milestone and the Space Elevator. The
// private notes name the task, why it is next and what follows; the to-do list gets what that task builds or crafts, so
// the game itself counts its parts (it counts what the player carries and the Dimensional Depot, not boxes). The moves
// come from mcp/src/now/moves.ts: what is held, made and unlocked from the newest save, what is still owed from the
// running game. Both change together when the task does. The player's own text and pins stay: only the block between
// START and END is replaced, and only the pin kept in PINNED is taken off the list.
// Usage, from the repo root: node --env-file=mcp/.env mcp/node_modules/tsx/dist/cli.mjs tools/live-build/notes.mts [--once] [--print]
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadConfig } from "../../mcp/src/config.js";
import { loadCatalog } from "../../mcp/src/gamedata/catalog.js";
import { nextMoves, type Move } from "../../mcp/src/now/moves.js";
import { SaveStore } from "../../mcp/src/save/saves.js";
import { standingOf } from "../../mcp/src/start/parts.js";
import { WorldStore } from "../../mcp/src/world/world.js";
import { call, sleep } from "./live.mjs";

const START = "NOW: ";
const END = "- - - - -";
const LOOK_EVERY_MS = 10_000;
/** The pin this script put on the to-do list, kept through a restart so that it is known from the player's. */
const PINNED = new URL(".pinned.json", import.meta.url);
/** How many tasks after the first the note names. The panel has room for six lines of note over a list of five parts. */
const LATER = 2;

interface Progression {
  spaceElevator: { target: string; remainingCost: { item: string; remaining: number }[] };
  /** No activeMilestone when none is picked at the HUB. */
  hub: { activeMilestone?: { name: string; remaining: { item: string; amount: number }[]; paidOff: boolean } };
  research: { ongoing: { name: string; readyToClaim: boolean }[]; unclaimedHardDrives: unknown[] };
  schematicCounts: Record<string, { purchased: number; total: number }>;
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

/** What the milestone and the Space Elevator still ask for, by item class. */
interface Goal { name: string; owed: { item: string; amount: number }[] }

/** A recipe on the to-do list, how many times. */
interface Pin { recipe: string; amount: number }

/** One thing to do: what it is, in a few words, why, and what to put on the to-do list for it. */
interface Task { title: string; why: string; list?: Pin }

/** What takes only a click at the Space Elevator, the HUB or the MAM. */
function clicks({ spaceElevator, hub, research, schematicCounts }: Progression, completed: boolean): Task[] {
  const active = hub.activeMilestone;
  const { purchased, total } = schematicCounts.milestone!;
  // The last phase asks for no parts: it is the launch that ends the story.
  const last = spaceElevator.remainingCost.length === 0;
  const paid = spaceElevator.remainingCost.every((c) => c.remaining === 0);
  return [
    ...(last && !completed ? [{ title: "launch at the Space Elevator's console", why: "Every part is sent. It plays the ending." }] : []),
    ...(paid && !last ? [{ title: "send the Space Elevator", why: `${spaceElevator.target} is paid.` }] : []),
    ...(active?.paidOff === true ? [{ title: "launch the ship at the HUB", why: `${active.name} is paid.` }] : []),
    ...(active === undefined && purchased < total ? [{ title: "pick a milestone at the HUB", why: "None is picked." }] : []),
    ...research.ongoing.filter((r) => r.readyToClaim).map((r) => ({ title: `claim ${r.name} at the MAM`, why: "The research is done." })),
    ...(research.unclaimedHardDrives.length > 0 ? [{ title: "pick a hard drive recipe at the MAM", why: "One is waiting." }] : []),
  ];
}

/** The recipe that builds one of the machine. */
function building(machine: string): Pin {
  const recipe = catalog.buildings.get(machine)?.buildRecipe;
  if (recipe === undefined || recipe === null) {
    throw new Error(`no recipe builds ${machine}`);
  }
  return { recipe, amount: 1 };
}

/** The move as a task for the goal that asks for its part. */
function taskOf(move: Move, goals: Goal[]): Task {
  const goal = goals.find((g) => g.owed.some((o) => o.item === move.wanted))?.name ?? "";
  const item = name(move.item);
  const use = move.item === move.wanted ? `For ${goal}` : `For ${name(move.wanted)}, for ${goal}`;
  switch (move.kind) {
    case "bring":
      return { title: `deliver ${item}`, why: `${use}: you have it all.` };
    case "automate":
      return { title: `automate ${item}`, why: `${use}: nothing makes it yet.`, list: building(move.machine) };
    case "speed up":
      return { title: `speed up ${item}`, why: `${use}: the slowest part. Add a machine.`, list: building(move.machine) };
    case "craft":
      return { title: `craft ${item} at the bench`, why: `${use}: nothing makes it yet.`, list: { recipe: move.recipe, amount: move.crafts } };
    case "mine":
      return { title: `mine ${item}`, why: `${use}: nothing mines it yet.` };
    case "unlock":
      return { title: `unlock a recipe for ${item}`, why: `${use}: no recipe you have makes it.` };
  }
}

/** The note: the task at hand, why, and the titles of the next ones. */
function note([now, ...later]: Task[]): string {
  const lines = now === undefined ? [`${START}nothing`, "Every part is made or on its way."] : [START + now.title, now.why];
  if (later.length > 0) {
    lines.push(`NEXT: ${later.slice(0, LATER).map((t) => t.title).join("; ")}`);
  }
  return [...lines, END].join("\n");
}

/** The active milestone and the Space Elevator's phase, with what each still asks for. */
function goalsOf({ hub, spaceElevator }: Progression): Goal[] {
  const active = hub.activeMilestone;
  return [
    ...(active === undefined ? [] : [{ name: active.name, owed: active.remaining.map((p) => ({ item: classOf(p.item), amount: p.amount })) }]),
    { name: "the Space Elevator", owed: spaceElevator.remainingCost.map((c) => ({ item: classOf(c.item), amount: c.remaining })) },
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

/** True once the Space Elevator's last launch has been made. */
async function gameCompleted(): Promise<boolean> {
  const { objects } = await call("find_objects", { class: "GamePhaseManager", limit: 1 });
  if (objects.length === 0) {
    throw new Error("the game has no phase manager");
  }
  return (await call("call_function", { object: objects[0].object, function: "GetGameIsCompleted" })).outputs.return === "True";
}

async function playerState(): Promise<string> {
  const { objects } = await call("find_objects", { class: "BP_PlayerState_C", limit: 1 });
  if (objects.length === 0) {
    throw new Error("no player is in the game");
  }
  return objects[0].object;
}

/** Puts the block in the private notes and redraws them: the game draws a note again only when its player edits it. */
async function writeNote(object: string, block: string): Promise<void> {
  const text: string = (await call("call_function", { object, function: "GetPrivateTodoList" })).outputs.return;
  await call("call_function", { object, function: "SetPrivateTodoList", args: { newTodoList: merged(text, block) } });
  const { objects } = await call("find_objects", { class: "Widget_ShoppingList_C", limit: 1, include_non_actors: true });
  if (objects.length === 0) {
    throw new Error("the to-do panel is not on the screen");
  }
  for (const redraw of ["UpdatePrivateNotes", "UpdateContentVisibility"]) {
    await call("call_function", { object: objects[0].object, function: redraw });
  }
}

/** How many of a recipe the to-do list asks for, and the entry that holds it; no entry when there is none. */
async function pinned(list: string, recipe: string): Promise<{ inClass: string; amount: number; entry?: string }> {
  const path = catalog.recipes.get(recipe)?.path;
  if (path === undefined) {
    throw new Error(`the game data has no recipe ${recipe}`);
  }
  const inClass = `/Script/Engine.BlueprintGeneratedClass'${path}'`;
  const found = (await call("call_function", { object: list, function: "GetShoppingListObjectFromClass", args: { ObjectClass: inClass } })).outputs;
  const entry: string | undefined = /'(.+)'/.exec(found.return)?.[1];
  if (entry === undefined) {
    return { inClass, amount: 0 };
  }
  return { inClass, entry, amount: Number((await call("call_function", { object: entry, function: "GetAmount" })).outputs.return) };
}

async function setPin(list: string, recipe: string, totalAmount: number): Promise<void> {
  const { inClass, entry } = await pinned(list, recipe);
  if (entry !== undefined) {
    await call("call_function", { object: entry, function: "SetAmount", args: { totalAmount } });
  } else if (totalAmount > 0) {
    await call("call_function", { object: list, function: "Server_SetNumForClassInShoppingList", args: { inClass, totalAmount } });
    // The list's entries on screen are made from the saved ones here; setting the amount alone shows nothing.
    await call("call_function", { object: list, function: "OnRep_ShoppingListClassEntries" });
  }
}

/** Swaps this script's pin on the to-do list for the wanted one, or for none, on top of what the player pinned. */
async function writeList(player: string, wanted: Pin | undefined): Promise<void> {
  const list = `${player}.ShoppingListComponent`;
  if (existsSync(PINNED)) {
    const mine: Pin & { players: number } = JSON.parse(readFileSync(PINNED, "utf8"));
    if (mine.recipe === wanted?.recipe && mine.amount === wanted.amount) {
      return;
    }
    // Building or crafting it takes it off the list, and that comes out of this pin before the player's.
    const { amount } = await pinned(list, mine.recipe);
    await setPin(list, mine.recipe, Math.max(amount - mine.amount, Math.min(amount, mine.players)));
    rmSync(PINNED);
  }
  if (wanted !== undefined) {
    const { amount: players } = await pinned(list, wanted.recipe);
    writeFileSync(PINNED, JSON.stringify({ ...wanted, players }));
    await setPin(list, wanted.recipe, players + wanted.amount);
  }
}

const once = process.argv.includes("--once");
const print = process.argv.includes("--print");
let shown = "";
let written = "";
do {
  const live: Progression = await call("progression", {});
  const ref = saves.choose("latest");
  const completed = await gameCompleted();
  const state = JSON.stringify([completed, ref.path, ref.saveTime, live.hub.activeMilestone, live.spaceElevator, live.research, live.schematicCounts]);
  if (state !== shown) {
    const { save } = await saves.load(ref);
    const goals = goalsOf(live);
    const moves = nextMoves(goals.flatMap((g) => g.owed), standingOf(save, catalog, world.forBuild(ref.buildVersion)), catalog);
    const tasks = [...clicks(live, completed), ...moves.map((m) => taskOf(m, goals))];
    const block = note(tasks);
    if (print) {
      console.log(block, tasks[0]?.list ?? "");
    } else if (block !== written) {
      const player = await playerState();
      await writeNote(player, block);
      await writeList(player, tasks[0]?.list);
      console.log(new Date().toLocaleTimeString(), tasks[0]?.title ?? "nothing to do");
      written = block;
    }
    shown = state;
  }
  if (!once) {
    await sleep(LOOK_EVERY_MS);
  }
} while (!once);
