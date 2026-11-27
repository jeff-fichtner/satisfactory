# Feature Specification: Builder

**Feature Branch**: `002-builder`

**Created**: 2026-11-25

**Status**: Draft

**Input**: User description: "Builder: the next stage of the Satisfactory MCP server. The user describes something to build and discusses it with Claude; then Claude builds it by writing a copy of the user's newest save with the buildings placed, and the user loads that copy in the game. Originals are never changed (decisions.md 2026-11-25 "How the AI builds": edit a copy of the save; the builder mod is not built first; advisor parts are built when the run needs them). Claude, through MCP tools, can: place buildings into a copy of a save (production machines with recipes and clock speeds, miners on resource nodes, storage, power poles and wires, belts, lifts, splitters and mergers with their connections, so the result runs when loaded); lay foundations, walls and other structural pieces on the game's world grid and place buildings on them, floor by floor, for vertical modular factories, so the result looks built by hand; stamp an existing blueprint from the user's library into a save at a chosen location and rotation; turn a plan into a layout (what to make, with exact production math from the game's own recipe data, and where, a location or near named resource nodes) with positions on the grid and belt and power routing; check the result before handing it over (read the copy back, confirm every placed object, run the advisor's checks on it); name the copy so the user finds it in the game's load menu under the same session. Proven by a spike on 2026-11-25: the save parser rewrites a save byte for byte; a smelter cloned from another save into a copy of the newest save loaded in the game and appeared where it was placed (it floated, which is acceptable for now; looking right on foundations matters). Constraints: saves are written only as new files beside the originals, atomically, never overwriting; every written copy is read back and checked before it is offered; locations come from configuration and fail loudly when missing; tests run on checked-in fixtures plus a real-data suite; the user confirms in game only what only the game can show. The user is the only user today."

## Clarifications

### Session 2026-11-25

- Q: When a request needs something not unlocked yet, or materials the player doesn't have,
  what should the builder do? → A: Build only what is unlocked, and take the build cost from
  what the player holds; when short, say what is missing.
- Q: Which building types does the builder need to handle before this feature counts as
  done? → A: What the run uses, added as the run reaches it: starting with the buildings and
  structural pieces unlocked through Tier 2, then tier by tier.
- Q: How should a row of machines be fed? → A: One belt running past every machine (a
  manifold), each machine taking what it needs through a splitter; outputs join back through
  mergers.
- Q: When the builder lays a factory floor, should it also put up walls and a roof? → A: What
  is unlocked at the time decides: the builder uses every structural piece the save has
  unlocked (walls once walls are unlocked, roofs once roofs are), leaving gaps where belts
  pass.
- Q: When a new line needs more power than the player has, what should the builder do? → A:
  Until a dedicated power plant exists, connect to the existing power and add burners beside
  the existing ones when short. Once enough is automated, build a full-size power plant: a
  bank of burners sized for the factory ahead of time, fed from one supply divided across all
  of them; then coal and later generators as the run unlocks them.

### Session 2026-11-26

- Q: How should layouts treat walking room and tidiness? → A: Walkability and cleanliness come
  first, for belts, power and everything else (FR-018), without restricting creative placement
  such as a raised walkway down the middle.

## Overview

The user wants to describe something, discuss it, and then have it built, the way an AI
writes code once the change is agreed. The game offers no way for an outside program to
place buildings, so the builder works on saves: it writes a copy of the user's save with
the agreed buildings added, and the user loads that copy. The user's own saves are never
changed.

The builder reuses what the advisor already reads: the game's own item, recipe and
building data, the user's saves, and the world data (where every resource node is and how
pure it is). Advisor parts the builder needs and that are not built yet (production
planning, belt and power checks, a picture of a layout) are built as part of this feature.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Place buildings into a copy of the save (Priority: P1)

The user asks for buildings at particular spots ("two smelters and four constructors in a
row, 20 m west of where I'm standing"). Claude places them, with their recipes and clock
speeds, in a copy of the user's newest save, reads the copy back to confirm every building
is there, and tells the user the copy's name. The user loads it and the buildings are where
they were asked for.

**Why this priority**: it is the step every other story ends with. On its own it already
saves the user the walking and the building-gun work for anything Claude can describe by
position.

**Independent Test**: place a smelter and a constructor with recipes at given positions into
a copy of a fixture save; read the copy back and find both with their recipes, positions and
rotations; confirm the original fixture is unchanged. Once, the user loads such a copy of
their real save and confirms the buildings are there.

**Acceptance Scenarios**:

1. **Given** the user's newest save, **When** Claude places two smelters with the iron ingot
   recipe 20 m west of the player, **Then** a new save appears in the same session's load
   menu, named so the user can tell it from their own saves, and loading it shows both
   smelters at that spot with the recipe set.
2. **Given** a placement request, **When** the copy is written, **Then** the answer names the
   save it was built on (with that save's time), the copy's name, and every object added.
3. **Given** a request for a building type the builder cannot make yet, **When** Claude asks
   to place it, **Then** nothing is written and the answer names that type.
4. **Given** any write, **When** it finishes, **Then** the user's original saves are
   byte-for-byte unchanged.

---

### User Story 2 - Build on the grid: foundations, walls and floors (Priority: P2)

The user asks for a floor ("an 8 by 6 foundation slab on the world grid next to the iron
nodes, with machines on it, and a second floor above"). Claude lays foundations, walls and
ramps aligned to the game's world grid and places the machines standing on them, so the
result looks like a careful player built it: nothing floating above a floor, nothing sunk
into one, nothing clipping into a neighbour.

**Why this priority**: the user's run is built from vertical modular factories, and the user
cares how the result looks once flooring is in. Standalone machines (Story 1) are a
stepping stone; buildings on floors are what the run actually uses.

**Independent Test**: lay a two-floor slab with machines on each floor into a copy of a
fixture save; read it back and check every foundation sits on a world-grid position and every
machine stands flush on the floor under it. Once, the user loads such a copy and confirms it
looks right.

**Acceptance Scenarios**:

1. **Given** a slab request with a size and a corner location, **When** the copy is
   written, **Then** every foundation sits on the world grid and the slab has exactly the
   requested size.
2. **Given** machines placed on a floor, **When** the user loads the copy, **Then** each
   machine stands on the floor surface, not above or inside it.
3. **Given** a second floor requested above the first, **When** it is built, **Then** its
   height leaves room for the tallest machine below and the floors line up vertically.
4. **Given** a request that would overlap an existing building in the save, **When** Claude
   asks to place it, **Then** nothing is written and the answer names the building in the way.

---

### User Story 3 - Connect it so it runs (Priority: P3)

The user asks for a working line ("miners on the three iron nodes west of the HUB, feeding
smelters and plate constructors, powered from my biomass burners"). Claude places miners on
the named nodes, belts and lifts between machine ports, splitters and mergers where lines
divide and join, and power poles and wires to a power source, so the line runs as soon as the
copy is loaded.

**Why this priority**: a line that has to be wired up by hand is half built. With
connections, the copy is a working factory.

**Independent Test**: build a miner → smelter → constructor line with belts and power into a
copy of a fixture save; read it back and confirm every belt joins the intended ports and every
machine is on a powered circuit; the advisor's production rates on the copy match the plan.
Once, the user loads such a copy and confirms items flow and machines run.

**Acceptance Scenarios**:

1. **Given** a resource node with no extractor on it, **When** Claude places a miner there,
   **Then** the miner is bound to that node and the advisor reads its output at the node's
   purity.
2. **Given** a node that already has an extractor, **When** Claude asks to place a miner
   there, **Then** nothing is written and the answer names the node and what is on it.
3. **Given** a line with belts between machines, **When** the copy is loaded, **Then** items
   move along every belt from output port to input port.
4. **Given** a line whose flow is more than one belt of the available tier can carry,
   **When** it is laid out, **Then** the flow is split across enough belts, or the answer says the
   line needs a faster belt.
5. **Given** machines connected to a power source, **When** the copy is loaded, **Then** they
   run, and the answer states the power drawn against what the source provides.
6. **Given** a line that needs more power than the existing burners give, **When** it is
   built before any power plant exists, **Then** enough burners are added beside the existing
   ones, and the answer says how much fuel they burn per minute.
7. **Given** a request for a power plant for a stated load, **When** it is built, **Then** the
   bank holds enough of the best unlocked generator for that load, and one supply belt feeds
   every generator.

---

### User Story 4 - Describe it, see it, then build it (Priority: P4)

The user describes the goal, not the positions ("make 60 iron plates a minute at the iron
nodes west of the HUB, on one floor"). Claude works out the machines with exact production
math from the game's own recipe data, lays them out on the grid with belts and power, and
shows the layout (what goes where, from above and from the side, with machine counts, power
and build cost) before writing anything. The user and Claude adjust it in conversation;
when the user agrees, Claude writes the copy.

**Why this priority**: this is the "describe, discuss, then it's built" loop the whole
project is for. It depends on Stories 1–3 to place what it plans.

**Independent Test**: from a request for a product and rate at a location, produce a layout
whose machine counts match the hand-worked math for the game's recipes, whose belts carry no
more than their tier allows, and whose picture shows every placed object; writing it gives a
copy that passes Stories 1–3's checks.

**Acceptance Scenarios**:

1. **Given** a request for an item, a rate and a location, **When** Claude lays it out,
   **Then** the machine counts, clock speeds and raw inputs match the game's recipes exactly,
   and nothing is written yet.
2. **Given** a layout shown to the user, **When** the user asks for a change (another floor,
   a different spot, a different recipe), **Then** Claude produces a new layout without
   writing anything.
3. **Given** an agreed layout, **When** the user says to build it, **Then** the copy holds
   exactly the objects the layout showed.

---

### User Story 5 - Stamp a blueprint from the library (Priority: P5)

The user names one of their existing blueprints ("put my 120 Iron Rod-Plate blueprint here,
turned 90 degrees"). Claude places every object in it at the chosen spot and rotation,
aligned to the world grid, in a copy of the save.

**Why this priority**: the user has about 790 blueprints across their sessions. Stamping
them reuses proven designs, and it works before the game itself lets the user place
blueprints (that unlocks at Tier 4).

**Independent Test**: stamp a fixture blueprint into a copy of a fixture save at a location
and a 90° rotation; read it back and find every object of the blueprint with its relative
position and rotation preserved. Once, the user loads such a copy and confirms the blueprint
looks as it does in the game.

**Acceptance Scenarios**:

1. **Given** a blueprint and a location, **When** it is stamped, **Then** every object in the
   blueprint is in the copy, at the same positions relative to each other.
2. **Given** a rotation in quarter turns, **When** it is stamped, **Then** the whole blueprint
   is turned about its centre and stays on the world grid.
3. **Given** a blueprint holding a building type the builder cannot make yet, **When** Claude
   asks to stamp it, **Then** nothing is written and the answer names the type.

---

### Edge Cases

- A newer save appears between showing a layout and writing it: the copy is built on the save
  the layout was made from, and the answer says a newer one exists.
- The save to build on is being written by the game: the builder waits briefly, then reports
  it as being written instead of reading half a file.
- The user keeps playing after asking: loading the copy loses what was done since the save it
  was built on; the answer always names that save and its time.
- The copy fails its read-back check (an object missing or different): nothing is offered,
  no file appears in the load menu, and the answer names the object.
- Writing is interrupted (disk full, crash): no partial save appears in the load menu.
- A copy's name already exists: the builder picks the next free name and never overwrites.
- The builder does not know the terrain's shape: structures are placed at a height chosen
  from known points (the player, a resource node, an existing floor); terrain may show
  through a slab or a slab may float, and the answer says which height was used.
- A resource node's purity or position is unknown for the save's game version: miners are
  not placed on it and the answer says why.
- A blueprint contains buildings from mods: nothing is written and the answer names them.
- The request needs a building or recipe the save has not unlocked, or more materials than
  the player holds: nothing is written; the answer names what is locked and what is short.
- The save a layout was made from is overwritten by a later autosave before the user says to
  build: the copy is still built on that save as it was when the layout was made, and the
  answer says a newer save exists.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The builder MUST write each result as a new save file beside the user's saves,
  in the same session, never replacing an existing file, and only after the result has passed
  its read-back check; an interrupted write MUST leave no file in the load menu.
- **FR-002**: Each written copy MUST carry a name the game's load menu shows, which tells it
  apart from the user's own saves and from earlier copies.
- **FR-003**: Every answer that writes a copy MUST name the save it was built on (with its
  time), the copy's name, and every object added, and say what the user should look at in the
  game.
- **FR-004**: The builder MUST read every copy back before offering it and confirm each added
  object is present with the type, position, rotation, recipe, clock speed and connections it
  was given.
- **FR-005**: The builder MUST place every building type it supports, each with position,
  rotation, recipe and clock speed where they apply, and MUST list the types it supports. A
  request for any other type MUST be refused by name, with nothing written. The supported
  types cover every production, extraction, storage, power and logistics building and every
  structural piece unlocked through Tier 2; types from later tiers are added as the user's
  run reaches them.
- **FR-006**: The builder MUST lay foundations, walls and ramps on the game's world grid and
  stand buildings on them flush with the floor surface, on one or more floors, with floor
  heights that clear the tallest building below. It encloses floors with whatever walls and
  roof pieces the save has unlocked, leaving a gap wherever a belt passes through a wall.
- **FR-007**: The builder MUST NOT place anything that overlaps an existing building in the
  save or another object in the same request, except structural pieces meant to touch; a
  conflict MUST be refused naming both objects.
- **FR-008**: The builder MUST place miners and other extractors only on resource nodes with
  no extractor on them, using the world data's node positions, and bind each to its node.
- **FR-009**: The builder MUST connect placed buildings with belts, lifts, splitters and
  mergers between the correct ports, and with power poles and wires to a power source named
  in the request or placed with it, so that the copy runs when loaded. A row of machines is
  fed by one belt running past them, with a splitter at each machine, and their outputs join
  one belt through mergers; machines further down the row start once the belt fills.
- **FR-009a**: When a request needs more power than its source provides and no dedicated
  power plant exists, the builder MUST add generators beside the existing ones to cover the
  shortfall and state how much fuel they burn per minute.
- **FR-009b**: On request, the builder MUST build a power plant: a bank of the best generator
  type the save has unlocked (biomass burners, then coal generators, and so on), sized for a
  stated load ahead of time, fed by belt from one supply divided across every generator.
- **FR-010**: The builder MUST NOT route more through a belt or lift than its tier carries;
  it splits the flow across more belts or reports that a faster tier is needed.
- **FR-011**: Given an item, a rate and a location, the builder MUST work out the machines,
  clock speeds and raw inputs with exact production math from the game's own recipe data and
  lay them out on the grid with belts and power.
- **FR-012**: Before writing, the builder MUST show the layout for discussion: every object
  and its position, a top view and a side view, machine counts, power drawn and build cost;
  changing the request MUST produce a new layout without writing anything.
- **FR-013**: The builder MUST stamp a blueprint from the user's library (the game's
  blueprint folders and the repo's library) at a chosen location and rotation in quarter
  turns, keeping every object's position relative to the others and staying on the world
  grid.
- **FR-014**: The builder MUST place only buildings and recipes the save has unlocked, and
  MUST take each build's cost out of the player's inventory and dimensional depot in the copy,
  as the game itself does when the player builds. When something is locked or materials are
  short, nothing is written and the answer names what is locked and each missing item with
  the amount short (and where more of it sits, such as storage containers).
- **FR-015**: After writing, the builder MUST run the advisor's checks on the copy (production
  rates, belt capacity, power use against capacity) and report any shortfall or overload.
- **FR-016**: The builder MUST make each layout from the newest save of the chosen session
  (or from a named save), write the copy on that same save, and say which one it used.
- **FR-017**: Locations (game install, saves, blueprints, world data) MUST come from the
  existing configuration, and a missing or wrong one MUST stop the server at startup with an
  error naming the setting.
- **FR-018**: Every layout MUST put walkability and cleanliness first. These fix what a layout
  achieves, not its shape: walkways may run beside rows, down the middle or raised above the
  floor.
  - Every machine is reachable on foot along clear walkways at least 4 m wide.
  - No belt crosses a walkway at walking height: belts run under the floor or overhead, using
    lifts.
  - Belts run straight and square to the foundation grid, parallel and evenly spaced, with no
    diagonals.
  - Power wires run overhead along rows from poles at row ends or on walls, and no pole stands
    in a walkway.
  - Everything but an extractor on its node stands on foundations, never on bare ground.

### Key Entities

- **Build request**: what the user wants: either placements (types, positions, rotations,
  recipes, clock speeds) or a goal (item, rate, location, floors, constraints), or a
  blueprint to stamp with a location and rotation.
- **Layout**: the full set of objects a request will add, each with type, position, rotation,
  recipe, clock speed and connections, plus the floors, belts and power routing, machine
  counts, power drawn and build cost. A layout is shown before anything is written.
- **Placement**: one object in a layout: a building, a structural piece, a belt or lift, a
  splitter or merger, a power pole or wire; with the ports or nodes it connects to.
- **Copy**: a written save: the save it was built on and that save's time, its own name, the
  objects added, and the results of its read-back and advisor checks.
- **World grid**: the game's alignment for foundations, which every structural piece the
  builder lays snaps to.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: From an agreed layout of up to 50 machines with their floors, belts and power,
  a checked copy is ready to load in under 1 minute.
- **SC-002**: Every copy the user loads opens without error (tracked per copy the user
  confirms; target: all of them).
- **SC-003**: On read-back, 100% of the objects in every copy match what the layout said.
- **SC-004**: For every line the builder lays out, the advisor's production rates on the copy
  match the layout's planned rates to within 0.1%, and no belt carries more than its tier.
- **SC-005**: Every foundation the builder lays sits on the world grid, and every building
  placed on a floor stands within 1 cm of the floor surface.
- **SC-006**: The user's original saves are byte-for-byte identical before and after every
  build.
- **SC-007**: A stamped blueprint keeps every object's position relative to the others to
  within 1 cm, at every quarter-turn rotation.
- **SC-008**: For a goal like "60 iron plates a minute at the iron nodes west of the HUB, on
  one floor", the user goes from describing it to loading a working copy in one conversation,
  without placing anything by hand.

## Assumptions

- Copies go into the user's local single-player save folders. Saves on a dedicated server are
  out of scope for now.
- The game stays open; the user loads a copy from the load menu, and saves their own game
  first if they want to keep progress made since the save the copy was built on.
- The builder adds objects; it does not remove, move or change what is already in the save.
  Tearing down early scaffolding stays a manual job for now.
- The HUB is placed by the player: the game's opening sequence tracks the player placing it,
  so the builder neither places nor moves it.
- The builder does not know the terrain's shape; heights come from known points (see Edge
  Cases). Making structures follow the ground is out of scope for now.
- Base-game buildings only. Buildings from mods are refused by name.
- How each kind of building is stored in a save is learned from the user's own saves and
  blueprints and from the game's files; a type with no known example is one the builder
  cannot make yet.
- World data (resource node positions and purity) exists for the save's game version; the
  user's current run matches the installed game version.
- Placing blueprints this way does not require the game's blueprint unlock (Tier 4), since
  the game is not involved in placing them.
