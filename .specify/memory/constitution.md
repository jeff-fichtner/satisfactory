# Satisfactory Constitution

## Core Principles

### I. Specs Stay in Spec Spaces

`specs/`, `.specify/` and `.claude/` are AI-assist scaffolding. Shipped code (`src/`,
`tests/`, scripts, `README.md`, `docs/`) MUST stand on its own: it never references specs,
requirement numbers or principle numbers, and states each rule directly instead.

Rationale: a reader of the code may not have the workflow that produced it.

### II. Convention Over Configuration

The tooling (Spec Kit, the speckit engine, the check gate, the stack below) is set up and
complete. Features MUST use it as it stands and MUST NOT re-decide it per feature. A change
to the tooling is its own unit of work.

### III. TypeScript Behind One Check Gate

Code is TypeScript with strict type checking. Dependencies and the Node version are pinned.
A single check gate (format + lint + typecheck + test) MUST pass on every commit, not only
at the end of a feature.

Rationale: the save and blueprint parser is a TypeScript library, and one gate keeps every
step known-good.

### IV. Careful, Non-Destructive Edits to Game Data

Tooling MAY change saves, blueprints, mod-manager configuration and game-install files when
a feature calls for it. Every such change MUST be non-destructive:

- The prior state stays recoverable: either the change goes to a new file beside the
  original, or a timestamped backup is written before the original is replaced.
- Writes are atomic (write to a temporary file, then rename), so an interrupted write never
  leaves a half-written file.
- Nothing the user made (a save, a blueprint, a session folder) is deleted without an
  explicit request for that deletion.
- Every write reports what it changed and where the backup is.

Rationale: game data is changed on purpose, often, by the game itself and by this tooling.
What must never happen is a change that cannot be undone.

### V. No Guessed Paths

Game install, save, blueprint and mod-manager locations come from configuration. A missing
location, or one that does not exist, MUST stop the program at startup with an error naming
the setting. Code never falls back to a default location.

Rationale: these paths differ per machine, and a guessed one reads as "no saves found"
rather than as the configuration mistake it is.

### VI. Tested Against Real Game Data

Parsing, planning and building logic is tested against real game data: small saves and
blueprints checked into the repo as fixtures, and the game's own recipe data. A separate
real-data suite runs against the machine's actual saves and blueprints; it reads their
locations from configuration and fails loudly when they are not configured. The check gate
runs on the checked-in fixtures; feature verification also runs the real-data suite.

Rationale: made-up data passes tests that real saves fail.

## Technology & Environment

- Runtime: Node.js (version pinned in the repo), TypeScript, npm with exact dependency
  versions.
- MCP server built on the official Model Context Protocol TypeScript SDK.
- Saves and blueprints are read and written with `@etothepii/satisfactory-file-parser`.
- Recipe, item and building data comes from the game install's `CommunityResources/Docs`
  export, not from third-party wikis or calculators.
- Building in the game is done by writing new save files with the build added, under
  Principle IV. A mod (Satisfactory Mod Loader, Unreal Engine, C++), if one is built later,
  lives outside this repo; this repo holds its specs and the MCP side that talks to it.
- The primary machine is Windows. Code handles Windows paths and does not assume a POSIX
  layout.

## Development Workflow

- Each feature is a spec under `specs/`, on its own branch, carried through the speckit
  engine lifecycle: specify, clarify, plan, tasks, analyze, implement, converge, verify,
  close.
- The check gate is green at every commit on a feature branch.
- The user reviews each feature and approves it before it merges to `main`.
- Standing product choices are recorded in `decisions.md`, with what was passed over.

## Governance

This constitution governs all specs, plans and code in the repo. Every plan's Constitution
Check confirms compliance with each principle above, and any exception is written into the
plan with its reason.

Amendments are made with `/speckit-constitution`, only after the user confirms the change in
conversation. Versioning follows semantic versioning: MAJOR for removing or redefining a
principle, MINOR for adding a principle or section or materially expanding one, PATCH for
wording.

**Version**: 1.1.0 | **Ratified**: 2026-11-24 | **Last Amended**: 2026-11-25
