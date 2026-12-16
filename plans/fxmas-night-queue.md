# fxmas: night queue, 2026-12-13 into 2026-12-14

Jeff at bedtime: "i'm gonna let you run overnight. just build and refine and restart when usage
resumes. the outposts. the mod. improve it. refine building so that it's like a runbook for you
and way easy for you to build a really high quality setup".

## How each run works
- Take the first item below that is not done and not blocked; mark it done here when it is.
- Jeff stands at the HUB (-561, 2373) and is not moved (memory: moving Jeff). Everything below is
  in the world loaded around him.
- Every build: dry run, real build, check with machine_details and two `view` pictures, charge
  what was free, log it in [fxmas-overnight.md](fxmas-overnight.md) with what it cost.
- Stop a line of work at the first surprise; write what happened here and move to the next item.
- Restarts: this session's cron job fires hourly while idle (job id below). When nothing
  buildable is left, delete it and stop.
- Repo changes stay uncommitted for Jeff. The mod fork commits each piece as it lands, local only
  (memory: mod fork commits).

Cron job `7b68da62` deleted 2026-12-14 at 04:55: nothing buildable left (item 8 waits on the game closing, the signs on Quartz).

## Queue
1. ~~**Runbook and build library.**~~ Done: `tools/live-build/` (RUNBOOK.md, cli.mjs, a layout
   runner with plan, dry, build and verify; ports and power sockets from the game's data; the
   power shed in kit.mjs). Tested: `specs/phase1-factory.mjs` describes the factory as built and
   passes plan, dry (all 46 pieces and belts found standing) and verify (every port connected,
   every machine powered). Building through the runner is first used on item 2. Refine both with
   every outpost below.
2. ~~**Iron outpost.**~~ Done: old line down (47 pieces, refunded), stock yard built, outpost
   built from `specs/iron-outpost.mjs` with the kit's new `band` and `autoWire`, verified
   (stands, connects, on the network). Not run: the bank has no fuel (see the log). Its 4 label
   signs wait on 12 Quartz Crystal.
   - Powered test: once copper and limestone stand, one short test for all three (a little of
     Jeff's 100 Solid Biofuel in the bank's burners, then `set_power reset_fuse` on the bank's
     circuit), then read the stores.
3. ~~**Copper outpost.**~~ Done: old line down (15 pieces), its stock in yard boxes 9-11,
   outpost built from `specs/copper-outpost.mjs` (band flowing east, Mk.2 wire bus, WIRE and
   CABLE stores), verified. Not run (no fuel). 3 signs wait on Quartz.
4. ~~**Limestone outpost.**~~ Done: old line down (7 pieces; the workbench stays), its concrete
   in yard box 12, outpost built from `specs/limestone-outpost.mjs`, verified. Powered test of
   all three outposts passed (every store received its product); the bank is dark again.
5. ~~**Old lines' leftovers.**~~ Done: the last loose box (contents to the yard, hard drives
   and coupons to Jeff), a dead pole, a buried street light and the limestone workbench came
   down (`specs/leftovers.mjs`); `verify` now checks removals.
6. ~~**Mod improvements.**~~ Done: 1.12.2 committed (7618f62), packaged, and armed to install
   when the game closes, in place of 1.12.1 (it contains 1.12.1). Not tested live yet.
   - Written for 1.12.2: `power_check` lists nearest first with a `limit` (was a fixed 30),
     totals, and each consumer's `hasPower` and fuse; `list_storages` takes a point without a
     height and lists nearest first with distances; `set_recipe` takes a `recipe` name for
     alternates, and a product name prefers the exact item and the standard recipe ("Wire" could
     pick Quickwire's recipe).
   - Not a mod fault: the dry run that passed a light the build refused (the world changed
     between them; the light was over a hole in the pad). `plan` now warns about that.
   - Left as is: `move_buildable` on a box (dismantle and build again works); `give_item` into
     a generator (`move_items` with `to_class` works).
   - Live test after the install: each of the three on the outposts.
7. ~~**Elevator decor.**~~ Done: two lamp pairs on the approach and the viewing deck
   (`specs/elevator-decor.mjs`), verified. The label signs wait on Quartz Crystal.
8. **Smart Plating belt into the elevator.** 1.12.2 tested live and the runner sets alternates
   by name. A belt built 2026-12-14 on Conveyor Poles around the outside (south of the
   forecourt, up the terrain step) worked, but Jeff found it ugly: a belt should not leave the
   factory's floor. Taken down the same day (refunded in full). Redo: hidden, on the hall
   floor to the hall's east side, into the ground, through the rock and under the forecourt
   (Jeff allows clipping through rock and terrain), up through the elevator's pad in a short
   lift into the input. Needs the mod's lift to climb the full 6 m and join a port at its top
   (a mod fix, installed when the game closes).
9. **Phase 1 factory rework (later; Jeff not worried about it now).** It is one floor with belts
   and machines placed the way a player on foot places them, where height is hard to reach.
   The builder can place at any height: use it (floors stacked, belts overhead or in the floor).
