# Builder: open items for the user

The builder is being built without stopping for each decision. What only the user can do or
decide collects here, newest at the bottom of each list. Each entry says what is waiting and
what the work did meanwhile.

## Waiting on you in the game

| # | Added | What | Meanwhile |
|---|---|---|---|
| G3 | 2026-11-26 | Load `bot_test AI 2` (session `bot_test`). About 10 m south-east of where you last stood: a 16 × 16 m slab, two storeys, walls with a gap on the west side downstairs, a flat roof, a smelter downstairs and a constructor upstairs. Do the foundations, walls and roof show, line up, and look as you'd build them? Do the machines stand on the floors, not above or in them? Also only for looking (unlocks treated as bought). | Belts and power are next; they stand on these floors. |
| G4 | 2026-11-26 | Load `bot_test AI 3` (session `bot_test`). On iron node 153, about 20 m from where you last stood: a miner, a 4 m belt to a smelter (iron ingots), a 5 m belt to a storage container, and a new biomass burner with 100 solid biofuel (put in for this test only), strung to the miner and smelter through two poles. Is everything made by the builder this time (not cloned). Do ore and ingots move along the belts, the machines run, and ingots pile up in the container? Do the wires meet the machines' sockets? Only for looking (unlocks treated as bought). | Rows, power plants and goals are built on these belts and wires. |

## Decisions

| # | Added | Question | Options | Pick | Meanwhile |
|---|---|---|---|---|---|
| D2 | 2026-11-26 | The advisor (001) and builder (002) branches exist only on this machine. Push them to GitHub? | (1) Push `002-builder` (which holds 001) to the private repo now, as a backup; merge to main after your review. (2) Keep them local until you've reviewed. | 1 | Nothing pushed. |
| D1 | 2026-11-26 | What goes over the top storey, and how tall is a storey? | (1) A flat roof of 1 m foundations, and storeys in whole 4 m walls, just clearing the tallest machine (smelter: 12 m). (2) The game's sloped roof pieces once unlocked. (3) Fixed storey heights you choose. | 1, with a review after you've lived with it | Built as 1; a roof is only added when asked for. |

## Answered in the game

| # | Asked | What | Result |
|---|---|---|---|
| G2 | 2026-11-26 | `bot_test AI 1`: five machines made from the game's own data, in a row west of where you last stood | 2026-11-26: looks fine. Machines the builder makes survive the game's load. |
| G1 | 2026-11-25 | `bot_test AI test 2`: the earlier session's hand-made miner → smelter → container line on 16 foundations | 2026-11-26: no machines seen where you stand. They are in the save, about 150 m south and 30 m west of where you last stood, with the floor about 3 m below your feet, so likely out of view and partly underground. Dropped rather than hunted: G4 (`bot_test AI 3`) checks the same line, made by the builder, about 20 m from you. |

## Notes (no answer needed)

- 2026-11-26: the builder needs world data for a save's game build, and only the installed build
  (520140) can be extracted. Your older runs are on build 502094, so the builder can't build into
  them until they are loaded and saved again in the current game. The new run has nothing
  unlocked, so the builder refuses everything there until the HUB and Tier 0 are done.

- 2026-11-26: the new-run fixture is cut from the manual save `bot_test_251126-210940` rather than
  the newest autosave, because the game overwrites autosaves and a fixture should be
  re-creatable from the same file. Both are build 520140 with nothing built.
- 2026-11-26: the new run has nothing unlocked, so tests that place unlocked machines use
  `v12-tier1.sav` (a 1.2 run at Tier 1, the same save format).
