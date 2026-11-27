---

description: "Task list for the Advisor"
---

# Tasks: Advisor

**Input**: Design documents from `specs/001-advisor-mcp/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/mcp-tools.md](contracts/mcp-tools.md),
[quickstart.md](quickstart.md)

**Tests**: Included. The constitution (Principle VI) and the spec require tests against real
game data: unit tests on checked-in fixtures (in the gate) and a real-data suite on the
machine's own files. Within each story, tests are written first and must fail before the
implementation.

**Organization**: Tasks are grouped by user story, in the spec's priority order (game-stage
order). Each story is independently testable.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US10)
- Paths are relative to the repository root; the server lives in `mcp/`, the extractor in
  `tools/world-data/`.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: The package, the toolchain and the gate.

- [X] T001 Create `mcp/package.json` (private, `type: module`, `engines.node` `26.13.1`, scripts `check`, `test`, `test:real`, `build`, `start`) and `mcp/.nvmrc` (`26.13.1`) per plan.md
- [X] T002 Install exact-pinned dependencies from research.md R1, R4, R5, R6 and dev dependencies from R7 into `mcp/package.json` and `mcp/package-lock.json`
- [X] T003 [P] Create strict TypeScript config in `mcp/tsconfig.json` (strict, `noUncheckedIndexedAccess`, NodeNext modules, `outDir` `dist`)
- [X] T004 [P] Create ESLint flat config in `mcp/eslint.config.js` (typescript-eslint type-checked rules) and Prettier config in `mcp/.prettierrc.json`
- [X] T005 [P] Create `mcp/vitest.config.ts` (unit tests in `tests/unit`) and `mcp/vitest.real.config.ts` (real-data suite in `tests/real`, run with `node --env-file=.env`)
- [X] T006 [P] Create `mcp/.env.example` listing the five variables from research.md R8 with a one-line description each, and add `mcp/.env`, `mcp/dist/` to `.gitignore`
- [X] T007 Wire `npm run check` in `mcp/package.json` to run format check, lint, typecheck and unit tests in that order, and confirm it passes on the empty package

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Configuration, fixtures, game data, save loading and the MCP skeleton that every
story uses.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T008 Write failing tests for configuration in `mcp/tests/unit/config.test.ts`: each variable missing, blank, or naming a nonexistent path throws an error naming that variable; `SATISFACTORY_SAVE_DIRS` splits on `;`
- [X] T009 Implement `required(name)` and the typed configuration in `mcp/src/config.ts` until T008 passes
- [X] T010 Write `mcp/scripts/make-fixtures.ts`: copies chosen saves and blueprints into `mcp/tests/fixtures/` as new files, detects account identifiers (player platform IDs) and writes a scrubbed copy with the parser when present (research.md R10); never touches the originals
- [X] T011 Choose fixtures with `mcp/scripts/make-fixtures.ts`: one early-game save (start of a session), one mid-game save, five blueprints including `120 Iron Rod-Plate` (saves with an overloaded belt and an overloaded grid are chosen in T058/T059, once the detectors exist to find them); record each fixture's source and hand-checked expected values in `mcp/tests/fixtures/README.md`
- [X] T012 [P] Create a game-data fixture `mcp/tests/fixtures/docs-sample.json`: a small UTF-16 subset of the install's `Docs/en-US.json` (iron chain recipes, two generators, belts Mk1–Mk2, one milestone, one alternate, one shop schematic)
- [X] T013 [P] Write failing tests for the game's packed string formats (for example `((ItemClass="…",Amount=50),…)` and class paths) in `mcp/tests/unit/gamedata/ue-strings.test.ts`
- [X] T014 [P] Implement the packed-string parsers in `mcp/src/gamedata/ue-strings.ts` until T013 passes
- [X] T015 Write failing tests for the catalog in `mcp/tests/unit/gamedata/catalog.test.ts` against `docs-sample.json`: items with `data-model.md` Item.form and Item.sinkPoints, recipes with per-minute amounts, buildings with power and belt speed, schematics with `data-model.md` Schematic.type; a recipe naming an unknown item fails to load with the recipe's name (data-model.md Catalog validation)
- [X] T016 Implement the catalog loader (UTF-16 with BOM) in `mcp/src/gamedata/catalog.ts` until T015 passes, with `data-model.md` Item.form and Schematic.type as closed sets and `data-model.md` Catalog validation (unknown item or building in a recipe is a load error naming the recipe)
- [X] T017 Write failing tests for raw save loading in `mcp/tests/unit/save/parse.test.ts`: objects indexed by class and instance name, lightweight buildable instances expanded with type and transform, per-level taken lists, header fields (session, save version, build, save time)
- [X] T018 Implement raw save loading over the parser in `mcp/src/save/parse.ts` until T017 passes
- [X] T019 Write failing tests for save listing and following in `mcp/tests/unit/save/saves.test.ts` using temporary folders of fixture copies: listing across several folders newest first; unreadable file reported with reason; `data-model.md` SaveRef.followMode `session` moves to a newer file, `pinned` stays; a file modified within the last few seconds that fails to parse is retried once, then reported as being written (research.md R9); parsed results cached by path and modification time
- [X] T020 Implement listing, choosing, following (`data-model.md` SaveRef.followMode: `pinned` or `session`) and the parse cache in `mcp/src/save/saves.ts` until T019 passes
- [X] T021 Implement the MCP server skeleton in `mcp/src/server.ts` (stdio transport; configuration read at startup so a bad variable exits before any tool is offered) and the response helper in `mcp/src/tools/respond.ts` (text summary + structured JSON + `save` SaveRef on every save-reading answer, per contracts/mcp-tools.md)
- [X] T022 Implement the shared `save` argument resolver in `mcp/src/tools/save-arg.ts` (save name → pinned, session or `latest` → following, omitted → last chosen)
- [X] T023 Write `mcp/tests/unit/server-start.test.ts`: starting the built server with one variable removed exits non-zero with that variable's name in the error; and `mcp/tests/unit/read-only.test.ts`: the save, blueprint, game-data and world modules open files for reading only, and a full pass of every tool over the fixtures leaves the fixture folders' file list, sizes and modification times unchanged
- [X] T024 Create the real-data suite harness in `mcp/tests/real/setup.ts`: reads the variables from `.env`, fails loudly naming any that are missing

**Checkpoint**: Foundation ready; `npm run check` green.

---

## Phase 3: User Story 1 - Read a save (Priority: P1) 🎯 MVP

**Goal**: Claude lists saves, chooses or follows one, and reports what is built, rates,
shortfalls, stock and changes between saves.

**Independent Test**: on the fixture saves, counts, recipes, rates and stock match the
hand-checked values in `mcp/tests/fixtures/README.md`.

### Tests for User Story 1 ⚠️

- [X] T025 [P] [US1] Write failing tests for building extraction in `mcp/tests/unit/save/model.test.ts`: counts per type including lightweight buildables; production buildings with recipe, clock speed, amplification, idle state and position (`data-model.md` Building.recipe, Building.clockSpeed, Building.amplification, Building.idle)
- [X] T026 [P] [US1] Write failing tests for rates in `mcp/tests/unit/save/rates.test.ts`: per-item produced and consumed per minute, generators' fuel burned and waste produced, idle buildings excluded, overclock and somersloop amplification applied, `data-model.md` ItemRate.status shortfall/surplus/balanced
- [X] T027 [P] [US1] Write failing tests for stock in `mcp/tests/unit/save/stock.test.ts`: containers, player inventory and dimensional depot separately and in total (`data-model.md` Stock)
- [X] T028 [P] [US1] Write failing tests for save comparison in `mcp/tests/unit/save/compare.test.ts`: built, removed and changed buildings, new unlocks, stock and delivery deltas between two fixture saves of one session (`data-model.md` SaveDiff)
- [X] T029 [P] [US1] Write failing tests for unknown content in `mcp/tests/unit/save/unknown.test.ts`: a building or item missing from the catalog is reported by internal name and does not stop the rest

### Implementation for User Story 1

- [X] T030 [US1] Implement the save model (buildings with `data-model.md` Building.recipe, Building.clockSpeed, Building.amplification, Building.idle; lightweight buildables; unknown content) in `mcp/src/save/model.ts` until T025 and T029 pass
- [X] T031 [US1] Implement per-item rates with `data-model.md` ItemRate.status in `mcp/src/save/rates.ts` until T026 passes
- [X] T032 [P] [US1] Implement stock in `mcp/src/save/stock.ts` until T027 passes
- [X] T033 [P] [US1] Implement save comparison in `mcp/src/save/compare.ts` until T028 passes
- [X] T034 [US1] Implement tools `list_saves` and `choose_save` in `mcp/src/tools/saves.ts` and `whats_built`, `production_rates`, `stock`, `compare_saves` in `mcp/src/tools/factory.ts`, registered in `mcp/src/server.ts`, per contracts/mcp-tools.md
- [X] T035 [US1] Write the real-data test `mcp/tests/real/read-save.real.test.ts`: every real save reads or is reported unreadable with a reason; the largest real save answers `whats_built` in under 20 s; a follow-up answers in under 2 s; `grass_1.11` is newest

**Checkpoint**: User Story 1 works on its own; the server is usable for "what's built and what am I short on".

---

## Phase 4: User Story 2 - Know where the run stands and what to unlock next (Priority: P2)

**Goal**: phase progress, unlocked and locked schematics with costs and prerequisites, and
whole-game lookups.

**Independent Test**: on a fixture save at a known progression point, the phase, deliveries
and unlocks match; `game_info` answers for an item the save never reached.

### World-data spike (blocks phase costs here and all of User Story 3)

- [X] T036 [US2] Create `tools/world-data/WorldData.csproj` (.NET 10, CUE4Parse) and a diagnostic in `tools/world-data/Program.cs` that reads the shipped usmap section by section and reports the first property it cannot read (research.md R3)
- [X] T037 [US2] Fix the usmap reading (local patch to CUE4Parse, or a contributed fix) and confirm the extractor reads one resource node's resource and purity, one drop pod's loot and opening requirement, and one space elevator phase's cost; record the outcome in research.md R3
- [X] T038 [US2] **Gate**: if T037 fails, stop and bring the user the choice in research.md R3 before any further task in this phase or Phase 5
  - Passed 2026-11-25: T037 succeeded (research.md R3), so the choice was not needed.
- [X] T039 [US2] Implement the extractor's output in `tools/world-data/Program.cs`, taking the install from `SATISFACTORY_INSTALL` and the output folder from `SATISFACTORY_WORLD_DATA` and exiting with an error naming either variable when it is missing, blank or not an existing folder: one JSON world file per game build in that folder with `data-model.md` ResourceNode (resource, purity, kind, position), CrashSite (hardDrive, loot, openRequirement), Collectible (kind, position) and PhaseCost
- [X] T040 [US2] Write the extractor's tests in `tools/world-data.Tests/WorldDataTests.cs`: fixture-based unit tests of its output mapping (in the gate) and a real-data test that one known node, crash site and phase from the current build match what the game shows (in the real-data suite); extend `npm run check` in `mcp/package.json` to also run `dotnet build` and the extractor's unit tests, so the single gate covers both
- [X] T041 [P] [US2] Write failing tests for the world loader in `mcp/tests/unit/world/world.test.ts` against a small world fixture `mcp/tests/fixtures/world-sample.json`; a missing world file for the save's build is reported naming the build
- [X] T042 [P] [US2] Implement the world loader in `mcp/src/world/world.ts` until T041 passes
  - Done 2026-11-25: `production_rates` counts extractors when a world file exists for the save's exact game build, and otherwise names the build and the builds on hand. Saves from other builds wait on the parked choice about older saves.

### Tests for User Story 2 ⚠️

- [X] T043 [P] [US2] Write failing tests for progression in `mcp/tests/unit/save/progression.test.ts`: current phase, items required / delivered / remaining (`data-model.md` Progression.phaseItems), completion, unlocked milestones, research and alternates
- [X] T044 [P] [US2] Write failing tests for locked schematics in `mcp/tests/unit/save/locked.test.ts`: every locked milestone, research and alternate with cost, unlocks and prerequisites (`data-model.md` Progression.locked)
- [X] T045 [P] [US2] Write failing tests for game lookups in `mcp/tests/unit/gamedata/info.test.ts`: how an item is made, what uses it, what unlocks it, for content no save has reached

### Implementation for User Story 2

- [X] T046 [US2] Implement progression and locked schematics in `mcp/src/save/progression.ts` until T043 and T044 pass
- [X] T047 [P] [US2] Implement game lookups in `mcp/src/gamedata/info.ts` until T045 passes
- [X] T048 [US2] Implement tools `progression`, `what_to_unlock`, `game_info` in `mcp/src/tools/progression.ts`, registered in `mcp/src/server.ts`
- [X] T049 [US2] Write the real-data test `mcp/tests/real/progression.real.test.ts`: the latest save's phase, deliveries and unlocks match what the game shows (the user confirms the values in game once; the test pins them)
  - 2026-11-27: pinned from the manual save `bot_test_251126-210940` (a new run: phase 0, nothing unlocked, HUB Upgrade 1 the only thing to unlock), which the game shows the same way; built on the 002-builder branch.

**Checkpoint**: User Stories 1 and 2 work independently.

---

## Phase 5: User Story 3 - Find the early-game wins (Priority: P3)

**Goal**: nearest crash sites with loot and requirements, sink advice and the coupon shop,
nearest free nodes and uncollected collectibles.

**Independent Test**: on an early-game fixture save with the world fixture, nearest crash
sites, loot, requirements, sink values and nearest nodes match.

**Depends on**: T036–T042 (world data).

### Tests for User Story 3 ⚠️

- [x] T050 [P] [US3] Write failing tests for crash-site state in `mcp/tests/unit/save/crash-sites.test.ts`: opened and looted from the save's present objects and taken lists, nearest unopened first with distance in metres, exact loot where the save holds each pool's roll (`mDismantleRefundsIndex`) and the possible bundles with odds where it does not, a site with an unknown requirement still listed with that part marked unknown (`data-model.md` CrashSiteState)
- [x] T051 [P] [US3] Write failing tests for sink advice in `mcp/tests/unit/save/sink.test.ts`: points and coupons from the save, held items and nearby unlooted loot ranked by points, shop items with prices marked bought (`data-model.md` SinkStanding)
- [x] T052 [P] [US3] Write failing tests for node and collectible state in `mcp/tests/unit/save/finds.test.ts`: a node is tapped when an extractor references it; collectibles collected when on a taken list; nearest by kind with `data-model.md` ResourceNode.purity filtering and Collectible.kind

### Implementation for User Story 3

- [x] T053 [US3] Implement crash-site state in `mcp/src/save/crash-sites.ts` until T050 passes
- [x] T054 [P] [US3] Implement sink advice and the shop in `mcp/src/save/sink.ts` until T051 passes
- [x] T055 [P] [US3] Implement node and collectible state in `mcp/src/save/finds.ts` until T052 passes
- [x] T056 [US3] Implement tools `crash_sites`, `sink_advice`, `coupon_shop`, `nearest_nodes`, `nearest_collectibles` in `mcp/src/tools/finds.ts`, registered in `mcp/src/server.ts`
- [x] T057 [US3] (on the new run's manual save, since `grass_1.11` is on a build without world data here; values pinned, your check in game is open item G10) Write the real-data test `mcp/tests/real/finds.real.test.ts`: on the earliest `grass_1.11` save, the nearest crash sites, their loot and requirements, and the coupon count match what the game shows (the user confirms the values in game once; the test pins them)

**Checkpoint**: Stories 1–3 work; the early-game opening is covered.

---

## Phase 6: User Story 4 - Keep power grids and belts healthy (Priority: P4)

**Goal**: power per grid with headroom; belts flagged when planned flow exceeds capacity.

**Independent Test**: on fixtures with a known overloaded grid and belt, exactly those are flagged.

### Tests for User Story 4 ⚠️

- [x] T058 [P] [US4] (the mid fixture already has one: no new fixture) Add a real save with an overloaded power grid to `mcp/tests/fixtures/manifest.json` and rebuild fixtures; write failing tests for power grids in `mcp/tests/unit/save/power.test.ts`: grids split by unconnected wiring and open switches, generators and capacity, consumption, batteries, headroom, totals (`data-model.md` PowerGrid)
- [x] T059 [P] [US4] (v12-tier1 and mid already have them: no new fixture) Add a real save with an overloaded belt to `mcp/tests/fixtures/manifest.json` and rebuild fixtures; write failing tests for belt flow in `mcp/tests/unit/save/logistics.test.ts`: planned flow follows splitters (even split unless filtered or programmed), mergers and storage; overloaded belts flagged with tier, capacity, flow and position; loops reported as unknown (`data-model.md` LogisticsLine.kind `belt`, LogisticsLine.plannedFlowPerMin)

### Implementation for User Story 4

- [x] T060 [P] [US4] Implement power grids in `mcp/src/save/power.ts` until T058 passes
- [x] T061 [P] [US4] Implement the belt graph and capacity check (`data-model.md` LogisticsLine.kind `belt`, LogisticsLine.plannedFlowPerMin) in `mcp/src/save/logistics.ts` until T059 passes
- [x] T062 [US4] Implement tools `power_grids` and `bottlenecks` in `mcp/src/tools/health.ts`, registered in `mcp/src/server.ts`
- [x] T063 [US4] Write the real-data test `mcp/tests/real/health.real.test.ts`: every real save's grids and belts compute without error; one known overloaded belt in a real save is flagged

**Checkpoint**: Stories 1–4 work.

---

## Phase 7: User Story 5 - Browse and inspect the blueprint library (Priority: P5)

**Goal**: search, contents, scores, copies and buildable-now across the game's folders and the repo's library.

**Independent Test**: on fixture blueprints, search results, contents, rates, costs and scores match.

### Tests for User Story 5 ⚠️

- [x] T064 [P] [US5] Write failing tests for the blueprint index in `mcp/tests/unit/blueprints/index.test.ts`: game session folders and repo sections indexed, text and produced-item search, missing pair file reported incomplete, locations per blueprint (`data-model.md` Blueprint.locations, Blueprint.complete)
- [x] T065 [P] [US5] Write failing tests for blueprint contents and scores in `mcp/tests/unit/blueprints/scores.test.ts`: buildings, recipes, per-minute inputs and outputs, build cost, and the three scores (`data-model.md` BlueprintScores), with search results sortable by each score
- [x] T066 [P] [US5] Write failing tests for copies and buildable-now in `mcp/tests/unit/blueprints/copies.test.ts`: identical vs differing copies and how; covered or short per item against inventory and depot

### Implementation for User Story 5

- [x] T067 [US5] Implement the index in `mcp/src/blueprints/index.ts` until T064 passes
- [x] T068 [US5] Implement contents and scores in `mcp/src/blueprints/scores.ts` until T065 passes
- [x] T069 [P] [US5] Implement copies and buildable-now in `mcp/src/blueprints/copies.ts` until T066 passes
- [x] T070 [US5] Implement tools `search_blueprints`, `blueprint_details`, `can_build_blueprint` in `mcp/src/tools/blueprints.ts`, registered in `mcp/src/server.ts`
- [x] T071 [US5] Write the real-data test `mcp/tests/real/blueprints.real.test.ts`: all real blueprints index in under 60 s, each readable or incomplete

**Checkpoint**: Stories 1–5 work.

---

## Phase 8: User Story 6 - Plan production for a target (Priority: P6)

**Goal**: plans for one or more targets, minimising raw resources by default or machines or power on request.

**Independent Test**: reference targets match hand-checked answers from the game data.

### Tests for User Story 6 ⚠️

- [x] T072 [P] [US6] Write failing tests for the planner in `mcp/tests/unit/planner/planner.test.ts`: reference targets (hand-checked) for machines, clock speeds, raw inputs and power; each `data-model.md` PlanRequest.goal (raw, machines, power) picks the expected recipes; PlanRequest.recipeSet `unlocked` uses only a save's unlocks; use/avoid honoured; blocked target names the item and the unlocking schematic; two targets share intermediates; a quantity over a time window plans the equivalent per-minute rate

### Implementation for User Story 6

- [x] T073 [US6] Implement the recipe graph and HiGHS linear program, honouring `data-model.md` PlanRequest.goal and PlanRequest.recipeSet, in `mcp/src/planner/planner.ts` until T072 passes
- [x] T074 [US6] Implement tool `plan_production` in `mcp/src/tools/planner.ts`, registered in `mcp/src/server.ts`
- [x] T075 [US6] Write the real-data test `mcp/tests/real/planner.real.test.ts`: planning everything the latest save's current phase still needs, over two hours, returns a plan using the install's full game data

**Checkpoint**: Stories 1–6 work.

---

## Phase 9: User Story 7 - See the layout as a map (Priority: P7)

**Goal**: top-down images and position data with region, floor, categories, highlights, and nodes, crash sites and collectibles marked.

**Independent Test**: fixture maps place things at known positions; each option changes the image as expected.

### Tests for User Story 7 ⚠️

- [x] T076 [P] [US7] Write failing tests for map scene building in `mcp/tests/unit/map/scene.test.ts`: items in a region, floors found from foundation heights, height-range filter, category show/hide, highlight by type, recipe or item, nodes/crash sites/collectibles marked taken or free (`data-model.md` MapRequest.view `top`, MapRequest.heightRange, MapRequest.categories)
- [x] T077 [P] [US7] Write failing tests for rendering in `mcp/tests/unit/map/render.test.ts`: deterministic SVG for a fixed scene (snapshot), PNG produced with scale and north marker

### Implementation for User Story 7

- [x] T078 [US7] Implement scene building (`data-model.md` MapRequest.view `top`, MapRequest.heightRange, MapRequest.categories) in `mcp/src/map/scene.ts` until T076 passes
- [x] T079 [US7] Implement SVG rendering and PNG output in `mcp/src/map/render.ts` until T077 passes
- [x] T080 [US7] Implement tools `map_image` and `map_data` in `mcp/src/tools/map.ts`, registered in `mcp/src/server.ts`
- [x] T081 [US7] (rendered: `artifacts/maps/`, open item G11) Render the latest real save's main base (full, one floor, highlighted) into `artifacts/maps/` for the user's visual check

**Checkpoint**: Stage 1 complete (Stories 1–7).

---

## Phase 10: User Story 8 - Fluids, trucks, drones and side views (Priority: P8)

**Goal**: pipe capacity checks, truck and drone routes with rates, station-fed belts, side views.

**Independent Test**: fixtures with a known overloaded pipe and known truck and drone routes; a side view of a multi-floor build.

- [x] T082 [P] [US8] Write failing tests for pipes in `mcp/tests/unit/save/pipes.test.ts` (`data-model.md` LogisticsLine.kind `pipe`)
- [ ] T083 [P] [US8] (waits: none of the user's saves checked has trucks or drones to build and test against) Write failing tests for truck and drone routes in `mcp/tests/unit/save/transport.test.ts`: stops, cargo, vehicles, rate or unknown, station-fed belts use the rate (`data-model.md` TransportRoute.kind `truck`, `drone`)
- [x] T084 [P] [US8] Write failing tests for side views in `mcp/tests/unit/map/side.test.ts` (`data-model.md` MapRequest.view side-north/south/east/west)
- [x] T085 [US8] Extend `mcp/src/save/logistics.ts` to pipes (`data-model.md` LogisticsLine.kind `pipe`) until T082 passes
- [ ] T086 [US8] Implement truck and drone routes (`data-model.md` TransportRoute.kind `truck`, `drone`) in `mcp/src/save/transport.ts` until T083 passes
- [x] T087 [US8] Implement side views (`data-model.md` MapRequest.view side-north/south/east/west) in `mcp/src/map/scene.ts` and `mcp/src/map/render.ts` until T084 passes
- [ ] T088 [US8] (in part, 2026-11-27: `bottlenecks` checks pipes, `map_image` draws them, the real-data test computes every session's pipes; `transport_routes` waits with T083) Implement tool `transport_routes` in `mcp/src/tools/transport.ts`; extend `bottlenecks` and `map_image`; real-data test in `mcp/tests/real/stage2.real.test.ts`

**Checkpoint**: Stage 2 complete.

---

## Phase 11: User Story 9 - Trains and nuclear (Priority: P9)

**Goal**: train routes with rates; nuclear fuel, waste and storage time.

**Independent Test**: fixtures with a known train route and a known nuclear setup.

- [x] T089 [P] [US9] (as the real-data test `mcp/tests/real/transport.real.test.ts`, pinned on grass_1.11's three trains, since no fixture save has trains) Write failing tests for train routes in `mcp/tests/unit/save/trains.test.ts` (`data-model.md` TransportRoute.kind `train`)
- [ ] T090 [P] [US9] Write failing tests for nuclear in `mcp/tests/unit/save/nuclear.test.ts`: fuel and waste per minute, waste stored and where, time until full
- [x] T091 [US9] Extend `mcp/src/save/transport.ts` to trains (`data-model.md` TransportRoute.kind `train`) until T089 passes
- [ ] T092 [US9] Implement nuclear in `mcp/src/save/nuclear.ts` until T090 passes
- [ ] T093 [US9] Implement tool `nuclear` in `mcp/src/tools/nuclear.ts`; extend `transport_routes`; real-data test in `mcp/tests/real/stage3.real.test.ts`

**Checkpoint**: Stage 3 complete.

---

## Phase 12: User Story 10 - Know what installed mods add (Priority: P10)

**Goal**: modded buildings, items and recipes treated like base-game content, labelled by mod.

**Independent Test**: with a mod that adds a building and a recipe installed, both appear in lookups, save counts and plans.

- [ ] T094 [US10] Extend the extractor in `tools/world-data/Program.cs` to read each installed mod's paks under the install's `FactoryGame/Mods/` and write its items, buildings and recipes into a mods file; unreadable mods listed by name
- [ ] T095 [P] [US10] Write failing tests for merging mod content into the catalog in `mcp/tests/unit/gamedata/mods.test.ts`: mod label on each entry, unreadable mod reported, no mods means base game only
- [ ] T096 [US10] Implement the merge in `mcp/src/gamedata/mods.ts` until T095 passes
- [ ] T097 [US10] Real-data test in `mcp/tests/real/mods.real.test.ts` with the user's mod profile installed (the user installs it through the mod manager; the test fails loudly, naming the missing mods folder, until then)

**Checkpoint**: Stage 4 complete.

---

## Phase 13: Polish & Cross-Cutting Concerns

- [x] T098 [P] Write `mcp/README.md`: what the server does, the variables, running the gate and the real-data suite, registering with Claude Code, regenerating world data after a game update
- [x] T099 [P] Update the layout table in `README.md` and the working rules in `CLAUDE.md` for `mcp/` and `tools/world-data/`
- [x] T100 Audit `mcp/tests/fixtures/` for account identifiers before the repo goes public (research.md R10)
  - Audited 2026-11-27: no Steam ID, Steam-style 64-bit id, or value from the real saves' player identity block in any of the 23 fixture files (saves and blueprints read whole); only session and save names reappear.
- [ ] T101 With the user's go-ahead, register the server with Claude Code at user scope per quickstart.md, then run quickstart.md's conversation checks in a new session and record the results
  - Registered 2026-11-25 with the user's go-ahead (runs from source, reads `mcp/.env`); `claude mcp get` shows it connected, and a client started with the registered command answered list_saves, choose_save latest, whats_built, production_rates and stock against the real saves. The conversation checks wait for the end of the feature.

---

## Dependencies & Execution Order

### Phase dependencies

- **Setup (Phase 1)** → **Foundational (Phase 2)** → user stories.
- **US1** depends only on Foundational.
- **US2** depends on Foundational; its phase-cost answers depend on the world-data spike (T036–T042) inside its phase.
- **US3** depends on T036–T042.
- **US4, US5, US6** depend only on Foundational (US6's "limit to unlocked" uses US2's unlock reading from `mcp/src/save/progression.ts`; without it, `recipeSet: unlocked` reports that progression is unavailable).
- **US7** depends on Foundational; node, crash-site and collectible layers need US3.
- **US8** extends US4 (logistics) and US7 (map). **US9** extends US8 (transport). **US10** extends the extractor (T039) and the catalog (T016).
- **Polish** after the stories in scope.

### Within each story

Tests first and failing → domain module → tool → real-data test. The gate stays green at every commit.

## Parallel Opportunities

- Setup: T003–T006 together.
- Foundational: T012–T014 alongside T010–T011; T013/T014 independent of save work.
- Within a story, the `[P]` test tasks together, then `[P]` implementation tasks on different files.
- Across stories after Foundational: US1, US4, US5 and US6 touch different modules and can proceed side by side; the spike (T036–T040) can run alongside US1.

### Parallel example: User Story 1

```text
T025 model.test.ts | T026 rates.test.ts | T027 stock.test.ts | T028 compare.test.ts | T029 unknown.test.ts
then T032 stock.ts | T033 compare.ts alongside T030 → T031
```

## Implementation Strategy

### MVP first

1. Phase 1 and Phase 2.
2. Phase 3 (US1). **Stop and validate**: the gate, the real-data test, and a real conversation ("what's built, what am I short on").
3. The world-data spike (T036–T038), because it decides US2's phase costs and all of US3.

### Incremental delivery

Then US2 → US3 → US4 → US5 → US6 → US7 (Stage 1 complete), then US8, US9, US10. Each story adds tools without changing earlier answers.
