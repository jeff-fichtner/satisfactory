# Builder: open items for the user

The builder is being built without stopping for each decision. What only the user can do or
decide collects here, newest at the bottom of each list. Each entry says what is waiting and
what the work did meanwhile.

## Waiting on you in the game

| # | Added | What | Meanwhile |
|---|---|---|---|
| G1 | 2026-11-25 | Load `bot_test AI test 2` (session `bot_test`; save your own game first). Does it load? Do iron ingots reach the container? How do the foundations sit against the ground? (The smelter's wire is drawn to the wrong side of the smelter; that is known and fixed in the builder.) | Work that holds whatever the answer (buildables data, property makers, writing checked copies) goes ahead. Belts and power wait on it. |
| G2 | 2026-11-26 | Load `bot_test AI 1` (session `bot_test`). It has a smelter, constructor, storage container, biomass burner and power pole in a row 20–54 m west of where you last stood, made from the game's own data rather than copied from your buildings. Do all five load and look whole (they may float or sink: the builder doesn't know the ground)? Only for looking: unlock and cost checks were skipped because the run has nothing unlocked. | The builder's tools are built on this way of making buildings; floors and belts go ahead on it. |

## Decisions

| # | Added | Question | Options | Pick | Meanwhile |
|---|---|---|---|---|---|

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
