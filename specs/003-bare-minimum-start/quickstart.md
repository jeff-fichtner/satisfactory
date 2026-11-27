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
