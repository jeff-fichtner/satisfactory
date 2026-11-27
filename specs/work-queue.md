# Work queue (autonomous run)

Jeff asked on 2026-11-26 for the work to run on its own: build as much as possible, make every
decision that can be made, log the ones only he can make in
[002-builder/open-items.md](002-builder/open-items.md) and keep working around them, and restart
after each usage reset until nothing buildable is left.

## How each run works

- Take the first item below that is not done and not blocked; mark it done here when it is.
- Tests first; `npm run check` green at every commit; `npm run test:real` before each push.
- Commit on the feature branch the item names; push to `origin` (private) after each item. No
  pull requests, no merging to `main`: Jeff reviews first.
- A decision Jeff could want to revisit goes in open-items' "Decided without you" table with
  what was chosen and what was passed over. A decision only he can make goes in "Decisions"
  and the work moves to the next item.
- An in-game check is written as a test copy in session `bot_test` and listed in open-items'
  "Waiting on you in the game".
- Restarts: this session's cron job fires hourly while idle (job id below). When nothing
  buildable is left, delete it with CronDelete and stop.

Cron job: `963405c5` in session `satisfactory-df` (hourly at :17, session-only, expires after 30 days). Deleted 2026-11-27: nothing buildable left; what remains waits on Jeff (open items D1, G6 to G11) or on data no save has.

## Queue

1. ~~Power along rows (002 T059)~~ done: wires overhead along each row from poles at row ends, no pole
   in a walkway. Branch `002-builder`.
2. ~~Machines on foundations (002 T061)~~ done
3. ~~Conveyor lifts (002 T035)~~ done
4. ~~Belts square to the grid (002 T060)~~ done; crossing walkways moved to item 5
5. ~~Walkways in rows, banks and goal lines (002 T057, T058)~~ done; raised walkways and lifting belts over them are T063, after item 7
6. ~~Progression, what to unlock, game lookups (001 T043–T049, the advisor's User Story 2)~~ done. Branch
   `002-builder` (it holds 001).
7. ~~The bare-minimum design as its own feature, 003~~ built; in-game checks wait on Jeff: the shortest unlock path to the basics and
   in what order, then building just enough with what is unlocked, with a building for each node
   or group of nodes, and its heights and roofs. Spec Kit, in two parts:
   - 7a. ~~Specify, plan and write its tasks~~ done on branch `003-bare-minimum-start` (cut
     from `002-builder`): `specs/003-bare-minimum-start/` there holds spec, plan, research, data
     model, contract, quickstart and tasks (T001–T025), clarified and analyzed.
   - 7b. ~~Implement it~~ done on `003-bare-minimum-start`: T001–T025 except the three in-game
     checks (T014, T020, T023), which wait on Jeff (open items G7, G8).
8. ~~Goal lines with more than one ingredient~~ done; lines faster than one belt and miners for goal lines left (miners come with 003's outposts)
   (002 T046 remainder). Branch `002-builder`; merge `002-builder` into the 003 branch after.
9. ~~Blueprint stamping (002 T050, T051)~~ done on `002-builder`; copy AI 9 waits on Jeff (G9).
10. ~~Raised and middle walkways; a belt across a walkway lifted over it (002 T063)~~ done on
    `002-builder`.
11. ~~Sites with faster belts and miners once unlocked~~ done (Mk.2 belts at Tier 2 raise what one miner
    and its belt carry). Branch `003-bare-minimum-start`, where the site and goal code is newest.
12. Sites for parts from two resources (steel needs iron and coal, from phase 2 on): blocked on
    Jeff (open item D1). Branch `003-bare-minimum-start`.
13. ~~002 T046 remainder: goal lines faster than one belt~~ done (parallel lines, fastest belt), on
    `003-bare-minimum-start` for the same reason as 11.
14. The advisor's later stories (001 US3 to US10), in order, on `002-builder`, which holds 001.
    Done: US3 (finds), US4 (grid and belt health), US5 (blueprint library), US6 (production
    planner), US7 (maps), and from US8 pipes and side views. Waiting: US8 truck and drone routes
    (only the 2023 "Factory Eden" has trucks: two tractors on one route, one of which the save
    parser cannot read; no save has drones). Waiting: US9 nuclear (no save has a
    nuclear plant; trains done), US10 mods (the install has no mods).

## Done

- 2026-11-26: power along rows (T059): poles in each row's own line, wires overhead.
- 2026-11-26: machines on foundations (T061): a slab under anything placed off a floor; the plan answer now also reports added burners and why power or a slab could not be added.
- 2026-11-27: conveyor lifts (T035): links 2 m or more apart in height go through a lift, joined end to end.
- 2026-11-27: belts square to the grid (T060): L and S routes with the game's 2 m bends, sloped straights up to 35°.
- 2026-11-27: walkways (T057, T058): a clear 4 m lane per row and bank, on the slab, refused when blocked; previews draw belts along their shape and walkways as lanes.
- 2026-11-27: progression, what_to_unlock and game_info (001 T043–T049).
- 2026-11-27: the 003 bare-minimum start specified, clarified, planned, tasked and analyzed (branch `003-bare-minimum-start`).
- 2026-11-27: two-ingredient rows (second feed overhead) and goal trees: smart plating lays out with every belt straight or square and builds into a copy matching the plan.
- 2026-11-27: 003 built: unlock_path, outposts, sites and plan_next_step; plans carry on across saves (standing sites grow on their intake, outposts gain what is unlocked, hand-built buildings count). Copies AI 6, AI 7 and AI 8 wait on Jeff.
- 2026-11-27: blueprint stamping (002 T050, T051): plan_stamp and list_blueprints; blueprints rebuilt with the builder's own makers, old reversed lifts turned end for end; the advisor's on/off reader works round a parser bug. Copy AI 9 waits on Jeff.
- 2026-11-27: walkways (002 T063): belts that would cross a walkway go over it through two lifts; requests can place middle and raised walkways.
- 2026-11-27: sites use the best miner and the fastest belt unlocked (with world data), so a pure node's miner gives 120 a minute once Mk.2 belts are unlocked.
- 2026-11-27: advisor US3 (001 T050–T057): crash_sites, sink_advice, coupon_shop, nearest_nodes, nearest_collectibles; real values on the new run wait on Jeff (G10).
- 2026-11-27: advisor US4 (001 T058–T063): power_grids (circuits joined by switches that are on) and bottlenecks (belt runs over their slowest belt's capacity).
- 2026-11-27: advisor US5 (001 T064–T071): search_blueprints, blueprint_details, can_build_blueprint; the whole library (787 files) indexes in about 2 s.
- 2026-11-27: advisor US6 (001 T072–T075): plan_production, a linear program on HiGHS (fewest raw, machines or power; every recipe or a save's unlocks; use and avoid).
- 2026-11-27: advisor US7 (001 T076–T081): map_image and map_data; three maps of the grass_1.11 base in artifacts/maps wait on Jeff (G11).
- 2026-11-27: 001 polish: README and CLAUDE.md working rules for mcp/ and world data (T098, T099); fixtures audited for account identifiers, none found (T100).
- 2026-11-27: map side views (001 T084, T087): map_image from north, south, east or west; a side view of the grass_1.11 base added to artifacts/maps.
- 2026-11-27: pipes (001 T082, T085): bottlenecks checks pipe runs (flows routed per network as a linear program), maps draw pipes. Truck and drone routes (T083, T086) wait: no save checked has them.
- 2026-11-27: train routes (001 T089, T091): transport_routes for trains (stops, loads and unloads, vehicles, rates from belts or the platforms' own rates), pinned on grass_1.11's three trains.
- 2026-11-27: goal lines faster than one belt (002 T046): plan_goal uses the fastest belt unlocked and lays out parallel lines when one belt cannot carry the goal.
