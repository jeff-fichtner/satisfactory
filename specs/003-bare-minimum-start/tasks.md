# Tasks: Bare-minimum start

**Input**: Design documents from `specs/003-bare-minimum-start/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/mcp-tools.md

**Tests**: this project works test-first (the user's testing discipline and Constitution VI):
each story's tests come before its code, on the checked-in fixtures, and the gate stays green at
every commit.

**Organization**: by user story, after a foundational phase of builder additions every story
uses.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: can run in parallel (different files, no dependencies on incomplete tasks)
- **[Story]**: the user story it serves (US1–US4)

## Path Conventions

The MCP server lives in `mcp/` (`mcp/src/…`, `mcp/tests/…`); the new module is
`mcp/src/start/`.

---

## Phase 1: Setup

- [X] T001 Merge `002-builder` into this branch after its multi-ingredient goal lines land (002 T046 remainder), and confirm `npm run check` is green in `mcp/`

---

## Phase 2: Foundational (builder additions every story uses)

**⚠️ No user story's build work begins until this phase is complete; US1 (the unlock path) needs none of it and may start at once.**

- [X] T002 [P] Write failing tests in `mcp/tests/unit/build/structures.test.ts`: a plan given extra structure pieces (foundations, walls, roofs at given places) places them, checks them against what is built and against the plan's buildings, refuses locked ones, and counts their cost (several slabs per request dropped: production gets its slab automatically, so only outposts need pieces — decision A13)
- [X] T003 Implement structure pieces in one request in `mcp/src/build/layout.ts` until T002 passes, keeping every existing builder test green

**Checkpoint**: one builder request can hold a whole site (an outpost's structure, its production slab, its power).

---

## Phase 3: User Story 1 - The shortest unlock path to the basics (Priority: P1) 🎯 MVP

**Goal**: from a save and a target, the ordered HUB upgrades and milestones to unlock, nothing extra, each with its parts matched against what the user holds and makes.

**Independent Test**: on `new-run.sav`, the path to phase 1 is the six HUB upgrades, then Base Building, Logistics and Part Assembly; removing any step leaves something the target needs locked.

### Tests for User Story 1

- [X] T004 [P] [US1] Write failing tests in `mcp/tests/unit/start/path.test.ts`: the needed recipes and buildings for a phase target; the minimal schematic set with prerequisites, the HUB gate and a phase delivery step for tiers not open (`data-model.md` UnlockStep.kind); no step whose removal leaves the target reachable; recipes needing fluids never chosen, and a target that needs them reported in `data-model.md` UnlockPath.blocked; the order rule (prerequisites first, then the step unlocking the making of most of the remaining costs, then tier, then cost — research R2); what cannot be reached named in `data-model.md` UnlockPath.blocked
- [X] T005 [P] [US1] Write failing tests in `mcp/tests/unit/start/parts.test.ts`: each step's parts with held (inventory, depot, containers), made per minute, still to make (`data-model.md` PartStatus.stillToMake, never below zero) and how (recipe and machine once unlocked by an earlier step, otherwise the craft bench)

### Implementation for User Story 1

- [X] T006 [US1] Implement `mcp/src/start/path.ts` until T004 passes, reusing the advisor's progression and locked schematics: steps per `data-model.md` UnlockStep.kind, unreachable needs per `data-model.md` UnlockPath.blocked
- [X] T007 [US1] Implement `mcp/src/start/parts.ts` until T005 passes, reusing the advisor's stock and production rates, computing `data-model.md` PartStatus.stillToMake
- [X] T008 [US1] Implement the `unlock_path` tool in `mcp/src/tools/start.ts` (contract in `contracts/mcp-tools.md`; its target per `data-model.md` Target.kind), registered in `mcp/src/app.ts`, with a tool test in `mcp/tests/unit/tools/start.test.ts` and the read-only pass in `mcp/tests/unit/read-only.test.ts`
- [X] T009 [US1] Write the real-data test `mcp/tests/real/start.real.test.ts`: the path from the manual save `bot_test_251126-210940` to phase 1 against the installed game's data

**Checkpoint**: the user can ask what to unlock and in what order, with every part accounted for.

---

## Phase 4: User Story 2 - An outpost for each node or group of nodes (Priority: P2)

**Goal**: the nodes a step needs, chosen and grouped, each group in its own outpost built with what is unlocked.

**Independent Test**: on `v12-tier1.sav`, an outpost for a free iron node holds the miner on its node, a floor with a walkway ring and one exit belt; two nodes within 40 m share one outpost.

### Tests for User Story 2

- [X] T010 [P] [US2] Write failing tests in `mcp/tests/unit/start/nodes.test.ts`: the base is the HUB, else the player; free nodes of a resource within the reach, nearest first and purer first within 10 m (research R4); single-link groups within the grouping distance (`data-model.md` SiteChoice.groupedWith)
- [X] T011 [P] [US2] Write failing tests in `mcp/tests/unit/start/outposts.test.ts`: miners on their nodes; a floor of grid cells round them plus a 4 m walkway ring, its top 1 m below the lowest miner's base; walls round the outer edge with an opening at each exit and one walk-in opening, only once walls are unlocked; a flat roof clearing the tallest miner by 1 m, only once roofs are unlocked; one exit per resource (`data-model.md` Outpost.exits) and what the outpost gains later when walls or roof are locked (`data-model.md` Outpost.gainsLater)

### Implementation for User Story 2

- [X] T012 [US2] Implement `mcp/src/start/nodes.ts` until T010 passes, grouping per `data-model.md` SiteChoice.groupedWith
- [X] T013 [US2] Implement `mcp/src/start/outposts.ts` until T011 passes, as builder placements, structure pieces and links, with `data-model.md` Outpost.exits and Outpost.gainsLater
- [ ] T014 [US2] Manual (copy written: `bot_test AI 6`, open item G7): the user loads a copy with an outpost and confirms the miners, floor, walls, roof and exit look right in the game

**Checkpoint**: outposts plan and build on their own.

---

## Phase 5: User Story 3 - Just enough production, on clean floors (Priority: P3)

**Goal**: beside each outpost, the lines making exactly what the next step needs beyond what the save makes, ending in storage, powered by burners fed from a fuel box.

**Independent Test**: with Tier 2 treated as unlocked, the phase 1 step plans an iron site that makes smart plating from ore into a container, every machine reachable along a walkway, and the copy's rates read back match the plan.

### Tests for User Story 3

- [X] T015 [P] [US3] Write failing tests in `mcp/tests/unit/start/sites.test.ts`: lines only for the step's needs beyond the save's production at the rate for the time to finish (`data-model.md` StarterLine.ratePerMin); more machines on an existing line rather than a second line where its row has room; each line ending in a storage container (`data-model.md` StarterLine.container); the site's production placed on the far side of its outpost from its nodes; a burner bank sized for the site fed from a fuel box, with fuel per hour (`data-model.md` SitePower.fuelPerHour); no belts between sites
- [X] T016 [P] [US3] Write failing tests in `mcp/tests/unit/start/plan.test.ts`: the next step's sites as one builder request and one layout, refusals and shortfalls passed through, and the notes (what outposts gain later, fuel per box)

### Implementation for User Story 3

- [X] T017 [US3] Implement `mcp/src/start/sites.ts` until T015 passes, using the builder's goal lines, rows, banks and walkways: `data-model.md` StarterLine.ratePerMin, StarterLine.container and SitePower.fuelPerHour; lines side by side on one storey (storeys only from a floor request the user makes)
- [X] T018 [US3] Implement `mcp/src/start/plan.ts` until T016 passes
- [X] T019 [US3] Implement the `plan_next_step` tool in `mcp/src/tools/start.ts` (contract in `contracts/mcp-tools.md`), with a tool test that plans a step on the new-run and Tier 1 fixtures in under 30 s, builds it into a temporary folder and reads its production back, and the read-only pass
- [ ] T020 [US3] Manual (copy written: `bot_test AI 6`, open item G7): the user loads a step's copy and confirms the lines run into their containers, the walkways are clear and the burners run once the fuel box is filled

**Checkpoint**: one step's build is planned, previewed and written as one copy.

---

## Phase 6: User Story 4 - The plan carries on as the run grows (Priority: P4)

**Goal**: each new save continues the path and adds to what stands.

**Independent Test**: from a save where the first steps are done and a site stands, the next plan lists only the remaining steps and only new buildings, none overlapping what stands.

- [x] T021 [P] [US4] Write failing tests in `mcp/tests/unit/start/carry-on.test.ts`: buildings the user placed by hand count toward production; existing sites are extended, not duplicated; an outpost built before walls or roofs were unlocked gains them, without anything moving; a delivered phase moves the target to the next phase
- [x] T022 [US4] Make `mcp/src/start/plan.ts` and `mcp/src/start/sites.ts` find existing sites and lines in the save until T021 passes
- [ ] T023 [US4] Manual (copies written: `bot_test AI 7` and `AI 8`, open item G8): over a run from the first miner to phase 1 delivered, the user places no mining or production building by hand

---

## Phase 7: Polish & Cross-Cutting Concerns

- [x] T024 [P] Document `unlock_path` and `plan_next_step` in `mcp/README.md`
- [x] T025 Run quickstart steps 1–3 and record the results in `specs/003-bare-minimum-start/quickstart.md`

---

## Dependencies & Execution Order

- **Setup (T001)** waits on the builder's multi-ingredient goal lines (002 T046).
- **US1** needs nothing from Setup or Foundational: T004–T009 can start at once.
- **Foundational (T002–T003)** blocks US2 and US3's build work.
- **US2** before **US3** (sites stand beside outposts); **US4** after US3.

## Parallel Opportunities

- T004 ∥ T005; T010 ∥ T011; T015 ∥ T016 (tests in different files).
- US1 (T004–T009) ∥ Foundational (T002–T003).

## Implementation Strategy

1. US1 first: the unlock path alone answers "what do I unlock next?" (MVP).
2. Foundational, then US2: outposts.
3. US3: whole steps as one copy.
4. US4: carrying on across saves.
