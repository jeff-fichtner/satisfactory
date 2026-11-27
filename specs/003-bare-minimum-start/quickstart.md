# Quickstart: Bare-minimum start

How to show the feature works, from the gate to the game.

## 1. Gate

From `mcp/`: `npm run check` (format, lint, typecheck, unit tests, extractor tests). The unit
tests plan on the checked-in fixtures: `new-run.sav` (nothing unlocked) for the unlock path,
`v12-tier1.sav` (Tier 1, miners unlocked) for sites, with the builder's "everything unlocked"
override where Tier 2 is needed.

## 2. Real data

From `mcp/`: `npm run test:real`. Checks the path from the user's newest run against the
installed game's data, and plans a site on a real save into a temporary folder.

## 3. Through Claude

1. Ask "what do I unlock next to reach phase 1?" → `unlock_path` on the newest save: the six HUB
   upgrades (those not done), Base Building, Logistics, Part Assembly, each with parts held,
   made and still to make.
2. Ask "plan the next step" → `plan_next_step`: the step, the sites (outpost pictures, lines,
   power, fuel per hour), cost and shortfalls.
3. Say build → `build` with the plan's `layout`: one copy named as the builder names copies.

## 4. In the game (the user)

Load the copy; check the outpost (miners on their nodes, floor, walls and roof as unlocked, the
exit belt), the lines running into their containers, the walkways clear, and the burners
running once the fuel box is filled. Play on; save; ask for the next step.

## Results (2026-11-27)

1. Gate: green. 320 unit tests (44 files) and 67 extractor tests pass; format, lint and typecheck
   clean.
2. Real data: 9 MCP tests and 10 extractor tests pass against the installed game's data and the
   user's saves.
3. Through the MCP server, on real saves (in memory, as Claude calls it):
   - `unlock_path` on `bot_test_autosave_1` (a new run, game build 520140): 9 steps to phase 1:
     HUB Upgrades 1 to 6, Base Building, Logistics, Part Assembly, each with its parts.
   - `plan_next_step` on the same save: HUB Upgrade 1, craft 5 iron rods (5 of the 10 held),
     nothing to build until Miner Mk.1 is unlocked.
   - Building a site through the tools was not exercised on real data: the only saves on a game
     build with world data are the new run's, which has no miners unlocked. Site copies were
     written through the same planner and builder by script instead: `bot_test AI 6` (a whole
     site), `AI 7` and `AI 8` (a site, then carried on), waiting on the user in the game (open
     items G7 and G8).
