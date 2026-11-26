# Research: Builder

Findings were checked hands-on on 2026-11-25 against the user's saves (`bot_test`, the new run
on game build 520140, save version 60; `grass_1.11`, save version 60, build 502094), a fixture
blueprint, and the installed game's files, unless marked otherwise.

## R1. Writing a copy of a save

- **Decision**: parse the base save, add objects, write it with the parser's own writer under
  a new header save name, read the written bytes back and check them, and only then move the
  file into the save folder (write `<file>.writing`, verify, rename). Copies are named
  `<session> AI <n>` in the header (what the load menu shows) and `<session>_ai_<n>.sav` on
  disk, with `n` the next number not used by either.
- **Rationale**: the parser rewrites the new run's save byte for byte (120,591 bytes in,
  120,591 out, every level identical). Spike 1 (a smelter added to a copy) loaded in the game
  under the session, showing the header name.
- **Alternatives considered**: writing into the user's save (forbidden: originals are never
  changed); a separate folder (the load menu only lists the session's own folder).

## R2. How a building is stored, and how the builder makes one

- **Decision**: a building is one entity (class path, transform, a handful of properties) plus
  one component object per named component (ports, power connections, inventories, legs,
  power info). The builder creates them with the parser's own object types from the
  buildables data (R3), setting only what it needs: recipe, clock speed, node binding, built-
  with recipe, connections, wires and fuel. Everything else is left for the game's defaults.
- **Rationale**: spike 1 dropped every runtime property (progress, timers, inventories,
  productivity, cached leg offsets) and the game loaded the building idle and whole. Building
  from game data rather than cloning the user's buildings means any unlocked type can be
  placed, including types the user never built.
- **Property tags**: save version 60 writes each property with its type tree (for example an
  array of object references, or a struct of spline points). The builder's property makers
  are pinned by tests to the trees the game itself writes, taken from real objects in a
  fixture (R12).
- **Alternatives considered**: cloning a building from another save (spike 1 did this; it
  works but limits the builder to types the user has built and carries over foreign state).

## R3. Buildables data from the game files

- **Decision**: extend the world-data extractor to write, into each build's world file, one
  record per buildable class: its class path; each component's name, class, position and yaw
  relative to the building and, for ports, direction; the clearance boxes; and, for
  structural pieces, their size. The builder never reads pak files itself.
- **Rationale**: the building assets carry all of it (checked for smelter, constructor, miner,
  storage container, biomass burner, power pole, belt and the 8×4 foundation). For example the
  smelter: input port 3 m in front at 1 m height, output 2 m behind, power connection at
  (-2.2, 2.8, 4.8) m, footprint 5 × 10 m and 4.5 m tall (8.5 m at the chimney end); the miner's
  output 8 m ahead of the node; the foundation ±4 m square and ±2 m high about its origin.
- **Alternatives considered**: measuring ports from existing belts in the user's saves (only
  covers built types; less exact).
- **Checked 2026-11-26 against the user's saves**: a component's place is its own transform
  composed with each component it hangs from (the smelter's power connection hangs from its
  mesh, turned half round: it sits at (2.2, -3.1, 4.8) m, not at its template's (-2.2, 2.8,
  4.8) m). Power connections of the smelter, constructor, miner, both biomass burners and the
  pole match the wire ends in `v12-tier1` to within 1 cm. Belt ends in `v12-tier1`, `mid` and
  `grass_1.11` meet machine, container and generator ports to within 0.03 cm, and every port
  the files mark as input (or leave unmarked) meets a belt's `ConveyorAny1`, every output a
  belt's `ConveyorAny0`. Splitters and mergers match in 99% of joints; the rest are off by
  exactly 1 m where attachments snap onto each other.
- Spike 2 placed its smelter wire end at the template's position, so in game that wire
  points to the wrong side of the smelter; power runs through the connection, not the wire's
  drawn ends.

## R4. The world grid

- **Decision**: foundations sit with their centre on multiples of 8 m in x and y; their origin
  is their centre, and their top is on a whole metre (an 8×4 foundation's centre is 2 m below
  its top, an 8×1's half a metre). Walls stand on foundation edges (4 m off a grid line).
  Rotations are quarter turns.
- **Rationale**: in the user's `grass_1.11` save, 3,742 of 4,121 4 m foundations, 6,631 of
  6,672 2 m foundations and 5,562 of 5,966 1 m foundations sit exactly on that grid; all 1,292
  walls sit on the edges.

## R5. Foundations, walls and roofs

- **Decision**: these are lightweight instances in the save's lightweight-buildable
  subsystem: per type, a type reference and a list of instances (transform, colour swatch,
  built-with recipe, and empty pattern, material and blueprint fields). The builder appends
  instances, adding a type entry when the save has none.
- **Rationale**: that is how the game stores them (23 types and about 19,000 instances in
  `grass_1.11`). Spike 2 adds 16 foundations this way (in-game result pending).

## R6. Belts and lifts

- **Decision**: a belt is an entity with no rotation whose spline points are relative to its
  position. A straight run has two points; each end's outer tangent is the unit direction and
  the inner tangents are half the run. End `ConveyorAny0` takes items in, `ConveyorAny1` gives
  them out, and both sides of each joint name each other (`mConnectedComponent`). The game's
  conveyor chain actors are not written; the game builds chains on load (spike 2 pending).
  A lift is an entity with its top as a relative transform.
- **Rationale**: matches the belts and lifts in `grass_1.11`.
- **Open until spike 2 is checked in game**: that a belt with no chain actor is joined into one
  on load and carries items.

## R7. Power

- **Decision**: a wire is an entity whose special data names its two power connections, with
  its end positions and length; each power connection lists its wires. Power circuits are not
  written; the game rebuilds them on load (spike 2 pending).
- **Rationale**: matches `grass_1.11`'s poles and wires; circuits there are separate objects
  listing members, which the game derives.
- **Open until spike 2 is checked in game**: that machines wired to a fuelled burner run.

## R8. Miners on nodes

- **Decision**: a miner stands at its node's x and y, bound to the node by `mExtractableResource`.
  Height is the node's plus 1 m until terrain is known (the user's miners stand 0.4–1.55 m above
  their nodes). A node is free when no extractor in the save names it.
- **Rationale**: every miner checked in `grass_1.11` sits exactly on its node's x and y.

## R9. Unlocks and build cost

- **Decision**: a building or recipe is unlocked when a purchased schematic unlocks its recipe
  (a building's recipe is the one producing its descriptor). The build cost is that recipe's
  ingredients. The builder takes it from the player's inventory first, then the dimensional
  depot, editing their stacks in the copy, and refuses with the shortfall when both together
  fall short (naming any storage container that holds more).
- **Rationale**: the game data lists every build recipe and its unlocking schematic; the save
  lists purchased schematics, the player's inventory and the depot (`mStoredItems`).

## R10. Layout

- **Decision**: machines in a row face the same way and are spaced by their clearance boxes;
  a row is fed by one belt running past the input ports with a splitter in front of each, and
  outputs join one belt through mergers. Belts run at port height (1 m above the floor). A
  floor's height clears the tallest clearance box below it, rounded up to whole metres; floors
  are 4 m foundations on the world grid. Overlap is checked box against box (quarter-turn
  rotations only) against every building in the save and in the layout.
- **Rationale**: the manifold was the user's choice; port heights and boxes come from R3.

## R11. Production math

- **Decision**: expand a target item and rate through the game's recipes into machines, clock
  speeds and raw inputs, with one recipe per item (the item's standard recipe unless told
  otherwise, and only unlocked ones). A line of identical machines runs at equal clock speed:
  `n = ceil(rate / rate per machine)`, each at `rate / n`.
- **Rationale**: exact, simple, and enough for the run now. Choosing among alternates by goal
  (fewest raw resources) is the advisor's planner, built when the run needs it (its HiGHS
  dependency is already pinned).

## R12. Fixtures and tests

- **Decision**: (a) a fixture save of the new run at build 520140, scrubbed of account
  identifiers by the existing fixture script; (b) a fixture of real game objects for pinning
  property shapes (a belt, lift, splitter, merger, pole, wire, miner, smelter, constructor,
  burner, container and a foundation instance) copied from the user's `grass_1.11` save; (c) a
  buildables sample cut from the extracted world file. Copies in tests are written into
  temporary folders. The real-data suite builds a copy of the newest real save into a
  temporary folder, never the save folder.
- **What only the game can show** (the user checks once per new kind of thing): that a copy
  loads, that it looks right, and that belts carry and machines run.

## R13. Blueprint stamping

- **Decision**: a blueprint's objects carry transforms relative to the blueprint's origin and
  the same naming as a save. Stamping renames every object to a fresh name, rewrites the
  references between them, rotates and moves the transforms, and adds them like any other
  layout.
- **Risk**: blueprints from older game versions hold properties in the older format (the
  fixture blueprint is save version 36), so their properties are rebuilt with the property
  makers (R2) instead of copied. This is proven within the blueprint story, which comes last.

## R14. Preview pictures

- **Decision**: top and side views drawn as SVG and rendered to PNG with `@resvg/resvg-js`
  (already a pinned dependency).
