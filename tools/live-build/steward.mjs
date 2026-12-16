// Pays the Space Elevator and the HUB's milestones as parts are made. Each round it fetches what
// the elevator's phase and the active milestone still want from the boxes below into Jeff's hands
// and pays it in; a paid-off milestone is launched when the ship is at the HUB, and the next one
// named on the command line is chosen. Payment takes every wanted part Jeff holds, so parts kept
// back for building stay in their boxes until they are needed.
//   node tools/live-build/steward.mjs [--once] "Logistics Mk.3" "Hypertubes" ...
//   node tools/live-build/steward.mjs --elevator     leaves the HUB's milestone alone
// An active milestone is paid even when no names are given; --elevator keeps its parts for building.
// Prints each payment and launch; stops when the elevator's phase and the milestones are done.
import { call, sleep } from "./live.mjs";
import { inventory } from "./check.mjs";
import { carry } from "./act.mjs";
import { YARD } from "./haul.mjs";

// Where each part is fetched from, and how much stays in each box for the machines it also feeds.
const SOURCES = {
  "Smart Plating": { from: YARD.plating },
  "Modular Engine": { from: YARD.engines },
  "Adaptive Control Unit": { from: YARD.controlUnits },
  "Versatile Framework": { from: YARD.frameworks },
  "Reinforced Iron Plate": { from: YARD.stitched, leave: 15 },
  "Modular Frame": { from: YARD.frames, leave: 10 },
  Rotor: { from: YARD.rotors, leave: 15 },
  "Iron Plate": { from: YARD.plates },
  "Steel Beam": { from: YARD.beams, leave: 45 },
  "Steel Pipe": { from: YARD.pipes, leave: 40 },
  Wire: { from: YARD.wire, leave: 200 },
  Motor: { from: YARD.motors },
  Computer: { from: YARD.computers },
  "Heavy Modular Frame": { from: YARD.heavyFrames },
  "Alclad Aluminum Sheet": { from: YARD.alclad },
  "Aluminum Casing": { from: YARD.casing },
  "Radio Control Unit": { from: YARD.radioUnits },
  Supercomputer: { from: YARD.supercomputers },
  "Assembly Director System": { from: YARD.directors },
  "Thermal Propulsion Rocket": { from: YARD.rockets },
  // The elevator's Ballistic Warp Drives take 100 of it as Singularity Cells, which have to be made first.
  "Nuclear Pasta": { from: YARD.pasta, leave: 100 },
  "Superposition Oscillator": { from: YARD.superpositions },
  "AI Expansion Server": { from: YARD.servers },
  "Biochemical Sculptor": { from: YARD.sculptors },
  "Neural-Quantum Processor": { from: YARD.processors },
  "Ballistic Warp Drive": { from: YARD.drives },
  "Magnetic Field Generator": { from: YARD.fieldGenerators },
  "Turbo Motor": { from: YARD.turbos },
  "Time Crystal": { from: YARD.timeCrystals },
  "Ficsite Trigon": { from: YARD.trigons },
  "SAM Fluctuator": { from: YARD.fluctuators },
  "Cooling System": { from: YARD.coolers },
  "Fused Modular Frame": { from: YARD.fusedFrames },
  Quickwire: { from: YARD.quickwire },
  "Encased Industrial Beam": { from: YARD.beamsInConcrete },
  "Copper Sheet": { from: YARD.sheets },
  Cable: { from: YARD.cable, leave: 200 },
  Plastic: { from: YARD.plastic },
  Rubber: { from: YARD.rubber },
  Concrete: { from: YARD.concrete },
};

const ROUND_MS = 60_000;
const queue = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const once = process.argv.includes("--once");
const elevatorOnly = process.argv.includes("--elevator");
if (elevatorOnly && queue.length) {
  throw new Error("--elevator takes no milestones");
}
const say = (line) => console.log(new Date().toLocaleTimeString(), line);

/** Brings up to `want` of an item to Jeff, counting what he holds. */
async function fetch(item, want) {
  const source = SOURCES[item];
  let need = want - ((await inventory())[item] ?? 0);
  if (!source || need <= 0) {
    return;
  }
  for (const [x, y, z] of source.from) {
    const r = await call("list_storages", { near_x: x, near_y: y, near_z: z, radius_m: 3, limit: 1, include_empty: true });
    const have = r.storages?.[0]?.totals.find((t) => t.item === item)?.count ?? 0;
    const n = Math.min(need, have - (source.leave ?? 0));
    if (n > 0) {
      const { took, arrived } = await carry(item, n, [x, y, z], "player");
      if (arrived < took) {
        return; // the bag is full: paying empties it, and the next round brings the rest
      }
      need -= arrived;
    }
  }
}

const list = (paid) => paid.map((p) => `${p.amount} ${p.item}`).join(", ");

async function payElevator(cost) {
  const open = cost.filter((c) => c.remaining > 0);
  for (const c of open) {
    await fetch(c.item, c.remaining);
  }
  if (!open.length) {
    return true;
  }
  const r = await call("progress", { action: "pay_space_elevator" });
  if (r.paid?.length) {
    say(`elevator: ${list(r.paid)}; left ${r.remaining.map((p) => `${p.amount} ${p.item}`).join(", ")}`);
  }
  return false;
}

/** Pays the active milestone; launches it when it is paid and the ship is there. True when the queue is done. */
async function payMilestone(hub) {
  const active = hub.activeMilestone;
  if (!active) {
    const next = queue.shift();
    if (!next) {
      return true;
    }
    const r = await call("progress", { action: "set_milestone", schematic: next });
    say(`milestone ${next}: ${r.set ? "chosen" : `NOT chosen ${JSON.stringify(r)}`}`);
    return false;
  }
  if (!active.paidOff) {
    for (const c of active.remaining.filter((c) => c.amount > 0)) {
      await fetch(c.item, c.amount);
    }
    const r = await call("progress", { action: "pay_milestone" });
    if (r.paid?.length) {
      say(`${active.name}: ${list(r.paid)}; left ${r.remaining.filter((p) => p.amount).map((p) => `${p.amount} ${p.item}`).join(", ") || "nothing"}`);
    }
    if (!r.paidOff) {
      return false;
    }
  }
  if (hub.shipAtHub) {
    const r = await call("progress", { action: "launch" });
    say(r.launched ? `LAUNCHED ${r.launched}` : `launch refused: ${JSON.stringify(r)}`);
  }
  return false;
}

for (;;) {
  try {
    const p = await call("progression", {});
    const elevatorDone = await payElevator(p.spaceElevator.remainingCost);
    const milestonesDone = elevatorOnly || (await payMilestone(p.hub));
    if (elevatorDone && milestonesDone) {
      say("DONE: the elevator's phase and every milestone asked for are paid");
      break;
    }
  } catch (e) {
    say(`ERROR ${String(e.message ?? e).slice(0, 200)}`);
  }
  if (once) {
    break;
  }
  await sleep(ROUND_MS);
}
