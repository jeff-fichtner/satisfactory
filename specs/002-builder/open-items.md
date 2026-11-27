# Builder: open items for the user

The builder is being built without stopping for each decision. What only the user can do or
decide collects here, newest at the bottom of each list. Each entry says what is waiting and
what the work did meanwhile.

## Waiting on you in the game

| # | Added | What | Meanwhile |
|---|---|---|---|
| G6 | 2026-11-27 | Load `bot_test AI 5` (session `bot_test`). About 20 m west of where you last stood: the miner on node 153 turned to face east, away from the mountain; a lift carrying its ore 3 m up onto a slab; a row of two smelters, each fed by a splitter on one belt, their outputs joined through mergers into a storage container; a burner (100 biofuel, for this test) powering everything through poles standing in each row's own line. Does the lift carry ore up? Do ingots reach the container? Does the slab sit sensibly against the ground, and do the poles and wires keep the walkway along the row clear? (The lift's foot hangs about 2 m above the ground at the miner, since the builder doesn't know the ground there.) Only for looking (unlocks treated as bought). | Belts square to the grid and walkways go ahead; they build on these lifts, slabs and poles. |

## Decisions

| # | Added | Question | Options | Pick | Meanwhile |
|---|---|---|---|---|---|

## Answered in the game

| # | Asked | What | Result |
|---|---|---|---|
| G5 | 2026-11-26 | `bot_test AI 4`: the AI 3 line with the miner on legs and the other machines on a foundation slab | 2026-11-26: the miner is good. The storage container still clips into the mountain: the line runs south from the node, as in AI 3, because the test script chose south. The builder cannot see hills or rocks, so which way a line runs has to come from the request. |
| G4 | 2026-11-26 | `bot_test AI 3`: a miner on node 153 belted to a smelter and a container, powered by a burner, all made by the builder | 2026-11-26: good, except the miner stood well clear of the ground, and the machines and belts after it floated and clipped into the rocks. The builder wrote no leg lengths, so the game drew the miner on folded legs 2 m up, and the other machines were placed at its height. Fixed: miners now stand 1 m up with legs reaching 1.5 m down, and their poles stand at node height. Rechecked in G5. |
| G3 | 2026-11-26 | `bot_test AI 2`: a two-storey walled slab with a roof and a machine on each floor | 2026-11-26: good, the right direction. The look is to be expanded later, with ideas from known designers. |
| G2 | 2026-11-26 | `bot_test AI 1`: five machines made from the game's own data, in a row west of where you last stood | 2026-11-26: looks fine. Machines the builder makes survive the game's load. |
| G1 | 2026-11-25 | `bot_test AI test 2`: the earlier session's hand-made miner → smelter → container line on 16 foundations | 2026-11-26: no machines seen where you stand. They are in the save, about 150 m south and 30 m west of where you last stood, with the floor about 3 m below your feet, so likely out of view and partly underground. Dropped rather than hunted: G4 (`bot_test AI 3`) checks the same line, made by the builder, about 20 m from you. |

## Decided

| # | Asked | Question | Answer |
|---|---|---|---|
| D2 | 2026-11-26 | Push the advisor and builder branches to GitHub? | 2026-11-26: push, since the repo is private. `002-builder` (which holds 001) pushed to `jeff-fichtner/satisfactory`; merging to main waits for your review. |
| D1 | 2026-11-26 | What goes over the top storey, and how tall is a storey? | 2026-11-26: not decided on its own: heights and roofs are part of the bare-minimum design. The builder keeps the flat 1 m roof and whole-wall storeys until then. |
| D3 | 2026-11-26 | What is the special building for miners? | 2026-11-26: one building for a single node, or for a group of nodes together; part of the bare-minimum design. |

## Decided without you

Calls made during the autonomous run (from 2026-11-26) that you may want to revisit.

| # | Date | Decision | Chosen | Passed over |
|---|---|---|---|---|
| A1 | 2026-11-26 | How to take on the bare-minimum design | Its own feature (003): the shortest unlock path to the basics, then building just enough with what is unlocked, with node buildings and heights in it. Built after the walkability changes and the advisor's progression tools, which it uses | A story inside the builder's plan; a one-off answer for the current run |
| A2 | 2026-11-26 | Where a row's power poles stand | In the row's own line: one 50 cm past each end, and one in a gap between machines only where the end poles cannot reach every machine (a Mk.1 pole feeds two machines and passes the line on). A row short enough for one pole gets it at the end nearer the power. Machines side by side (same facing and height, at most 3 m apart) count as a row | Wall outlets (rows have no walls beside them yet; they come with walled floors); a pole behind every pair of machines |
| A3 | 2026-11-26 | What stands under a building placed off a floor | A slab of 4 m foundations on the world grid, its top at the building's base, covering the grid cells under it and under its row's splitters and mergers; cells where a foundation already stands are left out. Every 8 m cell costs 5 concrete (all thicknesses cost the same), so a lone 5 × 10 m machine can need 6 cells. Before foundations are unlocked, buildings stand on the ground and the answer says so | Moving machines onto the grid so they need fewer cells (it would move what you asked for by up to 4 m); refusing until foundations are unlocked |
| A4 | 2026-11-26 | When a belt goes through a lift, and where the lift stands | A link slopes straight when a straight belt reaches within 35°; otherwise one whose ends differ in height by 2 m or more goes through a lift (refined 2026-11-27, so the second feed of a two-ingredient row can drop straight into its machines). The lift stands 4 m out along the output it is fed from, turned to face back at it (a 2 m belt runs straight in), whole metres tall from 2 m to 48 m, its output turned toward the input it feeds. Heights and limits come from your saves (1.5 to 48 m in half-metre steps), since the game files leave them to native code | Half-metre lift heights; sloping every belt regardless of height |
| A5 | 2026-11-27 | How long a wire the builder strings | Up to 100 m, the game's own limit (your saves have wires between poles up to exactly 100 m; the game files leave the limit to native code). Each 25 m or part costs one wire, as the game charges | The 25 m cap the builder had |
| A6 | 2026-11-27 | How a belt turns when its ports do not line up | Square: straight runs with the game's own quarter-turn bend (2 m radius, as all 240 measured bends in your saves), as one belt with several points the way the build gun lays them: an L with one bend, or an S with two. A belt between ports that differ in height slopes straight, no steeper than 35° (your steepest is 34.8°). A single curve only where no square route fits (an input closer than 4 m to one side) | One free curve between any two ports; chaining separate belts at each corner |
| A7 | 2026-11-27 | What a walkway is and where it runs | A lane 4 m wide along a row's feed side, 0.5 m past its splitters, spanning its machines, kept clear to 3 m: no building, pole or lift in it and no belt through it at walking height; a layout that would block one is refused, naming both. A row may ask for its output side or none; banks get one too. The slab reaches under it, and on a floor it must fit the floor. Machines are reached across the splitter line (about 4.5 m), which is how manifolds are usually worked. Rows stacked north to south need 24 m between them; goal lines start 15 m in from the floor edge | Walkways right against the machines (would mean lifting every input or output belt overhead); one walkway per layout rather than per row |
| A8 | 2026-11-27 | What counts as "can be unlocked now" (advisor) | A milestone: its tier open and its prerequisites done, with tiers beyond 0 opening only once all six HUB upgrades are done (the game data gives Tier 1 milestones no prerequisites, but the game gates them on the HUB). MAM research: the MAM unlocked and its prerequisites done. An alternate recipe: never directly; a hard drive offers it. Built on the 002-builder branch, which holds the advisor | Trusting the game data's prerequisites alone (it listed 123 things as unlockable on a new run) |
| A9 | 2026-11-27 | The bare-minimum start (003): its scope and where things stand | Through space elevator phase 1. Each resource gets a site: its outpost (one building per node or group of nodes within 40 m, nodes chosen nearest the HUB within 300 m) with its production beside it, parts gathered in a storage container at the site for you to carry to the HUB and the elevator; no belts between sites or to the HUB. One copy per step. Each site powered by its own biomass burners fed by belt from one fuel box you fill. Steps sized to finish in about an hour of play | One central factory by the HUB with ore belted in over ground the builder cannot see; a copy per outpost and per line; burners fed one by one |
| A10 | 2026-11-27 | Heights, storeys and roofs (your earlier question, folded into 003) | An outpost is one storey, its roof just clearing its tallest miner; production lines stand side by side on one storey, with storeys added only when you ask, in whole 4 m walls clearing the tallest machine below; roofs flat, of thin foundations, once unlocked. Worth a review once you have walked a few sites | Stacking storeys automatically when a floor fills; the game's sloped roof pieces |
| A11 | 2026-11-27 | How a row feeds machines that take two ingredients | The first ingredient on a feed belt at port height in front, as for one; the second on its own belt 4 m higher and further out, each of its splitters dropping a straight belt (no steeper than 30°) over the first feed and above the walkway into the machine's other input. Rows of three or more ingredients are refused for now | Both feeds at port height (their belts would cross); a lift into each machine (one per machine); mixing both ingredients on one belt (clogs) |
| A12 | 2026-11-27 | How a goal with branching ingredients is laid out | As a tree of rows on one floor: each branch of the recipe tree gets its own rows (two screw lines when reinforced plates and rotors both need screws), so every row feeds exactly one row. A row stands level with the rows making its first ingredient, to their east; the rows making its second ingredient stand just north, ending level with them, their output rising through a lift to the overhead second feed. Raw inputs are left open as listed feeds. Smart plating at 1 a minute: 13 rows, 3 lifts, a 120 by 112 m floor, every belt straight or square | Shared rows splitting their output between consumers (smaller, but splitters share by backing up, harder to check); one long line with belts doubling back |
| A13 | 2026-11-27 | What a plan takes to build an outpost (003) | Structure pieces passed in as given (foundations, walls, roofs), checked against what is built and the plan's own buildings, refused when locked, costed with the rest. Several floor slabs in one request were dropped from the 003 plan: production placed off a floor already gets its own slab and walkway, so only outposts need explicit pieces | A list of floor requests, each with its own buildings |
| A14 | 2026-11-27 | How a site is laid out (003) | Production east of its outpost (south when the base lies mostly south), at the outpost floor's height: each part's line a goal tree ending in its own storage container, the trees stacked north to south; the miner's belt enters an intake line of splitters along the production's west edge, one level with each raw feed, each feeding straight east; a bank of burners south of the trees fed from one fuel box. Power for each site strung only to its own buildings | Production on the side facing the HUB whatever it is (west and north would need the intake on the far side); one shared grid between sites |
| A15 | 2026-11-27 | What a site does before splitters are unlocked (between HUB Upgrade 5 and Logistics) | Direct lines: one machine a stage fed straight from the one before (miner, smelter, constructor, container), each standing south of the machine feeding it, capped at what one machine a stage makes; one line per site, the other parts left to the craft bench until Logistics, and said; each burner with its own fuel box; no walkway, since a single machine is reached from its sides | Refusing to build until Logistics; a second miner per extra part |
| A16 | 2026-11-27 | How fast a site's lines run (003) | No faster than one miner and its belt carry (60 ore a minute on Mk.1 belts): the lines are scaled down together and the answer says how much longer the step takes; the miner is turned down to what the lines use, so a pure node never overfills its belt | Two miners or a faster belt per site; refusing a step faster than one miner |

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
