# Implementation Plan: Advisor

**Branch**: `001-advisor-mcp` | **Date**: 2026-11-24 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/001-advisor-mcp/spec.md`

## Summary

An MCP server, run locally over stdio, that gives Claude tools to read the user's
Satisfactory saves and blueprints and the game's own data, and answer from them: what is
built and at what rates, stock, progression, crash sites, sink tickets, nodes and
collectibles, power grids and belts, the blueprint library with scores, production plans,
and top-down maps. It is built in game-stage order: Stage 1 (Stories 1–7) first, then
fluids and vehicles, trains and nuclear, and mods.

Saves and blueprints are read with `@etothepii/satisfactory-file-parser`; recipes, items,
buildings, schematics and sink points come from the install's `Docs/en-US.json`; world
data that saves do not hold (node purity, crash-site loot, phase costs) comes from a
per-build world file written by a small extractor over the game's asset files. That
extractor is unproven (research R3), so it starts with a spike, and only Stories 2 and 3
depend on it.

## Technical Context

**Language/Version**: TypeScript 6.0.3 on Node.js 26.13.1 (pinned). The world-data
extractor is C# on .NET 10 (see Complexity Tracking).

**Primary Dependencies**: `@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7,
`@etothepii/satisfactory-file-parser` 4.1.2, `@resvg/resvg-js` 2.6.2, `highs` 1.16.0.
Extractor: CUE4Parse (Apache-2.0).

**Storage**: none of its own. Reads game files; keeps parsed saves in memory, keyed by
path and modification time; reads extracted world files from a configured folder.

**Testing**: Vitest 5.1 (unit tests on checked-in fixtures, part of the gate); a separate
real-data suite (`npm run test:real`) against the machine's actual saves and blueprints.

**Target Platform**: Windows 11 (the user's PC), local process started by Claude Code.

**Project Type**: single TypeScript package (MCP server) plus one small C# command-line
tool.

**Performance Goals**: largest real save read and answered in under 20 s (measured parse:
4.7 s); follow-ups under 2 s; first full blueprint index (about 790) under 60 s.

**Constraints**: reads only, never writes game data; every location from configuration,
failing loudly; answers name the save they come from.

**Scale/Scope**: one user; saves up to about 80,000 objects; 44 functional requirements
across 10 stories in 4 stages.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Specs stay in spec spaces | Pass | Code, tests and README state rules directly; nothing under `mcp/` or `tools/` references specs or requirement numbers. |
| II. Convention over configuration | Pass | Uses the repo's Spec Kit setup and the stack chosen in research; no per-feature tooling decisions beyond R1–R10. |
| III. TypeScript behind one check gate | Pass with one exception | The server is TypeScript with `npm run check` (format, lint, typecheck, unit tests) green on every commit; once the extractor exists, the same gate also builds it and runs its fixture-based unit tests. The world-data extractor is C#: see Complexity Tracking. |
| IV. Careful, non-destructive edits to game data | Pass | This feature writes nothing to game data. Fixture scrubbing writes a new file in the repo, never over the original. |
| V. No guessed paths | Pass | `required(name)` reads every location at startup and throws naming the variable when missing, blank or nonexistent (R8). |
| VI. Tested against real game data | Pass | Fixtures are the user's own small saves and blueprints; the real-data suite runs on the machine's actual files and fails loudly when its locations are not configured (R10, R8). |

Post-design re-check (after Phase 1): unchanged; the contracts and data model add no new
dependencies, writes or configuration.

## Project Structure

### Documentation (this feature)

```text
specs/001-advisor-mcp/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── mcp-tools.md     # Phase 1 output: the tools Claude calls
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
mcp/                              # the MCP server (TypeScript package)
├── package.json                  # scripts: check, test, test:real, build, start
├── .nvmrc
├── tsconfig.json
├── eslint.config.js
├── vitest.config.ts
├── .env.example                  # the variables the real-data suite needs
├── src/
│   ├── server.ts                 # MCP wiring: registers tools, stdio transport
│   ├── config.ts                 # required(name) and the typed configuration
│   ├── gamedata/                 # Docs/en-US.json → catalog of items, recipes,
│   │                             #   buildings, schematics, sink points
│   ├── world/                    # extracted world file → nodes, crash sites,
│   │                             #   collectibles, phase costs
│   ├── save/                     # find saves, follow newest, parse and cache,
│   │                             #   and the world model built from a save:
│   │   ├── saves.ts              #   listing, choosing, following newest
│   │   ├── model.ts              #   buildings, lightweight buildables, stock
│   │   ├── rates.ts              #   per-item rates incl. generators
│   │   ├── progression.ts        #   phase, deliveries, unlocks, locked items
│   │   ├── sink.ts               #   points, coupons, shop
│   │   ├── power.ts              #   grids, batteries, headroom
│   │   ├── logistics.ts          #   belt (later pipe) graph and capacity flags
│   │   ├── transport.ts          #   truck, drone, train routes (stages 2–3)
│   │   └── compare.ts            #   differences between two saves
│   ├── blueprints/               # index across game folders and repo library,
│   │                             #   contents, scores, copies, buildable-now
│   ├── planner/                  # recipe graph → HiGHS linear program
│   ├── map/                      # SVG top-down and side views → PNG; position data
│   └── tools/                    # one module per tool group, thin over the above
└── tests/
    ├── fixtures/                 # small real saves and blueprints, scrubbed
    ├── unit/                     # mirrors src/
    └── real/                     # real-data suite (not in the gate)

tools/world-data/                 # C# extractor: game paks + usmap → world JSON
├── WorldData.csproj
└── Program.cs
```

**Structure Decision**: one TypeScript package under `mcp/` (the same layout as the
Minecraft repo's `mcp/`), with domain modules that know nothing about MCP and thin tool
modules on top, so the later live-view and builder stages reuse the domain modules. The
extractor is a separate tool under `tools/`, run once per game build; its output is
generated data, written to the configured world-data folder, not committed (it is
derived from the game's files and the repo will go public).

## Delivery order

Stories are built in priority order. Each ends with the gate green and its acceptance
scenarios passing on fixtures and on the real-data suite.

1. **Foundation**: package, gate, configuration, game-data catalog, save listing and
   parsing cache, MCP server skeleton.
2. **Story 1** (read a save).
3. **World-data spike** (R3). Its outcome decides Stories 2 and 3; if it fails, stop and
   bring the user the choice in R3.
4. **Story 2** (where the run stands) and **Story 3** (crash sites, tickets, nodes,
   collectibles).
5. **Stories 4–7** (power and belts, blueprints, planner, map).
6. **Stage 2** (Story 8), **Stage 3** (Story 9), **Stage 4** (Story 10, which extends the
   extractor to mod paks).

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| C# world-data extractor (Principle III: TypeScript) | Node purity, crash-site loot, collected-item positions and phase costs exist only in the game's UE5 asset files; CUE4Parse is the maintained reader for them. | No maintained TypeScript reader handles UE5 IoStore packages with usmap mappings; third-party map data breaks the game-data-from-install rule and lags game updates. The extractor stays small, runs once per game build, and has its own test against one known node, crash site and phase. |
