# Research: Advisor

All findings below were checked hands-on against copies of the user's real files on
2026-11-24 (game build 26728002, which updated that day), unless marked otherwise.

## R1. Reading saves and blueprints

- **Decision**: `@etothepii/satisfactory-file-parser` 4.1.2.
- **Rationale**: it supports game versions U8 through 1.2, reads `.sav`, `.sbp` and
  `.sbpcfg`, and is TypeScript. Measured on real files:
  - latest save (`grass_1.11`, 4.6 MB, save version 60): 76,256 objects in 3,515 levels,
    parsed in 1.9 s;
  - largest save (`dessert`, 8.2 MB, save version 42): parsed in 4.7 s;
  - a 4×4 blueprint (`120 Iron Rod-Plate`): 899 objects, designer size, recipe references,
    description and icon all read.
- **What the save provides** (confirmed by inspection):
  - every building with transform, recipe (`mCurrentRecipe`), inventories and components;
    belts and pipes with their connection components; power connections and
    `FGPowerCircuit` objects; train stations, wagons, locomotives;
  - foundations, walls and other lightweight buildables, as instances inside
    `FGLightweightBuildableSubsystem` (type + transform per instance);
  - `mBuildTimeStamp` on buildings (useful to the next feature for build order);
  - progression: `BP_GamePhaseManager` (current phase object), `BP_SchematicManager`,
    `BP_ResearchManager`; space elevator input inventory (deliveries);
  - AWESOME Sink: `FGResourceSinkSubsystem` (`mTotalPoints`, `mCurrentPointLevels`,
    `mNumResourceSinkCoupons`); dimensional depot: `FGCentralStorageSubsystem`
    (`mStoredItems`);
  - world objects still present (resource nodes, drop pods, somersloops, mercer spheres,
    power slugs) with positions, and per-level `collectables` lists naming what was taken.
- **What the save does not provide**: resource node type and purity (a node object holds
  only position and `mResourcesLeft`); drop pod loot and opening requirement (its inventory
  and power components are empty); positions of collectibles already taken (only their
  names); space elevator phase costs. These live in the game's own asset files (R3).
- **Alternatives considered**: writing a parser (no reason to); other parsers (none as
  current or as complete in TypeScript).

## R2. Game data (recipes, items, buildings, progression, sink)

- **Decision**: load `CommunityResources/Docs/en-US.json` from the configured install.
- **Rationale**: it is the game's own export. Format: UTF-16 LE with BOM, a JSON array of
  114 native classes. It contains 872 recipes, 547 building descriptors, items with
  `mResourceSinkPoints`, generators with fuel classes and power production, belts and
  pipes, extractors, and 574 schematics typed `EST_Milestone` (42), `EST_MAM` (120),
  `EST_Alternate` (109), `EST_ResourceSink` (173, the coupon shop), `EST_HardDrive`,
  `EST_Customization`, `EST_Custom`, `EST_Tutorial`, each with cost, unlocks and
  dependencies.
- **Gap**: space elevator phase costs are not in this file (it only references
  `EGP_Victory`); they come from the game's asset files (R3).
- **Alternatives considered**: community calculators' data sets (third-party, can lag
  behind the game; the constitution requires the install's own data).

## R3. World data and phase costs from the game's asset files

- **Decision**: a small extractor built on CUE4Parse (C#, Apache-2.0) reads the game's pak
  files with the shipped `CommunityResources/FactoryGame.usmap`, and writes one JSON world
  file per game build: resource nodes (resource, purity, position), wells and geysers,
  crash sites (position, hard drive, loot, opening requirement), collectibles (kind,
  position), and space elevator phase costs. The advisor reads that file; it never reads
  pak files itself. The same extractor reads mod paks for stage 4.
- **Status: proven (spike T036–T037, 2026-11-25).**
  - Cause: the shipped usmap (version 1, uncompressed, UE5 file version 1017 = UE 5.6) writes
    an optional property's type as one byte with no inner type; CUE4Parse expects the inner
    type to follow, so its reader drifts and fails in the 10th struct
    (`OptionalPropertyTestObject`). With that one difference every part reads: 58,029 names,
    2,602 enums, 13,804 of 13,804 structs, then a standard `CEXT` extensions block.
  - Fix, without patching CUE4Parse: `tools/world-data/Usmap.cs` writes an in-memory copy in
    which each optional property carries CUE4Parse's "unknown" inner type, and CUE4Parse 1.2.2
    (NuGet) loads that copy unchanged. The 44 optional properties are all in engine and editor
    classes (`MaterialInterface`, `NiagaraSystem`, styles, test objects), none in the game's,
    so no value the extractor reads depends on them. `world-data usmap` reports this walk.
  - With `EGame.GAME_UE5_6` the paks mount (48,590 files, no key needed). The persistent
    level reads in 5 s and its 4,520 streaming cells in about 45 s, none failing.
  - Confirmed values: resource nodes carry `mResourceClass` and `mPurity` (459 nodes: 119
    `RP_Inpure`, 141 `RP_Pure`, 199 with no value, which is normal: unversioned data omits the
    class default, impure is written, normal never is). 127 iron nodes, as in the game.
    Phases: `GamePhases/GP_Project_Assembly_Phase_0..7` with `mCosts` (phase 1: 50 Smart
    Plating). Drop pods: `mUnlockCost` (item and amount, or power) and `mLinkedCrashSiteDebris`.
    Counts across the map match the game: 118 drop pods, 106 somersloops (`BP_WAT1_C`), 298
    Mercer spheres (`BP_WAT2_C`), 596/389/257 blue/yellow/purple power slugs
    (`BP_Crystal_C`, `_mk2_C`, `_mk3_C`).
  - Loot is rolled, not placed: a pod holds a hard drive, and the pod and its debris give
    dismantle refunds drawn from weighted pools (`World/Benefit/DropPod/Settings/DPLT_*`). A
    save records each rolled choice as `mDismantleRefundsIndex` on the pod or debris object, so
    a site the save holds has exact loot; a site it does not hold yet has possible bundles with
    their odds (data-model.md CrashSite.loot).
  - Placed item stacks (`FGItemPickup_Spawnable`, 703 on the map) carry no item in the asset
    files; the save holds each one's item and count, so the world file lists them by id and
    position (data-model.md Pickup).
  - The extractor (`world-data extract`) writes the whole world in about 50 s. Checked against
    the user's newest save: all 2,309 of its world objects, its 409 taken collectibles and the
    39 nodes its extractors sit on are found by id, and each extractor stands exactly on its
    node's position.
- **The R3 fallback choice was not needed**: the spike succeeded, so waiting for CUE4Parse,
  community data and shipping without world data are off the table.
- **Alternatives considered**: a TypeScript pak reader (none mature for UE5 IoStore with
  usmap); FModel (same library); running the game with a dumper (needs the game running,
  not reproducible).

## R4. MCP server

- **Decision**: `@modelcontextprotocol/sdk` 1.32.2 with `zod` 4.6.7 for tool input
  schemas; stdio transport; registered with Claude Code at user scope.
- **Rationale**: the official SDK; tool results can carry text, structured JSON and images
  (base64 PNG), which the map needs.

## R5. Map rendering

- **Decision**: build SVG in code, render to PNG with `@resvg/resvg-js` 2.6.2.
- **Rationale**: prebuilt native binaries (no compiler needed on Windows), deterministic
  output that tests can compare, SVG is easy to generate for top-down and side views.
- **Alternatives considered**: `@napi-rs/canvas` (imperative drawing, harder to test);
  `node-canvas` (needs native build tools).

## R6. Planner solver

- **Decision**: linear programming with `highs` 1.16.0 (HiGHS compiled to WebAssembly).
- **Rationale**: recipe choice under a goal (fewest raw resources, fewest machines, least
  power) with shared intermediates is a linear program; HiGHS is a maintained, fast solver
  with no native build.
- **Alternatives considered**: `javascript-lp-solver` (unmaintained); `glpk.js` (slower,
  GPL); greedy recipe choice (wrong answers on shared intermediates).

## R7. Toolchain

- **Decision**: Node 26.13.1 (installed; pinned with `.nvmrc` and `engines`), TypeScript
  6.0.3, ESLint 10 with typescript-eslint 8.74, Prettier 3.10, Vitest 5.1. One gate:
  `npm run check` = format check + lint + typecheck + unit tests.
- **Rationale**: typescript-eslint 8.74 supports TypeScript below 6.1, so TypeScript 7.0
  (released 2026-11-24) is not used yet.

## R8. Configuration

- **Decision**: environment variables, read once at startup by a `required(name)` helper
  that throws with the variable's name when it is missing, blank, or names a path that
  does not exist: `SATISFACTORY_INSTALL`, `SATISFACTORY_SAVE_DIRS` (one or more, separated
  by `;`), `SATISFACTORY_BLUEPRINT_DIR`, `SATISFACTORY_REPO_BLUEPRINTS`,
  `SATISFACTORY_WORLD_DATA` (folder of extracted world files). The MCP registration passes
  them; the real-data test suite reads a per-machine `.env` (gitignored, since the paths
  differ per machine) via Node's `--env-file`, documented by a committed `.env.example`.
- **Rationale**: the paths differ per machine; no default is right anywhere.

## R9. Following the newest save

- **Decision**: on every tool call that works from a session, list that session's save
  files and take the newest by modification time; reparse only when it differs from the
  cached one. A parse that fails on a file modified in the last few seconds is retried once
  after a short wait, then reported as "being written".
- **Rationale**: listing a folder is cheap; parsing is 2–5 s, so the parsed model is cached
  per file path and modification time.

## R10. Test fixtures

- **Decision**: small real saves and blueprints from the user's own games, checked in
  under `mcp/tests/fixtures/`, after confirming they carry no account identifiers (player
  platform IDs in the save are removed by writing a scrubbed copy with the parser if
  present). Expected values for each fixture are recorded once, hand-checked against the
  game data, and pinned in tests.
- **Rationale**: the constitution requires real game data; the repo will go public later,
  so fixtures must not carry account identifiers.
