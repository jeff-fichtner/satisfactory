# Implementation Plan: Bare-minimum start

**Branch**: `003-bare-minimum-start` | **Date**: 2026-11-27 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/003-bare-minimum-start/spec.md`

## Summary

The start of a run becomes a plan the AI drives. From the newest save, the server computes the
shortest unlock path to the target (by default the next space elevator phase) from the game's
own data, with every step's cost matched against what the user holds and makes. For the next
step it plans sites: for each resource the step needs, the nearest free node or group of nodes
gets an outpost (miners on their nodes, a floor with a walkway, walls and a roof once unlocked,
an exit belt per resource), with that resource's production beside it ending in storage, and
its own biomass burners fed from a fuel box. The whole step is one builder layout, previewed,
and written as one checked copy on the user's word.

It adds one module to the existing MCP server (`mcp/src/start/`) and two tools, reusing the
advisor (progression, locked schematics, stock, production rates, game lookups) and the builder
(placements, slabs, walkways, rows, banks, belts, lifts, power, goal lines, copies) unchanged
except for two additions to the builder: structure pieces passed into a plan, and several
slabs in one plan. Multi-ingredient goal lines are builder work queued before this feature's
build (research R6).

## Technical Context

**Language/Version**: TypeScript 6.0.3 on Node.js 26.13.1 (pinned).

**Primary Dependencies**: existing pins only: `@etothepii/satisfactory-file-parser` 4.1.2,
`@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7, `@resvg/resvg-js` 2.6.2.

**Storage**: none of its own; plans are builder layouts held in memory by id.

**Testing**: Vitest unit tests on the checked-in fixtures (`new-run.sav`, `v12-tier1.sav`, the
world and catalog samples); the real-data suite on the user's newest run; the user's in-game
check of each new kind of copy.

**Target Platform**: Windows 11, local process started by Claude Code.

**Project Type**: the existing TypeScript MCP server.

**Performance Goals**: a next-step plan in under 30 s on a new-run save (planning a builder
layout of up to 50 machines already takes under 10 s).

**Constraints**: plans only add; copies through the builder only; unlocked buildings and
recipes only; costs from the player's inventory and depot; no fluids; no belts between sites.

**Scale/Scope**: one user; 4 stories; 15 functional requirements; phase 1 first.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Specs stay in spec spaces | Pass | Code, tests and README state the rules directly; nothing references specs or requirement numbers. |
| II. Convention over configuration | Pass | Same stack, gate and lifecycle; no new dependencies or settings. Reach, grouping and time to finish are tool inputs with stated defaults, not configuration. |
| III. TypeScript behind one check gate | Pass | All new code is TypeScript under `npm run check`. |
| IV. Careful, non-destructive edits | Pass | Writes only through the builder's checked copies; the user's saves are only read. |
| V. No guessed paths | Pass | No new locations; the base is read from the save (the HUB, else the player). |
| VI. Tested against real game data | Pass | Paths are computed from the game's catalog and checked on the user's real run; sites are planned on real fixture saves. |

Re-check after Phase 1: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/003-bare-minimum-start/
├── plan.md              # this file
├── research.md          # R1–R8
├── data-model.md        # target, path, steps, parts, sites, outposts, lines, power, plan
├── quickstart.md        # gate, real data, through Claude, in the game
├── contracts/
│   └── mcp-tools.md     # unlock_path, plan_next_step
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
mcp/src/
├── start/
│   ├── path.ts          # target → needed recipes and buildings → minimal schematics → ordered steps
│   ├── parts.ts         # each step's parts: held, made per minute, still to make, how
│   ├── nodes.ts         # the base; free nodes within reach; groups within 40 m
│   ├── outposts.ts      # an outpost for a node group: miners, floor, walkway, walls, roof, exits
│   ├── sites.ts         # a site: outpost, the lines beside it, storage, power from a fuel box
│   └── plan.ts          # the next step's sites as one builder request → layout
├── build/layout.ts      # gains: structure pieces passed in; several slabs in one request
└── tools/start.ts       # unlock_path, plan_next_step

mcp/tests/
├── unit/start/*.test.ts
├── unit/tools/start.test.ts
└── real/start.real.test.ts
```

**Structure Decision**: one new module, `mcp/src/start/`, and one tools file in the existing
server; the builder's planner gains two inputs. Everything else is reused as it stands.

## Complexity Tracking

No violations.
