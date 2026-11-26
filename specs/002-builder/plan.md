# Implementation Plan: Builder

**Branch**: `002-builder` | **Date**: 2026-11-25 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/002-builder/spec.md`

## Summary

Claude builds in the user's game by writing a copy of the user's save with the agreed objects
added; the user loads the copy. The builder plans a layout first (positions on the world grid,
belts, power, cost) and shows it as a list and pictures; on the user's word it writes the copy,
reads it back, checks it with the advisor's own readers, and names it.

It sits in the existing MCP server (`mcp/`) and reuses the advisor's save store, game catalog
and world loader. The world-data extractor (`tools/world-data/`) gains a buildables section:
every buildable's ports, power connections, components and footprint, read from the game
files, so the builder can make any unlocked type without having seen one before. Two spikes
shaped the approach (research R1, R6, R7): a cloned smelter loaded in the game; a powered
miner → smelter → container line on foundations is written and awaiting the user's check.

## Technical Context

**Language/Version**: TypeScript 6.0.3 on Node.js 26.13.1 (pinned); the extractor is C# on
.NET 10 (existing, see Complexity Tracking).

**Primary Dependencies**: existing pins only: `@etothepii/satisfactory-file-parser` 4.1.2
(reads and writes saves), `@modelcontextprotocol/sdk` 1.32.2, `zod` 4.6.7, `@resvg/resvg-js`
2.6.2 (preview pictures); CUE4Parse in the extractor.

**Storage**: none of its own. Writes copies into the base save's folder; keeps planned layouts
in memory by id.

**Testing**: Vitest unit tests on checked-in fixtures (copies written to temporary folders);
the extractor's xUnit tests; the real-data suite builds copies of real saves into temporary
folders; the user confirms in game once per new kind of thing (quickstart step 4).

**Target Platform**: Windows 11, local process started by Claude Code.

**Project Type**: the existing TypeScript MCP server plus the existing C# extractor.

**Performance Goals**: a layout of up to 50 machines with floors, belts and power planned and
previewed in under 10 s, and written, read back and checked in under 1 minute (new-run saves
parse in about 0.1 s; late-game saves in about 5 s).

**Constraints**: copies only, never the user's saves; atomic writes after a passing read-back;
unlocked types and recipes only; build cost taken from the player's inventory and depot;
locations from configuration, failing loudly.

**Scale/Scope**: one user; 5 stories; 19 functional requirements; types unlocked through
Tier 2 first, then tier by tier.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | How |
|---|---|---|
| I. Specs stay in spec spaces | Pass | Builder code, tests and README state their rules directly; nothing references specs or requirement numbers. |
| II. Convention over configuration | Pass | Same stack, gate and lifecycle as the advisor; no new dependencies or settings. |
| III. TypeScript behind one check gate | Pass with the existing exception | Builder code is TypeScript under `npm run check`; the extractor change is C# under the same gate (its unit tests already run there). |
| IV. Careful, non-destructive edits | Pass | Only new files, written beside the originals as `.writing`, read back and checked, then renamed; never overwriting; every build reports the file, its base save and what was added. The user's saves are compared byte for byte in tests. |
| V. No guessed paths | Pass | Copies go into the base save's own folder (from `SATISFACTORY_SAVE_DIRS`); buildables come from `SATISFACTORY_WORLD_DATA`; no new settings, no defaults. |
| VI. Tested against real game data | Pass | Fixtures are the user's own saves and real game objects; buildables come from the installed game; the real-data suite builds copies of real saves into temporary folders. |

Re-check after Phase 1: unchanged, all pass.

## Project Structure

### Documentation (this feature)

```text
specs/002-builder/
├── plan.md              # this file
├── research.md          # R1–R14
├── data-model.md        # buildables, request, layout, copy, stamp
├── quickstart.md        # gate, extraction, real-data suite, in-game checks
├── contracts/
│   └── mcp-tools.md     # buildable_types, plan_*, build
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
tools/world-data/
├── BuildablesReader.cs     # new: buildable classes → components, ports, boxes, sizes
├── WorldFile.cs            # gains the buildables section
└── (existing files)
tools/world-data.Tests/
└── BuildablesTests.cs      # new: fixture-based mapping tests; real-data checks of known values

mcp/src/
├── world/world.ts          # loads the buildables section too
├── build/
│   ├── props.ts            # property makers (object refs, arrays, structs, splines, stacks)
│   ├── objects.ts          # buildable → entity + components; lightweight instances
│   ├── geometry.ts         # world grid, quarter turns, ports in world space, boxes, overlap
│   ├── belts.ts            # straight belts, lifts, splitters and mergers, manifolds
│   ├── power.ts            # poles, wires, generators beside existing ones, power plants
│   ├── floors.ts           # slabs, floor heights, walls with belt gaps, roofs
│   ├── unlocks.ts          # unlocked buildings and recipes; build cost; taking it from inventory and depot
│   ├── layout.ts           # request → layout (validation, refusals, shortfalls)
│   ├── goal.ts             # item + rate → machines and clock speeds (production math)
│   ├── stamp.ts            # blueprint → layout
│   ├── preview.ts          # top and side pictures
│   └── copy.ts             # write, read back, check, rename; names; report
└── tools/build.ts          # buildable_types, plan_placements, plan_goal, plan_power_plant, plan_stamp, build

mcp/tests/
├── fixtures/
│   ├── new-run.sav         # the new run at build 520140, scrubbed
│   ├── game-objects.json   # real objects pinning property shapes
│   └── world-sample.json   # gains a buildables section
├── unit/build/*.test.ts
└── real/build.real.test.ts
```

**Structure Decision**: one new module, `mcp/src/build/`, inside the existing server, plus
one tools file; the extractor gains one reader. The advisor's modules are reused unchanged
except the world loader, which learns the new section.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| C# in the extractor (existing exception from the advisor) | The buildables data lives in the game's pak files; CUE4Parse is the only mature reader of them | A TypeScript pak reader for UE 5.6 IoStore does not exist; measuring ports from the user's own saves only covers types already built |
