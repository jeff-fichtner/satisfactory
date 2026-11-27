---

description: "Task list for the Builder"
---

# Tasks: Builder

**Input**: Design documents from `specs/002-builder/`

**Prerequisites**: [plan.md](plan.md), [spec.md](spec.md), [research.md](research.md),
[data-model.md](data-model.md), [contracts/mcp-tools.md](contracts/mcp-tools.md),
[quickstart.md](quickstart.md)

**Tests**: Included. The constitution (Principle VI) and the spec require tests against real
game data: unit tests on checked-in fixtures (in the gate), the extractor's tests, a real-data
suite that builds copies of real saves into temporary folders, and one in-game check by the
user per new kind of thing. Within each story, tests are written first and must fail before
the implementation.

**Organization**: Tasks are grouped by user story in the spec's priority order. Each story is
independently testable. Paths are relative to the repository root; the server lives in `mcp/`,
the extractor in `tools/world-data/`.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: Which user story this task belongs to (US1–US5)
- **Manual**: a step only the user can do in the game (quickstart step 4)

---

## Phase 1: Setup

**Purpose**: confirm the approach in game and add the fixtures every story uses.

- [ ] T001 Record the user's in-game result of spike 2 (the `bot_test AI test 2` copy: a powered miner → smelter → container line on 16 foundations) in `specs/002-builder/research.md` R5, R6 and R7
  - 2026-11-26: the user saw no machines on loading it; they stand about 150 m from the spawn and about 3 m below it. Replaced by `bot_test AI 3` (open item G4), the same line made by the builder near the spawn; its result goes into R5–R7 instead.
- [ ] T002 **Gate**: if spike 2 shows belts that do not carry, machines without power or foundations that do not appear, stop and bring the user the finding and the options before any task in Phase 2
- [X] T003 [P] Add the new run's newest save (build 520140) to `mcp/tests/fixtures/manifest.json` as `new-run.sav` and generate it with `mcp/scripts/make-fixtures.ts` (account identifiers scrubbed and checked); describe it in `mcp/tests/fixtures/README.md`
  - Done 2026-11-26 from the manual save `bot_test_251126-210940` (autosaves are overwritten, so a fixture from one cannot be re-created). The new run has nothing unlocked, so `v12-tier1.sav` (a 1.2 run at Tier 1, save version 60) was added for placing unlocked buildings.
- [X] T004 [P] Write `mcp/scripts/make-game-objects.ts`, which copies one real belt, lift, splitter, merger, power pole, wire, miner, smelter, constructor, biomass burner and storage container (each with its components) and one foundation instance from a configured save into `mcp/tests/fixtures/game-objects.json`, refusing any object that carries a player name or account id; generate the fixture from the user's `grass_1.11` save and record its source in `mcp/tests/fixtures/manifest.json`

---

## Phase 2: Foundational (blocks every story)

**Purpose**: buildables data from the game files, property makers, and writing copies.

- [X] T005 [P] Write failing extractor tests in `tools/world-data.Tests/BuildablesTests.cs` against a fixture cut from the game's building assets (smelter, constructor, miner, storage container, biomass burner, power pole, belt, 8×4 foundation): each record's `data-model.md` Buildable.components with Component.position, Component.yaw and Component.direction (in, out, any), Buildable.clearance with Box.kind (solid, soft), Buildable.size for structural pieces, Buildable.kind and Buildable.buildRecipe, and Buildable.maxLength for belts, lifts and wires where the game files define it; a port without a position is reported as a problem naming the class
  - Done 2026-11-26. Kind, build recipe and size are not extracted: kind and build recipe come from the game's Docs export (the catalog), and a structural piece's size is its clearance box. Belt, lift and wire length limits are not in the asset files (native defaults); the belt limit is in the shipped headers (5600 cm) and the wire limit is measured from the user's saves when power is built. A part attached to a component the class lacks is the problem reported; a native port without a position is a belt or lift end, placed by the belt's shape.
- [X] T006 Implement `tools/world-data/BuildablesReader.cs` and add the buildables section to `tools/world-data/WorldFile.cs` and the `extract` and `fixture` commands in `tools/world-data/Program.cs` until T005 passes
- [X] T007 Add real-data checks to `tools/world-data.Tests/RealGameTests.cs`: the smelter's input port 3 m ahead at 1 m height and output 2 m behind, the miner's output 8 m ahead, the 8×4 foundation ±4 m square and 4 m high, and every Tier 0–2 buildable present with at least one solid box
- [X] T008 Re-extract the world file for build 520140 and extend `mcp/scripts/make-world-sample.ts` to keep the buildables of the Tier 0–2 types; regenerate `mcp/tests/fixtures/world-sample.json`
- [X] T009 [P] Write failing tests in `mcp/tests/unit/world/world.test.ts` for the buildables section: lookup by class, ports in order, a malformed record refused naming the class (`data-model.md` Buildable, Component, Box validation)
- [X] T010 Extend `mcp/src/world/world.ts` to load and validate the buildables section until T009 passes
- [X] T011 [P] Write failing tests in `mcp/tests/unit/build/props.test.ts`: every property the builder makes (object reference, array of references, struct, spline points, inventory stack, float, int) has the same type tree as the game's own property in `mcp/tests/fixtures/game-objects.json`
- [X] T012 Implement the property makers in `mcp/src/build/props.ts` until T011 passes
- [X] T013 [P] Write failing tests in `mcp/tests/unit/build/copy.test.ts`: a copy goes into the base save's folder as `<session>_ai_<n>.sav` with header name `<session> AI <n>` and the next free `n` (`data-model.md` Copy.fileName, Copy.saveName); nothing appears when the read-back finds an object missing or different; an existing file is never replaced; the base save and every other file in the folder are byte-for-byte unchanged; an interrupted write leaves no `.sav`
- [X] T014 Implement `mcp/src/build/copy.ts` (write `.writing`, parse it back, compare every added object, rename; report) until T013 passes

**Checkpoint**: the builder can make objects from game data and write a checked copy.

---

## Phase 3: User Story 1 - Place buildings into a copy of the save (Priority: P1) 🎯 MVP

**Goal**: place standalone buildings with recipes and clock speeds at chosen spots, preview
them, write the copy.

**Independent Test**: place a smelter and a constructor with recipes into a copy of
`new-run.sav`; read it back and find both with recipe, position and rotation; the fixture is
unchanged. Once, the user loads such a copy of the real save.

### Tests for User Story 1

- [X] T015 [P] [US1] Write failing tests in `mcp/tests/unit/build/objects.test.ts`: a buildable becomes an entity and one component per `data-model.md` Buildable.components entry, named `<class>_<n>` with fresh numbers, with Placement.recipe, Placement.clockSpeed (default 1) and the built-with recipe set, and the parent subsystem reference the game uses
- [X] T016 [P] [US1] Write failing tests in `mcp/tests/unit/build/geometry.test.ts`: quarter-turn rotation of positions (`data-model.md` Placement.yaw: 0, 90, 180 or 270; anything else refused), ports in world space, solid boxes in world space, overlap between boxes, and soft boxes ignored
- [X] T017 [P] [US1] Write failing tests in `mcp/tests/unit/build/unlocks.test.ts`: a building is unlocked when a purchased schematic unlocks its build recipe; a recipe likewise; the build cost is the build recipe's ingredients; cost is taken from the player's inventory first, then the depot; a shortfall names each item, the amount short and any storage container holding more (`data-model.md` Copy.cost taken)
- [X] T018 [P] [US1] Write failing tests in `mcp/tests/unit/build/layout.test.ts` for placements: every refusal in `data-model.md` Layout validation (unsupported or locked class, locked recipe or wrong building, overlap with the save or within the layout, cost above inventory and depot) names the objects and blocks building; positions given relative to the player, a node or a building resolve to world space
- [X] T019 [P] [US1] Write failing tests in `mcp/tests/unit/build/preview.test.ts`: the top and side pictures are PNGs showing every placement's box, and the same layout gives the same picture

### Implementation for User Story 1

- [X] T020 [US1] Implement `mcp/src/build/objects.ts` until T015 passes
- [X] T021 [P] [US1] Implement `mcp/src/build/geometry.ts` until T016 passes
- [X] T022 [P] [US1] Implement `mcp/src/build/unlocks.ts` until T017 passes
- [X] T023 [US1] Implement `mcp/src/build/layout.ts` (placements → Layout with counts, power, cost, refusals and shortfalls; `data-model.md` Layout.refusals, Layout.shortfalls; the base SaveRef from the newest save of the session or a named save) until T018 passes
- [X] T024 [P] [US1] Implement `mcp/src/build/preview.ts` until T019 passes
- [X] T025 [US1] Implement tools `buildable_types`, `plan_placements` and `build` in `mcp/src/tools/build.ts` (layouts held in memory by id together with the base save as read at planning time; `build` writes on that base, says when a newer save of the session exists, and reports the Copy with what to look at in game), registered in `mcp/src/app.ts`; extend `mcp/tests/unit/read-only.test.ts` so every tool but `build` leaves the save folders unchanged and `build` adds exactly one file
- [X] T026 [US1] Write `mcp/tests/unit/tools/build.test.ts`: plan and build two smelters and a constructor in a copy of `new-run.sav` through the tools, read the copy with `whats_built`, and find them with recipes and positions
  - Done 2026-11-26 on `v12-tier1.sav` (the new run has nothing unlocked): its player cannot pay for a constructor, so the test plans that and sees it refused, then builds two smelters and a storage container.
- [X] T027 [US1] Write the real-data test `mcp/tests/real/build.real.test.ts`: build two smelters into a copy of the newest real save in a temporary folder; read back; the save folder's file list, sizes and times are unchanged
  - Done 2026-11-26. The newest real save on a build with world data is the new run, with nothing unlocked: the suite writes a copy of it and reads it back whole, and checks that planning two smelters names the lock; the build path runs once a real save has smelters unlocked.
- [ ] T028 [US1] Manual: the user loads a copy with standalone machines built from a description and confirms it loads with the machines where the preview showed them
  - 2026-11-26: `bot_test AI 1` (five machines made from the game's data, written by script) loads and looks fine, per the user. Building from a description and checking against the preview is still to do.

**Checkpoint**: User Story 1 works on its own.

---

## Phase 4: User Story 2 - Build on the grid: foundations, walls and floors (Priority: P2)

**Goal**: floors on the world grid, machines flush on them, walls and roofs from what is
unlocked.

**Independent Test**: a two-floor slab with machines on each floor in a copy of `new-run.sav`;
every foundation on the grid, every machine flush with its floor. Once, the user loads it.

### Tests for User Story 2

- [X] T029 [P] [US2] Write failing tests in `mcp/tests/unit/build/floors.test.ts`: a slab of a given size and corner snaps to the world grid (centres on multiples of 8 m, tops on whole metres); a second floor's height clears the tallest solid box below; machines stand on the floor top to within 1 cm; walls go on the slab's outer edges with a gap wherever a belt crosses; walls and roofs only from pieces the save has unlocked (`data-model.md` Floor.walls, Floor.roof, Floor.top height)
- [X] T030 [P] [US2] Extend `mcp/tests/unit/build/objects.test.ts`: structural pieces become lightweight instances under their type entry, adding the entry when the save has none, with the colour swatch and built-with recipe the game uses

### Implementation for User Story 2

- [X] T031 [US2] Implement lightweight instances in `mcp/src/build/objects.ts` until T030 passes
- [X] T032 [US2] Implement `mcp/src/build/floors.ts` and accept `floors` in `plan_placements` in `mcp/src/tools/build.ts` until T029 passes
- [X] T033 [US2] Extend `mcp/tests/unit/tools/build.test.ts`: plan and build a two-floor slab with machines into a copy of `new-run.sav`; check grid positions and flush placement (within 1 cm) on read-back
- [ ] T034 [US2] Manual: the user loads a copy with a two-floor slab and machines and confirms it looks right
  - 2026-11-26: `bot_test AI 2` (written by script) is good and the right direction, per the user. Building one from a description and checking against the preview is still to do.

**Checkpoint**: User Stories 1 and 2 work on their own.

---

## Phase 5: User Story 3 - Connect it so it runs (Priority: P3)

**Goal**: miners on nodes, belts, lifts, splitters, mergers, power and power plants, so the
copy runs when loaded.

**Independent Test**: a miner → smelter → constructor line with belts and power in a copy of
`new-run.sav`; every joint names both sides, every machine is wired to a source, and the
advisor's rates on the copy match the plan. Once, the user loads it and sees items flow.

### Tests for User Story 3

- [X] T035 [P] [US3] Write failing tests in `mcp/tests/unit/build/belts.test.ts`: a straight belt between two ports has its spline relative to its start with the tangents the game writes; both joints name each other; a height change adds a lift; a row of machines gets one feed belt with a splitter before each input and outputs joined through mergers; a flow above the belt tier is split or refused (`data-model.md` Link.belt tier)
- [X] T036 [P] [US3] Write failing tests in `mcp/tests/unit/build/power.test.ts`: wires join power connections through poles within the game's wire length limit (from the buildables data), each connection lists its wires, power drawn against supplied is reported, a shortfall adds burners beside the existing ones with their fuel per minute, and a power plant for a stated load holds enough of the best unlocked generator fed from one belt divided across them
- [X] T037 [P] [US3] Extend `mcp/tests/unit/build/layout.test.ts`: an extractor stands on its node's position, bound to the node; a node with an extractor, or one the world data lacks, is refused by name (`data-model.md` Placement.node)

### Implementation for User Story 3

- [X] T038 [US3] Implement `mcp/src/build/belts.ts` and accept `links` in `plan_placements` until T035 passes
- [X] T039 [US3] Implement `mcp/src/build/power.ts`, accept `power` in `plan_placements`, and add `plan_power_plant` to `mcp/src/tools/build.ts` until T036 passes
- [X] T040 [US3] Implement extractors on nodes in `mcp/src/build/layout.ts` until T037 passes
  - Extractors stand 2 m above their node (the user's miners in v12-tier1 stand 1.9 to 2 m above theirs).
- [X] T041 [US3] After each write, run the advisor's production rates on the copy and the layout's belt-load and power checks, and report any difference from the plan, overload or shortfall in the Copy (`data-model.md` Copy.checks) in `mcp/src/build/copy.ts`
  - The copy's production and consumption beyond its base save are compared item by item with the plan (0.1%); belt load is checked when planning (a link above the belt's speed is refused); the power report gives supply, draw, what the layout adds and any shortfall, naming generators the game data does not list (the HUB's burners).
- [X] T042 [US3] Extend `mcp/tests/unit/tools/build.test.ts`: plan and build a powered miner → smelter → constructor line into a copy of `new-run.sav`; `production_rates` on the copy matches the plan
  - Built on v12-tier1 as a powered smelter feeding a storage container: its player cannot pay for a miner, which costs a Portable Miner.
- [ ] T043 [US3] Manual: the user loads a copy with a connected, powered line and confirms items flow and machines run
  - 2026-11-26: `bot_test AI 3` is good apart from heights, per the user: the miner hung on folded legs 2 m up, and what followed it floated and clipped into rocks. Miners now carry leg lengths (open item G4); `bot_test AI 4` rechecks it (G5).

**Checkpoint**: User Stories 1–3 work on their own.

---

## Phase 6: User Story 4 - Describe it, see it, then build it (Priority: P4)

**Goal**: item + rate + location → machines, layout, preview; adjust; build.

**Independent Test**: "60 iron plates a minute at a node, one floor" gives machine counts
matching the hand-worked math, belts within their tier, and a copy that passes Stories 1–3's
checks.

### Tests for User Story 4

- [X] T044 [P] [US4] Write failing tests in `mcp/tests/unit/build/goal.test.ts`: production math from the game's recipes (machines, equal clock speeds, raw inputs per minute) for iron plates, reinforced plates and screws, hand-worked in the test; only unlocked recipes; per-item recipe overrides (`data-model.md` BuildRequest.goal)

### Implementation for User Story 4

- [X] T045 [US4] Implement `mcp/src/build/goal.ts` until T044 passes
- [x] T046 [US4] (done 2026-11-27: two-ingredient rows and goal trees; the fastest belt unlocked and parallel lines when one belt cannot carry the goal, on the 003 branch; miners come with 003's sites, so plan_goal leaves raw feeds open, decision A9) Add `plan_goal` to `mcp/src/tools/build.ts`: math → rows of machines on floors with manifolds, miners on the nearest free nodes of the input resources, and power, as one Layout
  - Done 2026-11-26 as one line: a row per stage side by side west to east, each feeding the next by a curved belt, into a storage container, on one floor, with power when asked. Left: stages of more than one ingredient (assemblers), lines faster than one belt (split across belts), and miners on the nearest free nodes; the answer says where the raw input feeds in.
- [X] T047 [US4] Extend `mcp/tests/unit/tools/build.test.ts`: `plan_goal` for 60 iron plates a minute, changed once (another floor) giving a new layout id, then built; the copy's rates match
  - The Tier 1 fixture has no splitters unlocked and a Mk.1 belt carries 60, so the tools test checks 30 plates a minute for its math and its refusal; planning with everything unlocked, building into a copy and matching its rates is in `goal-layout.test.ts`.
- [X] T048 [US4] Add a timing test to `mcp/tests/unit/tools/build.test.ts`: a 50-machine layout with floors, belts and power is planned in under 10 s and built, read back and checked in under 1 minute
  - In `goal-layout.test.ts`: 50 smelters in five rows with their belts, splitters and mergers.
- [ ] T049 [US4] Manual: in a new Claude Code session, the user describes a goal, adjusts it once, builds it and loads a working copy without placing anything by hand

**Checkpoint**: User Stories 1–4 work on their own.

---

## Phase 7: User Story 5 - Stamp a blueprint from the library (Priority: P5)

**Goal**: put an existing blueprint at a spot and rotation.

**Independent Test**: stamp a fixture blueprint into a copy of `new-run.sav` at each quarter
turn; every object keeps its relative position.

### Tests for User Story 5

- [x] T050 [P] [US5] Write failing tests in `mcp/tests/unit/build/stamp.test.ts`: every object of a fixture blueprint is renamed with references between them rewritten, rotated about the blueprint's centre in quarter turns and moved onto the grid, every object's position relative to the others kept within 1 cm (`data-model.md` Stamp.objects); properties stored in an older format are rebuilt with the property makers; a type the builder cannot make is refused by name

### Implementation for User Story 5

- [x] T051 [US5] Implement `mcp/src/build/stamp.ts` and `plan_stamp` in `mcp/src/tools/build.ts` until T050 passes, finding the blueprint by key in the game's blueprint session folders (`SATISFACTORY_BLUEPRINT_DIR`) and the repo's library (`SATISFACTORY_REPO_BLUEPRINTS`), and asking which when the key exists in more than one place with different contents
- [ ] T052 [US5] Manual (copy written: `bot_test AI 9`, open item G9): the user loads a copy with a stamped blueprint and confirms it looks as it does in the game

**Checkpoint**: all stories work on their own.

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T053 [P] Write the builder section of `mcp/README.md`: what it does, the copy naming, the in-game check, re-extracting after a game update
- [X] T054 [P] Update the layout table in `README.md` and the working rules in `CLAUDE.md` for building through save copies
- [X] T055 [P] Audit the new fixtures for account identifiers (`mcp/tests/fixtures/new-run.sav`, `game-objects.json`) and record the check in `mcp/tests/fixtures/README.md`
  - `make-fixtures.ts` scrubs and re-reads `new-run.sav` and `v12-tier1.sav` clean (8 identifiers each); `make-game-objects.ts` refuses any object carrying an identifier and found none. Recorded in `mcp/tests/fixtures/README.md`.
- [X] T056 Run quickstart steps 1–3 and record the results in `specs/002-builder/quickstart.md`

---

## Phase 9: Walkable, clean layouts (FR-018, decided 2026-11-26)

- [X] T057 Write failing tests in `mcp/tests/unit/build/walkways.test.ts`: rows, banks and goal lines leave every machine reachable along a walkway at least 4 m wide that no belt crosses at walking height and no pole stands in; a request may put walkways beside rows, down the middle or raised, and the check holds for each
- [X] T058 Implement walkways in `rows.ts`, `goal.ts` and the layout check until T057 passes (front and back lanes; a belt across one is refused)
- [x] T063 Raised and middle walkways, and a belt that would cross a walkway lifted over it rather than refused; tests first
- [X] T059 Power along rows in `connect.ts`: wires overhead along each row from poles at row ends or on walls, in place of a pole beside every machine; tests first
- [X] T060 Belts square to the grid in `belts.ts`: straight runs along grid axes, turning at right angles with the game's 2 m bends (an L or an S in one belt), sloping straight up to 35°; a curve only where no square route fits. Belts crossing a walkway move to T058
- [X] T061 Machines stand on foundations: a placement other than an extractor that is not on a floor gets a slab under it on the world grid; tests first
- [ ] T062 Manual: the user walks a built line and confirms its walkways, belts and power read clean

---

## Dependencies & Execution Order

- **Setup (Phase 1)**: T001–T002 first: spike 2's in-game result gates everything after it.
  T003 and T004 can run together.
- **Foundational (Phase 2)**: depends on Setup; blocks all stories. The extractor tasks
  (T005–T008) and the property and copy tasks (T011–T014) are independent of each other.
- **US1** depends on Foundational. **US2** and **US3** depend on US1's objects, geometry and
  layout. **US4** depends on US3 (it places connected, powered lines). **US5** depends on US1
  and US2.
- The advisor's world loader (`mcp/src/world/world.ts`) and save store are reused; nothing
  here waits on the advisor's unbuilt stories.

## Parallel Opportunities

- T003 ∥ T004; T005 ∥ T009 ∥ T011 ∥ T013 (tests in different files).
- Within US1: T015–T019 together, then T021 ∥ T022 ∥ T024.
- Within US3: T035–T037 together.

## Implementation Strategy

1. Setup with spike 2's gate, then Foundational.
2. US1 (MVP): standalone machines in a checked copy; the user's first in-game check.
3. US2 then US3: floors, then connected lines. After US3 the builder makes working factories.
4. US4: the describe → see → build loop the project is for.
5. US5: blueprints, last, because of the older-format risk (research R13).
