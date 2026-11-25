# Feature Specification: Advisor

**Feature Branch**: `001-advisor-mcp`

**Created**: 2026-11-24

**Status**: Draft

**Input**: User description: "Advisor: the first stage of an MCP server that lets Claude understand a Satisfactory game and help the user plan a smooth, blueprint-driven run to launching the space elevator's final phase. This stage reads files only; later stages (live view of the running game, and an in-game builder mod that places buildings and blueprints) extend the same server and are out of scope here. Claude, through MCP tools, can: list the user's saves and pick one; see what is built in a save (every production building, its recipe, clock speed and position, totals per building type, production and consumption rates per item); see the layout as a top-down map rendered from building positions; see progression (space elevator phase and what the next phase needs, milestones, MAM research, alternate recipes unlocked); browse the user's blueprints across all blueprint session folders (name, description, size, buildings and recipes inside, build cost, which folders hold each); plan production for a target item and rate from the game's own recipe data, optionally limited to unlocked recipes. Constraints: locations come from configuration and fail loudly when missing; nothing is written to game data; tests run against checked-in samples plus a real-data suite. The user is the only user today."

## Clarifications

### Session 2026-11-24

- Q: When there's more than one way to make a part, how should the planner choose? → A: By
  goal: fewest raw resources by default; a plan may instead ask for fewest machines or least
  power.
- Q: What should the map show besides machines? → A: Everything placed: machines,
  foundations, extractors, belts, pipes, rails, power lines, walls and decorations, with
  categories that can be shown or hidden.
- Q: Should the blueprint search also cover the blueprints saved in this repo, or only the
  game's own folders? → A: Both: the game's blueprint session folders and the repo's
  blueprint library, marking where each blueprint lives.
- Q: Should the advisor check whether belts and pipes are fast enough for what's meant to
  flow through them? → A: Yes: flag belts and pipes too slow for their planned flow.
- Q: While you're playing and the game keeps saving, should the advisor move to the newest
  save on its own? → A: Yes: follow the newest save of the same session, and say which save
  each answer comes from.
- Q: When Claude is planning for the game you're playing, should the planner stick to the
  recipes you've unlocked unless told otherwise? → A: No: every recipe by default; only the
  save's unlocked recipes when asked.
- Q: When you ask for your best blueprint for a job, should the advisor score them, or just
  give the facts and let Claude judge? → A: Facts plus simple scores: output per foundation
  of space, machine capacity left unused, and build cost per unit of output.
- Q: Should the advisor also know what you haven't unlocked yet and what each costs? → A:
  Yes: it works from knowledge of the whole game (every part, recipe, building, milestone
  and research, locked or not, with costs and prerequisites) and never hides content the
  user hasn't reached.
- Q: Should the advisor understand buildings and recipes that mods add, or just the base
  game? → A: All of it: base game plus the buildings, items and recipes of installed mods.
- Q: Should the map and advice cover every resource node in the world, not just the ones
  already tapped? → A: Every node in the world, with type, purity, and tapped or free.
- Q: Should the advisor know what you're holding (storage, inventory, dimensional depot,
  space elevator deliveries)? → A: Yes, all of it; advice is based on what the user has.
- Q: Does turning a goal into a build plan belong in this feature? → A: No: it is the next
  feature, built on this one.
- Q: How should free resource nodes be marked? → A: On the advisor's map images now;
  markers in the game's own map wait for the builder stage.
- Q: How should the user's last save serve as the model build order? → A: This feature
  compares two saves; the next feature walks the save history to read the model order.
- Q: How should the map handle vertical factories whose floors stack? → A: Top-down views
  limited to one floor or a height range, plus side views.
- Q: Should the advisor understand trains, drones and trucks? → A: Yes: routes, stations,
  what each carries, and an estimated rate per minute.
- Q: Should the advisor know where the uncollected collectibles are? → A: Yes: every
  collectible in the world, collected or not, on the map and searchable by distance.
- Q: Should the advisor treat power grid by grid, not just give totals? → A: Per grid: what
  generates, what draws, battery storage, and how close each grid is to tripping.
- Q: In what order should the advisor's abilities arrive? → A: By game stage, starter
  knowledge first: stage 1 early game (including crash sites and AWESOME Sink tickets),
  stage 2 mid game (pipes and fluids, trucks and drones, side views), stage 3 late game
  (trains, nuclear), stage 4 mods. Each stage is usable on its own.

## User Scenarios & Testing *(mandatory)*

The actor in every story is Claude, acting for the user in a conversation, through the
server's tools. "The user asks" means the user asks Claude, and Claude uses the tools to
answer.

Stories are grouped by game stage, in the order the user meets things in a run. Each stage
is usable on its own; within a stage, stories are in priority order. The advisor reads any
save at any point in the game; the stages decide which abilities arrive first.

**Stage 1 — Early game**

### User Story 1 - Read a save (Priority: P1)

The user names a save, or asks for their latest one. Claude lists the saves it can see,
picks the right one, and reports what is built: how many of each building, what each
production building makes at what clock speed, the resulting production and consumption
rate of every item, and what the user holds in storage, inventory and the dimensional
depot. Items consumed faster than they are produced stand out as shortfalls; items produced
and never consumed stand out as surpluses.

**Why this priority**: every other question starts from knowing what exists and what the
user has.

**Independent Test**: point the server at a checked-in sample save whose contents are
known, and confirm the reported building counts, recipes, rates and stock match it.

**Acceptance Scenarios**:

1. **Given** a configured save folder holding several sessions, **When** the user asks
   which saves exist, **Then** Claude lists each save with its session name, save name,
   save time and game version, newest first.
2. **Given** a chosen save, **When** the user asks what is built, **Then** Claude reports
   counts per type for everything placed and, for each production building, its recipe,
   clock speed and position.
3. **Given** a chosen save with a factory that consumes more iron plates than it makes,
   **When** the user asks for production rates, **Then** iron plate appears as a shortfall
   with its produced rate, consumed rate and the difference.
4. **Given** a chosen save, **When** the user asks what they have, **Then** Claude reports
   item stock in storage containers, the player's inventory and the dimensional depot, each
   separately and in total.
5. **Given** the user is working from a session and the game autosaves after Claude's last
   answer, **When** the user asks again, **Then** the answer comes from the new autosave and
   names it.
6. **Given** the user named a specific older save, **When** the game saves again, **Then**
   answers keep coming from the named save.
7. **Given** two saves of the same session, **When** the user asks what changed between
   them, **Then** Claude reports what was built, removed or changed (buildings by type and
   position, recipes and clock speeds), what was unlocked, and how stock and space elevator
   deliveries moved.
8. **Given** a save that contains buildings or items the game data does not know (for
   example from a mod that is not installed), **When** it is read, **Then** those entries
   are reported as unknown with their internal names, and everything else is still
   reported.

---

### User Story 2 - Know where the run stands and what to unlock next (Priority: P2)

The user asks where they are in the run. Claude reports the current space elevator phase,
what it requires, how much is delivered and how much remains; the milestones, MAM research
and alternate recipes unlocked; and everything still locked, with costs and prerequisites,
so it can suggest what to unlock next. Claude works from knowledge of the whole game, not
only what the user has reached.

**Why this priority**: knowing the next target turns the save overview into a direction.

**Independent Test**: read a checked-in sample save at a known progression point and
confirm the reported phase, deliveries and unlocks match.

**Acceptance Scenarios**:

1. **Given** a save partway through the run, **When** the user asks for progression,
   **Then** Claude reports the current space elevator phase, the items and quantities it
   requires, how many of each are delivered so far, and how many remain.
2. **Given** a save, **When** the user asks what is unlocked, **Then** Claude lists the
   milestones, MAM research and alternate recipes unlocked.
3. **Given** a save, **When** the user asks what to unlock next, **Then** Claude sees every
   milestone, research and alternate recipe still locked, each with its cost, what it
   unlocks, and what must be unlocked first.
4. **Given** any part, building or recipe in the game, including ones the save has never
   reached, **When** the user asks about it, **Then** Claude can describe it, how it is made,
   what it is used in, and what unlocks it.
5. **Given** a save that has completed the final phase, **When** the user asks for
   progression, **Then** Claude reports the run as complete.

---

### User Story 3 - Find the early-game wins: crash sites, tickets, nodes, collectibles (Priority: P3)

At the start of a run the user wants the quick wins: crash sites to loot (hard drives and
the parts inside), parts worth sinking for AWESOME Sink coupons, the nearest good resource
nodes, and nearby somersloops, mercer spheres and power slugs. Claude knows where all of
these are in the world, which ones this save has already taken, and what each is worth.

**Why this priority**: early tickets, early hard drives and the right first nodes shape the
whole opening of a run.

**Independent Test**: read a checked-in sample save near the start of a game and confirm
the nearest crash sites, their loot and opening requirements, sink values and nearest
nodes match the game.

**Acceptance Scenarios**:

1. **Given** a chosen save and a place (a position or a building), **When** the user asks
   for the nearest crash sites, **Then** Claude receives the closest unopened ones with
   their distances, what each holds (its hard drive and loot), and what opening it needs
   (power or items).
2. **Given** a chosen save, **When** the user asks what to sink for coupons, **Then** Claude
   receives the items the user holds (stock and unlooted crash-site loot nearby), ranked by
   the sink points they would earn, plus the points and coupons the save has now.
3. **Given** a number of coupons, **When** the user asks what they can buy, **Then** Claude
   lists the shop items with their prices, marking what the save has already bought.
4. **Given** a resource, a purity and a place, **When** the user asks for the nearest free
   nodes, **Then** Claude receives the closest untapped nodes of that kind with their
   distances.
5. **Given** a kind of collectible (somersloop, mercer sphere, power slug by colour) and a
   place, **When** the user asks for the nearest ones, **Then** Claude receives the closest
   uncollected ones with their distances.

---

### User Story 4 - Keep power grids and belts healthy (Priority: P4)

The user asks whether their power will hold and whether any belt is too slow. Claude
reports each power grid separately (generators, consumption, batteries, headroom before it
trips) and flags belts whose planned flow exceeds their capacity.

**Why this priority**: an overloaded grid or an undersized belt is the most common early
failure, and totals hide both.

**Independent Test**: read checked-in sample saves with a known overloaded grid and known
overloaded belts, and confirm exactly those are flagged.

**Acceptance Scenarios**:

1. **Given** a chosen save, **When** the user asks about power, **Then** Claude reports each
   separate power grid: its generators and capacity, its consumption, its battery storage,
   and its headroom before it trips, plus totals across all grids.
2. **Given** a save where a Mk2 belt carries the output of machines that together make more
   than a Mk2 belt can move, **When** the user asks for bottlenecks, **Then** that belt is
   flagged with its capacity, the planned flow through it, and its position.
3. **Given** a save with a belt that splits and merges, **When** flow is worked out,
   **Then** it follows the splitters, mergers and storage in its path.

---

### User Story 5 - Browse and inspect the blueprint library (Priority: P5)

The user asks what blueprints they have for a job ("anything that makes reinforced
plates?", "my smallest smelter block"). Claude searches the game's blueprint session
folders and the repo's blueprint library and reports matching blueprints with their
description, footprint, the buildings and recipes inside, what they produce and consume per
minute, their build cost, their scores, and where each lives.

**Why this priority**: the run is built from the user's existing blueprints first
(recorded decision).

**Independent Test**: point the server at a folder of checked-in sample blueprints and
confirm search results, contents, rates, costs and scores match the known blueprints.

**Acceptance Scenarios**:

1. **Given** the game's blueprint session folders and the repo's library holding hundreds
   of blueprints, **When** the user searches by a word in the name or description, **Then**
   Claude lists the matches with where each is found.
2. **Given** a blueprint, **When** the user asks what is in it, **Then** Claude reports its
   description, footprint, buildings by type, the recipe each production building runs, its
   per-minute inputs and outputs, and its total build cost in items.
3. **Given** a search by what a blueprint produces (an item), **When** the user asks,
   **Then** Claude lists blueprints whose production buildings output that item.
4. **Given** several blueprints that make the same item, **When** the user asks for the best
   one, **Then** Claude receives each one's scores (output per foundation, unused machine
   capacity, build cost per unit of output) and can rank them by any of the three.
5. **Given** the same blueprint name in two places with different contents, **When** the
   user asks about it, **Then** Claude reports that the copies differ and how (buildings,
   recipes or cost).
6. **Given** a blueprint that is in the repo's library but in no game session folder, or in
   a game session folder but not in the repo, **When** the user asks about it or lists the
   library, **Then** Claude reports where it is and where it is missing.
7. **Given** a blueprint and a chosen save, **When** the user asks whether they can build
   it now, **Then** Claude compares its build cost with what the player can build from (the
   inventory and the dimensional depot) and lists anything short, with how much.

---

### User Story 6 - Plan production for a target (Priority: P6)

The user asks how to make an item at a rate ("10 modular frames a minute", "everything this
phase still needs in 2 hours"). Claude returns the chain of recipes, the number of each
machine and its clock speed, the raw resources needed per minute, and the power the chain
draws.

**Why this priority**: it turns "what the phase needs" into "what to build", and it works
from game data alone, without a save.

**Independent Test**: plan a few targets whose correct answers are known from the game's
recipe data and confirm machine counts, raw inputs and power match.

**Acceptance Scenarios**:

1. **Given** a target item and rate, **When** the user asks for a plan, **Then** Claude
   returns each recipe used, machines and clock speeds per recipe, raw resources per minute
   and total power.
2. **Given** several allowed recipes for the same item and no stated goal, **When** a plan is
   made, **Then** the recipes chosen minimise total raw resources per minute.
3. **Given** a plan request that asks for fewest machines or least power, **When** the plan
   is made, **Then** the recipes chosen minimise that instead.
4. **Given** a chosen save and no request to limit recipes, **When** a plan is made, **Then**
   it may use any recipe in the game data and states that it used every recipe.
5. **Given** a chosen save, **When** the user asks for a plan limited to that save's
   unlocks, **Then** only recipes that save has unlocked are used.
6. **Given** a target that cannot be made with the allowed recipes, **When** the user asks
   for a plan, **Then** Claude reports which item has no allowed recipe and which unlock
   would provide one.
7. **Given** several targets at once (for example a whole phase's requirements over a time
   window), **When** the user asks, **Then** one combined plan is returned that shares
   intermediate products instead of planning each target separately.
8. **Given** the user names a recipe to use or avoid, **When** a plan is made, **Then** the
   plan honours that choice.

---

### User Story 7 - See the layout as a map (Priority: P7)

The user asks where things are or where there is room ("where's my steel?", "is there space
east of the main base?"). Claude renders a top-down map of the save, which it can look at,
and can zoom to a region, show one floor or height range, show or hide categories, and
highlight buildings by type, recipe or item. Resource nodes, crash sites and collectibles
appear as categories, marked taken or free.

**Why this priority**: the map is what lets Claude reason about space and is the groundwork
for the builder stage, but every earlier story is useful without it.

**Independent Test**: render the map of a checked-in sample save and confirm buildings and
nodes appear at their known positions, and that region, floor, category and highlight
options each change the image as expected.

**Acceptance Scenarios**:

1. **Given** a chosen save, **When** the user asks for the map, **Then** Claude receives a
   top-down image showing everything placed in the save (machines, foundations, extractors,
   belts, pipes, rails, power lines, walls, decorations) at their positions, with a scale and
   north marker.
2. **Given** a region (a centre and size, or the area around a building from the save
   overview), **When** the user asks for that region, **Then** the image shows only that
   region at a larger scale.
3. **Given** a vertical factory with several floors, **When** the user asks for one floor
   or a height range, **Then** the top-down image shows only what lies within that height,
   so floors do not draw over each other.
4. **Given** a map request that hides some categories (for example power lines and
   decorations), **When** the image is made, **Then** those categories are left out and the
   rest are drawn.
5. **Given** a building type, recipe or item, **When** the user asks to highlight it,
   **Then** matching buildings are drawn distinctly from the rest; for an item, the
   buildings whose recipe produces or consumes it.
6. **Given** a chosen save, **When** the user asks for the map with resource nodes, crash
   sites or collectibles shown, **Then** each appears in the shown area marked tapped or
   free, opened or unopened, collected or uncollected.
7. **Given** a chosen save, **When** the user asks for the map as data, **Then** Claude
   receives the positions and footprints of everything placed, which it can reason about
   directly, not only an image.

---

**Stage 2 — Mid game**

### User Story 8 - Fluids, trucks, drones and side views (Priority: P8)

As the run reaches coal power and oil, the user works with pipes and fluids, starts moving
goods by truck and drone, and builds taller. Claude flags pipes too small for their flow,
reports each truck and drone route with an estimated rate, and can show any region from the
side.

**Why this priority**: none of this matters until pipes and vehicles appear in the run.

**Independent Test**: read checked-in sample saves with a known overloaded pipe, a known
truck route and a known drone route, and render a side view of a known multi-floor build.

**Acceptance Scenarios**:

1. **Given** a save where a pipe is asked to carry more fluid than its capacity, **When** the
   user asks for bottlenecks, **Then** that pipe is flagged with its capacity, planned flow
   and position.
2. **Given** a save with trucks or drones, **When** the user asks about transport, **Then**
   Claude reports each route: its stations or ports, what is loaded and unloaded where, the
   vehicles on it, and an estimated rate per minute for each item carried.
3. **Given** a belt fed by a truck station or drone port, **When** the user asks for
   bottlenecks, **Then** the station's estimated unloading rate is used as that belt's input.
4. **Given** a region, **When** the user asks for a side view from north, south, east or
   west, **Then** Claude receives an image of that region seen from the side, showing how
   floors stack and where belts, pipes and lifts run between them.

---

**Stage 3 — Late game**

### User Story 9 - Trains and nuclear (Priority: P9)

The user builds a train network to feed a large central factory and moves to nuclear power.
Claude reports each train route with an estimated rate, uses station rates in belt checks,
and tracks nuclear fuel use and waste: how much is produced, where it is stored, and how
fast it grows.

**Why this priority**: trains and nuclear come last in a run, and everything earlier works
without them.

**Independent Test**: read checked-in sample saves with a known train route and a known
nuclear setup and confirm the reported routes, rates and waste figures.

**Acceptance Scenarios**:

1. **Given** a save with trains, **When** the user asks about transport, **Then** Claude
   reports each train route: its stations, what is loaded and unloaded at each, the trains
   on it, and an estimated rate per minute for each item carried.
2. **Given** a belt fed by a train station, **When** the user asks for bottlenecks, **Then**
   the station's estimated unloading rate is used as that belt's input.
3. **Given** a save with nuclear power plants, **When** the user asks about nuclear, **Then**
   Claude reports fuel used and waste produced per minute, waste stored and where, and how
   long until storage fills at the current rate.

---

**Stage 4 — Mods**

### User Story 10 - Know what installed mods add (Priority: P10)

The user plays with mods that add buildings, items or recipes. Claude knows those as well
as it knows the base game, and saves, blueprints, plans, progression and the map all treat
modded content like base-game content.

**Why this priority**: most of the user's mods change how things are built rather than
what is made, and the base game is complete without them.

**Independent Test**: install a mod that adds a building and a recipe, then confirm the
advisor describes both, counts the building in a save that uses it, and can use the recipe
in a plan.

**Acceptance Scenarios**:

1. **Given** a mod installed in the configured game install that adds a building, **When**
   the user asks about it or a save contains it, **Then** Claude knows its name, what it does,
   its build cost, and its power use.
2. **Given** a mod that adds a recipe, **When** a plan is made, **Then** the recipe is
   available to the plan like any base-game recipe, and the plan says it comes from that mod.
3. **Given** no mods installed, **When** the advisor starts, **Then** it works from the base
   game alone.
4. **Given** a save containing content from a mod that is not installed now, **When** it is
   read, **Then** that content is reported as unknown with its internal names and the mod it
   probably came from, where that can be told from the name.

---

### Edge Cases

- A configured location (game install, save folder, blueprint folder, repo library, world
  data folder) is missing or does not exist: the server stops at startup with an error
  naming the setting.
- A save the reader cannot parse (an older or newer game version, a corrupt file): that
  save is reported as unreadable with the reason; other saves still list.
- A save is being written by the game at the moment it is read (an autosave in progress):
  the read fails with a clear message, and a later read succeeds; no partial result is
  presented as complete.
- A blueprint whose description file is missing, or a description file without its
  blueprint: reported as incomplete; the rest of the library still lists.
- Production buildings with no recipe set, paused, or on standby: counted, marked as idle,
  and excluded from production rates.
- Clock speeds above 100% (power shards) and production amplification (somersloops):
  reflected in rates and power.
- A crash site whose loot or opening requirement cannot be determined: it is still listed
  with its position and hard drive, and the unknown parts are marked unknown rather than
  guessed.
- Belts and pipes that split, merge, pass through storage or lead nowhere: the planned flow
  follows splitters, mergers and storage, and takes the estimated rate of a station or port
  that feeds it; a line whose flow cannot be worked out (for example a loop) is reported as
  unknown rather than guessed.
- A transport route whose trip time is not recorded in the save: its stations, cargo and
  vehicle capacity are still reported, and its rate is marked as unknown rather than
  guessed.
- Modded content in a save from a mod that is not installed now: unknown buildings and
  items are reported by internal name, never dropped silently and never fatal.
- A mod whose data cannot be read (an unusual format, a damaged file): that mod is reported
  as unreadable by name; the base game and other mods still load.
- A very large save (tens of thousands of objects): still readable within the success
  criteria below.
- The game updates and its data changes: answers use the data from the configured install
  as it is now.

## Requirements *(mandatory)*

### Functional Requirements

**Configuration and safety (all stages)**

- **FR-001**: The system MUST take the game install location, one or more save folders,
  the game's blueprint folder, the repo's blueprint library location and the folder of
  extracted world data from configuration, and MUST stop at startup with an error naming the
  setting when any is missing or does not exist.
- **FR-002**: The system MUST NOT write, move or delete anything in the game install, save
  folders, blueprint folders or mod-manager configuration.
- **FR-003**: The system MUST report buildings and items not found in the game data or the
  installed mods by their internal names rather than omit them or fail.

**Stage 1 — Read a save (Story 1)**

- **FR-004**: Users MUST be able to list saves across all configured save folders with
  session name, save name, save time and game version, newest first.
- **FR-005**: Users MUST be able to choose a save by name or ask for the most recent save
  overall or of a session.
- **FR-006**: When working from a session (rather than one named save), every answer MUST
  come from that session's newest save at the time of the question; when the game has
  saved since the last answer, the newer save is read. Naming a specific save stays on that
  save. Every answer MUST state which save (name and save time) it comes from.
- **FR-007**: Users MUST be able to compare two saves of the same session and get what was
  built, removed or changed (buildings by type and position, recipes, clock speeds), what
  was unlocked, and the change in stock and space elevator deliveries.
- **FR-008**: For a chosen save, the system MUST report every production, extraction and
  power building with its type, recipe (where it has one), clock speed, amplification,
  idle state and position.
- **FR-009**: For a chosen save, the system MUST report counts per type for everything
  placed, not only production buildings (logistics, storage, transport, power network,
  structures and decorations included).
- **FR-010**: For a chosen save, the system MUST compute per-item production and
  consumption rates per minute from each running building's recipe, clock speed and
  amplification, including fuel burned and waste produced by power generators, and MUST
  mark items with net shortfall or net surplus.
- **FR-011**: For a chosen save, the system MUST report item stock in storage containers,
  the player's inventory and the dimensional depot, separately and in total.

**Stage 1 — Where the run stands (Story 2)**

- **FR-012**: For a chosen save, the system MUST report the current space elevator phase,
  the items and quantities it requires, how many of each are delivered so far and how many
  remain, or that the final phase is done.
- **FR-013**: For a chosen save, the system MUST list unlocked milestones, completed MAM
  research and unlocked alternate recipes.
- **FR-014**: For a chosen save, the system MUST list every milestone, MAM research and
  alternate recipe not yet unlocked, with its cost, what it unlocks, and its prerequisites.
- **FR-015**: The system MUST answer about any item, building, recipe, milestone or
  research in the game data (how it is made, what it is used in, what unlocks it) whether
  or not a save has reached it. Nothing is hidden for being unseen.

**Stage 1 — Early-game wins (Story 3)**

- **FR-016**: The system MUST know every crash site in the world with its position, its
  hard drive, the loot it holds, and what opening it requires (power or items), and for a
  chosen save whether each is opened and looted. Users MUST be able to find the nearest
  unopened crash sites to a position or building.
- **FR-017**: The system MUST know the AWESOME Sink points of every item. For a chosen save
  it MUST report the current sink points and coupons, rank the items the user holds (stock,
  and loot in unopened crash sites within a given distance) by the points they would earn,
  and list the coupon shop's items with prices, marking those already bought.
- **FR-018**: The system MUST know every resource node in the world (solid nodes, fluid
  and gas well nodes, and geysers) with its resource, purity and position, and for a chosen
  save whether each is tapped. Users MUST be able to find the nearest untapped nodes of a
  given resource and purity to a position or building.
- **FR-019**: The system MUST know every collectible in the world (somersloops, mercer
  spheres, power slugs by colour) with its position, and for a chosen save whether each is
  collected. Users MUST be able to find the nearest uncollected ones of a kind to a position
  or building.

**Stage 1 — Power grids and belts (Story 4)**

- **FR-020**: For a chosen save, the system MUST identify each separate power grid (as
  divided by unconnected wiring and open switches) and report, per grid, its generators and
  generating capacity, its consumption, its battery capacity and charge, and its headroom
  before it trips; and the same figures totalled across all grids.
- **FR-021**: For a chosen save, the system MUST follow belt connections between buildings,
  work out the planned flow through each belt from the rates of the buildings feeding it,
  and flag every belt whose planned flow exceeds its capacity, with its tier, capacity,
  planned flow and position.

**Stage 1 — Blueprint library (Story 5)**

- **FR-022**: The system MUST index blueprints across all of the game's blueprint session
  folders and the repo's blueprint library (its library, work-in-progress and imported
  sections), and let users search by text in name or description and by produced item.
- **FR-023**: For a blueprint, the system MUST report its description, footprint, buildings
  by type, recipes run, per-minute inputs and outputs, and total build cost in items.
- **FR-024**: For each blueprint with production buildings, the system MUST compute three
  scores: per-minute output of each product per foundation of footprint; the share of
  machine capacity its own internal ratios leave unused, assuming its external inputs are
  fully supplied and its outputs taken away; and total build-cost items per unit of output
  per minute. Search results MUST be sortable by each score.
- **FR-025**: The system MUST report where each blueprint lives (which game session folders,
  which repo section) and whether same-named copies are identical or differ, and in what.
- **FR-026**: The system MUST report blueprints missing their paired file as incomplete
  without stopping the rest of the index.
- **FR-027**: For a chosen save and a blueprint, the system MUST say whether its build cost
  is covered by the inventory and dimensional depot, and list any shortfall per item.

**Stage 1 — Planning (Story 6)**

- **FR-028**: Users MUST be able to request a plan for one or more target items at given
  rates, or for quantities over a time window.
- **FR-029**: A plan MUST list each recipe used, machine count and clock speed per recipe,
  raw resources per minute, and total power draw.
- **FR-030**: Plans MUST use recipe, item and building data read from the configured game
  install, including its installed mods once Stage 4 is in place.
- **FR-031**: Plans MUST use every recipe in the game data by default, even when a save is
  chosen. Users MUST be able to limit a plan to the recipes a chosen save has unlocked, and
  to name recipes to use or avoid. Each plan MUST state which recipe set it used.
- **FR-032**: Where several allowed recipes can make an item, the plan MUST choose recipes
  that minimise a goal: total raw resources per minute by default, or, when the request asks,
  total machine count or total power draw. The plan MUST state which goal it used.
- **FR-033**: When a target cannot be made with the allowed recipes, the system MUST report
  the blocking item and the unlock that would provide a recipe for it.
- **FR-034**: Multiple targets in one request MUST be planned together, sharing
  intermediate products.

**Stage 1 — Map (Story 7)**

- **FR-035**: For a chosen save, the system MUST produce a top-down image of everything
  placed (machines, foundations, extractors, belts, pipes, rails, power lines, walls,
  decorations) at their positions, with scale and orientation shown, that Claude can view.
  Resource nodes, crash sites and collectibles MUST be available as categories, each marked
  taken or free for the chosen save.
- **FR-036**: Users MUST be able to restrict the map to a region (a centre and size, or the
  area around a given building) and to a height range or single floor, to show or hide
  categories, and to highlight buildings by type, by recipe, or by item (buildings whose
  recipe produces or consumes it).
- **FR-037**: For a chosen save, the system MUST also provide the positions and footprints
  of everything placed as data, filterable by the same categories.

**Stage 2 — Fluids, trucks, drones and side views (Story 8)**

- **FR-038**: The belt check MUST extend to pipes: follow pipe connections, work out the
  planned fluid flow, and flag every pipe whose planned flow exceeds its capacity, with its
  tier, capacity, planned flow and position.
- **FR-039**: For a chosen save, the system MUST report every truck and drone route:
  stations or ports, what each loads and unloads, the vehicles on it, and an estimated rate
  per minute per item from vehicle capacity and trip time, or the rate marked unknown when
  the trip time cannot be determined. Belts fed by these stations MUST use that rate.
- **FR-040**: For a region, the system MUST produce a side view from north, south, east or
  west, with the same category, height and highlight options as the top-down map, showing
  vertical stacking and the belts, pipes and lifts between floors.

**Stage 3 — Trains and nuclear (Story 9)**

- **FR-041**: For a chosen save, the system MUST report every train route: stations, what
  each loads and unloads, the trains on it, and an estimated rate per minute per item from
  train capacity and trip time, or the rate marked unknown when the trip time cannot be
  determined. Belts fed by train stations MUST use that rate.
- **FR-042**: For a chosen save with nuclear power, the system MUST report fuel used and
  waste produced per minute, waste stored and where, and the time until that storage fills
  at the current rate.

**Stage 4 — Mods (Story 10)**

- **FR-043**: The system MUST read the buildings, items and recipes added by every mod
  installed in the configured game install, and MUST treat them like base-game content in
  saves, blueprints, progression, plans and the map, labelled with the mod they come from.
- **FR-044**: A mod whose data cannot be read MUST be reported by name as unreadable without
  stopping the base game or other mods from loading.

### Key Entities

- **Save**: one saved game; session name, save name, save time, game version, and the
  world state read from it.
- **Building**: a placed building in a save or blueprint; type, position, rotation,
  footprint, and for production buildings recipe, clock speed, amplification and idle
  state.
- **Item rate**: for one item, the per-minute produced and consumed amounts and their net.
- **Stock**: items held in storage containers, the player's inventory and the dimensional
  depot.
- **Progression**: space elevator phase, its requirements delivered and remaining, unlocked
  milestones, MAM research and alternate recipes.
- **Crash site**: a fixed wreck in the world; position, hard drive, loot, opening
  requirement, and for a chosen save whether it is opened and looted.
- **Sink standing**: AWESOME Sink points per item, the save's points and coupons, and the
  coupon shop's items and prices.
- **Resource node**: a fixed spot in the world where a resource can be extracted; resource,
  purity, position, and for a chosen save whether it is tapped.
- **Collectible**: a fixed pickup in the world (somersloop, mercer sphere, power slug); kind,
  position, and for a chosen save whether it is collected.
- **Power grid**: a set of buildings joined by power lines; generators, consumers, batteries,
  capacity, consumption and headroom.
- **Logistics line**: a belt or pipe run between buildings; its tier, capacity, the
  buildings it connects, and its planned flow.
- **Transport route**: a truck, drone or train route; its stations or ports, vehicles,
  cargo loaded and unloaded at each stop, and estimated rate per item.
- **Blueprint**: a saved blueprint; name, description, footprint, buildings, recipes,
  per-minute inputs and outputs, build cost, scores, and where it lives (game session
  folders, repo sections).
- **Game data**: the whole game as exported by the configured game install: items,
  buildings, recipes (standard and alternate), milestones, MAM research, space elevator
  phases, sink points, the coupon shop, their costs and their prerequisites, plus what each
  installed mod adds.
- **Plan**: targets, goal, recipe set, recipes with machine counts and clock speeds, raw
  inputs and power.
- **Map view**: a top-down or side image, or position data, for a save, optionally limited
  to a region, height range and categories, with highlighted buildings.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every checked-in sample save, reported building counts, per-item rates
  and stock match the known contents exactly.
- **SC-002**: Every save in the user's real save folders either reads successfully or is
  reported as unreadable with a reason; none crashes the server or is skipped silently.
- **SC-003**: Reading the largest real save and answering what is built takes under 20
  seconds; follow-up questions answer in under 2 seconds while no newer save exists, and
  within the same 20 seconds when a newer save must be read.
- **SC-004**: Asked "where am I in the run and what does this phase still need?" on a real
  save, Claude answers correctly using only the server's tools.
- **SC-005**: On a real save near the start of a game, the nearest crash sites, their loot
  and opening requirements, and the sink values of the user's items match what the game
  shows.
- **SC-006**: In checked-in sample saves with a known overloaded grid and known overloaded
  belts, every overloaded one is flagged and no healthy one is.
- **SC-007**: All of the user's real blueprints (about 790 today) are indexed, each either
  readable or reported as incomplete, and the first full index takes under 60 seconds.
- **SC-008**: Plans for a set of reference targets match hand-checked answers from the
  game's recipe data for machine counts, raw inputs and power, to within rounding.
- **SC-009**: In a real conversation, the user can go from "what should I build next?" to a
  named existing blueprint and a plan for its inputs without leaving the conversation.
- **SC-010**: In checked-in sample saves with known pipes, truck, drone and train routes,
  overloaded pipes are flagged and route rates match hand-checked estimates.
- **SC-011**: With the user's mod profile installed, every building and recipe those mods
  add is known to the advisor, or the mod is reported as unreadable by name.

## Assumptions

- Stage boundaries follow the run roughly, not exact tiers: stage 1 covers the start of a
  game through the first space elevator phase; stage 2 roughly coal power through oil;
  stage 3 trains, nuclear and beyond. The advisor reads a save from any point in the game;
  the stages set the order in which abilities are built.
- Rates are the nominal rates implied by recipes, clock speeds and amplification. Belt and
  pipe capacity is checked against those nominal rates; what actually flows in the running
  game (starved inputs, backed-up outputs) is left to the live-view stage.
- An even split is assumed at splitters unless the save records a filter or a smart or
  programmable splitter's rules, in which case those rules are followed.
- "Room" on the map means space free of the user's buildings. Terrain, cliffs and water are
  not in save files and are not shown.
- A floor is a level of foundations at one height; floors are found from the foundation
  heights in the save, and a height range can always be given directly instead.
- Save folders include the main local saves folder and may include others (such as a
  dedicated server's saves); each is configured explicitly.
- The configured install is the source of truth: the base game's exported data plus the
  mods installed in it at the time. Which mods are installed is whatever the mod manager
  last put there; the advisor does not install or remove mods.
- The user is the only user; there are no accounts or access controls in this stage.
- Out of scope for this stage: writing to any game data, the running game, placing
  buildings, planning new belt and pipe routes, and terrain.
- Free resource nodes, unopened crash sites and uncollected collectibles are marked on the
  advisor's map images. Markers inside the game's own map wait for the builder stage, which
  can place them while the user plays.
- Turning a goal into an organised build plan is the next feature, built on this one. It
  treats the run as weighted pieces that evolve with what the user has, not a fixed
  strategy, and builds them per phase, starter pieces first rather than end-game pieces. Its
  starting style is the one in the user's latest save: stage-by-stage vertical builds
  (smelting, then constructing, assembling, manufacturing), good-looking and optimized from
  the start, drawn from blueprints, with local nodes and the dimensional depot as options
  rather than rules. It will use the comparison of successive saves to read the build order
  of a model run (the user's `grass_1.11` session) and improve on it with exact numbers.
  Power is planned ahead of demand: early on, power is added piece by piece alongside the
  basic supply builds; once fuel power is available, plans start with a power build sized
  for the next stretch of work ("build this first"), and modules carry their own power
  expansion.
