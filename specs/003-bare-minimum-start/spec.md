# Feature Specification: Bare-minimum start

**Feature Branch**: `003-bare-minimum-start`

**Created**: 2026-11-27

**Status**: Draft

**Input**: User description: "Bare-minimum start: for the user's current run, work out the smallest set of HUB upgrades and milestones to unlock, and in what order, to start automating the basics (iron, copper and limestone into plates, rods, screws, wire, cable and concrete; then reinforced plates, rotors and smart plating for space elevator phase 1), with the parts each step costs and where they come from; and, with what is unlocked at each step, build just enough to start producing those basics. Each resource node, or group of nodes close together, gets its own special one-off building (an outpost fitted to its spot: floor, walls, roof, the miners inside, the output leaving toward the factory). Production stands on floors following the project's walkability and cleanliness rule (FR-018 of 002-builder). Heights, storeys and roofs are decided as part of this design. The AI plans from the save and the game data, writes copies of the save as the builder does, and the user confirms plans and loads copies; it repeats as the run unlocks more. Builds on 001-advisor-mcp (progression, what_to_unlock, plans) and 002-builder (placing, floors, belts, power, goal lines)."

## Overview

A new run starts with nothing. Today the advisor can say what is locked and the builder can
place what is unlocked, but nothing ties them together: the user still decides what to unlock
next, works out what each step costs, and asks for each building. This feature makes the start
of a run a plan the AI drives: the shortest path of unlocks to automating the basics, what each
step costs and where each part comes from, and at every step a build of just enough to make the
parts the next steps need. Mining happens in outposts, one special building per node or group
of nodes, fitted to where the nodes are; production stands on clean, walkable floors. The user
confirms each plan, loads each copy, and plays on; the next save picks the plan up where the
run is.

The first target is space elevator phase 1 (its Smart Plating, made from reinforced plates and
rotors, which come from plates, rods and screws); the same planning carries on to later phases.

## Clarifications

### Session 2026-11-27

Decided during the autonomous run without the user (each logged in
`specs/002-builder/open-items.md` under "Decided without you", to revisit):

- Q: How far does this feature go? → A: Through space elevator phase 1 (Tiers 0–2). Later phases
  are planned only as far as the builder can build; anything needing fluids waits for pipes.
- Q: Where does production stand? → A: Beside the outpost of its resource: a site per resource,
  its parts gathered in storage containers at the site for the player to carry to the HUB and
  the space elevator. No belts between sites or to the HUB.
- Q: How does a step's build come to the user? → A: One copy per step, holding all of that
  step's outposts and lines.
- Q: How is a site powered before coal? → A: Its own biomass burners, fed by belt from one
  storage container the player fills; the plan says how much fuel an hour of running takes.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The shortest unlock path to the basics (Priority: P1)

The user asks what to unlock next. The AI answers with the path from where the run stands to the
target: the HUB upgrades and milestones to unlock, in order, and nothing the target does not
need. Each step shows what it costs, how much of each part the user already holds (inventory,
dimensional depot, storage containers), how much the factory already makes, and how to get the
rest (crafted by hand at the craft bench while nothing makes it, or made by what the step before
unlocked).

**Why this priority**: it turns "what do I do now?" into a plan, and every later story builds
toward the steps it lists.

**Independent Test**: on the new-run fixture (nothing unlocked), the path to phase 1 lists the
six HUB upgrades first, then only the Tier 1 and Tier 2 milestones whose buildings or recipes
phase 1's parts need; removing any step leaves something the target needs locked.

**Acceptance Scenarios**:

1. **Given** a new run, **When** the user asks for the path to phase 1, **Then** the steps are
   the HUB upgrades in the game's order, then the milestones that unlock what phase 1's parts
   need (such as foundations, splitters and the assembler), each after what it needs and only
   once its tier is open.
2. **Given** a step, **When** the user reads it, **Then** it shows each part it costs with the
   amount held, the amount the factory makes per minute, the amount still to make, and how.
3. **Given** a run partway along, **When** the user asks again, **Then** steps already unlocked
   are gone and the rest are unchanged in order.
4. **Given** two orders that both work, **When** the AI orders the steps, **Then** a step that
   unlocks the making of parts that later steps cost comes before those steps.

---

### User Story 2 - An outpost for each node or group of nodes (Priority: P2)

Once miners are unlocked, the AI picks the nodes the plan needs (iron, copper and limestone
first), nearest the base and free, and groups nodes close together. Each node or group gets its
own one-off building fitted to its spot: the miners on their nodes, a floor around them to walk
on, walls and a roof once they are unlocked, and the output belt leaving through one wall
toward the production beside it. The user sees the outpost in pictures, confirms, and loads the copy.

**Why this priority**: every line starts at a node, and nodes sit where the terrain puts them,
so mining needs its own design rather than the factory's grid.

**Independent Test**: on a fixture save with miners unlocked, the outpost for a chosen iron node
places the miner on the node, a floor reaching around it with a walkway, and one exit belt; a
group of two nearby nodes gets one outpost with both miners and one exit.

**Acceptance Scenarios**:

1. **Given** miners are unlocked, **When** the plan needs iron, **Then** the AI proposes the
   nearest free iron node (or group) and an outpost for it, with its miners' output per minute.
2. **Given** two or more nodes of any resources lying close together, **When** the AI plans
   outposts, **Then** they share one outpost, each resource leaving on its own belt.
3. **Given** foundations or walls are not unlocked yet, **When** an outpost is planned, **Then**
   it is built with what is unlocked, and the answer says what it gains when they are.
4. **Given** an outpost already built, **When** walls or a roof become unlocked, **Then** the
   next plan offers to add them without moving what stands.

---

### User Story 3 - Just enough production, on clean floors (Priority: P3)

With what the run has unlocked, the AI plans the smallest factory that makes the parts the next
steps cost, at rates that finish them in a reasonable time: smelters, then constructors for
plates, rods, screws, wire, cable and concrete, and assemblers for reinforced plates, rotors and
smart plating once unlocked. Production stands beside the outpost of its resource (iron parts at
the iron site, wire and cable at the copper site, concrete at the limestone site), each part on
its own line on a floor with walkways, power and belts from the outpost, following the
walkability and cleanliness rule, its output gathered in a storage container for the user to
carry to the HUB or the space elevator. Heights, storeys and roofs follow this feature's rules
for them.

**Why this priority**: it is the "bare minimum" itself: what turns the unlock path into parts
without the user placing machines.

**Independent Test**: on a fixture save with Tier 2 unlocked, the plan for phase 1 produces
smart plating from ore with every machine reachable along a walkway, the rates matching the
plan when the copy is read back.

**Acceptance Scenarios**:

1. **Given** the next step costs parts nothing makes, **When** the user asks for the build,
   **Then** the plan adds lines making those parts at the rate the plan states, and no others.
2. **Given** a plan, **When** the copy is written and read back, **Then** its production rates
   match the plan and every machine is reachable along a walkway.
3. **Given** the factory already makes a part, **When** a later step needs more of it, **Then**
   the plan adds machines to that part's row rather than building a second row, when the floor
   has room past the row's end.
4. **Given** power falls short, **When** the plan is made, **Then** it adds generators and says
   what they burn, as the builder does.

---

### User Story 4 - The plan carries on as the run grows (Priority: P4)

After loading a copy and playing on, the user saves and asks "what next?". The AI reads the new
save: what was unlocked, delivered and built since, and continues the path: the next unlocks,
the next outposts, the next lines, adding to what stands without moving it.

**Why this priority**: a run is many steps; the plan has to survive the user playing between
them.

**Independent Test**: from a save where the first steps are done, the next plan lists only the
remaining steps and only new buildings, none overlapping what stands.

**Acceptance Scenarios**:

1. **Given** a save after the user built some things by hand, **When** the AI plans the next
   step, **Then** it counts those buildings' production and plans around them.
2. **Given** phase 1 is delivered, **When** the user asks, **Then** the target moves to phase 2
   and the path starts again from there.

---

### Edge Cases

- No free node of a needed resource within reach of the base: the plan names the nearest free
  one and its distance and asks before planning an outpost that far.
- A node in rough terrain (the builder cannot see hills or rocks): the outpost is planned
  around the node's own height, and the answer says the floor may need adjusting in the game.
- The user is short of parts for a step: the step says what is missing and how to make it; a
  build that costs more than the user holds is refused, as the builder refuses it.
- A milestone's tier is not open (space elevator phase not delivered): the path puts the phase
  delivery first.
- Alternate recipes are unlocked: the plan uses the standard recipe unless the user asks for an
  alternate.
- The save is on a game build without world data: refused with the build named, as the builder
  refuses it.
- The user unlocked something the path did not list: the path is recomputed from the new save.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Given a save and a target (default: the next space elevator phase; or a part at a
  rate), the system
  MUST compute the set of HUB upgrades and milestones that unlocks every building and recipe the
  target's production needs, with everything those depend on, and nothing else.
- **FR-002**: The system MUST order the steps so that each comes after its prerequisites and
  once its tier is open; among valid orders it MUST put first the steps that unlock the making
  of parts that later steps cost.
- **FR-003**: Each step MUST show its cost, and for each part: the amount held (inventory,
  dimensional depot, storage containers), the amount the save's factory makes per minute, the
  amount still to make, and how (the recipe and machine, or the craft bench while nothing
  unlocked makes it).
- **FR-004**: The system MUST choose nodes for the resources the plan needs: free, nearest the
  base (the HUB, or the player when there is none), within a reach the user can change
  (default 300 m).
- **FR-005**: Nodes whose centres lie within 40 m of each other MUST share one outpost.
- **FR-006**: An outpost MUST hold its miners on their nodes, a floor around them on the world
  grid with a walkway reaching every miner, and one exit per resource where its belt leaves
  toward the production beside it; with walls once walls are unlocked (an opening at each exit, and one to
  walk in through) and a flat roof once roofs are unlocked.
- **FR-007**: Before foundations, walls or roofs are unlocked, an outpost MUST be built with what
  is unlocked, and the plan MUST say what the outpost gains when the rest is unlocked; a later
  plan MUST offer to add it without moving what stands.
- **FR-008**: The system MUST plan production for exactly what the next steps need beyond what
  the factory already makes, at rates that finish those steps within a time the user can change
  (default: one hour of play), using exact production math from the game data: a new line for a
  part nothing makes or makes too slowly, at a standing site with ore to spare when it gives at
  least what a new site would; lines that stand are not rewired (open-items A18).
- **FR-009**: Production MUST stand beside the outpost of the resource it uses, on floors with
  walkways, power and square belts, following the builder's walkability and cleanliness rules;
  each line's output MUST end in a storage container at the site. The system MUST NOT plan belts
  between sites or to the HUB.
- **FR-010**: Heights MUST follow these rules: an outpost is one storey, its roof just clearing
  its tallest miner; production lines stand side by side on one storey, and storeys, when the
  user asks for them, are whole 4 m walls clearing the tallest machine below; roofs are flat, of
  thin foundations, only once unlocked.
- **FR-011**: Every build MUST be shown as a plan first (pictures, buildings, cost, what is
  short), and written as a copy only when the user confirms it, through the builder: one copy
  per step, holding all of that step's outposts and lines.
- **FR-012**: Each new plan MUST start from the newest save of the session: what is unlocked,
  delivered and built, including what the user built by hand, and MUST add without moving or
  removing anything that stands.
- **FR-013**: When the target phase is delivered, the system MUST move the target to the next
  phase, planning only what the builder can build (nothing that needs fluids).
- **FR-014**: The system MUST say, for the HUB upgrades of Tier 0, which parts to craft by hand
  and how many, since nothing can make them before the first machines are unlocked.
- **FR-015**: Each site MUST have its own power: biomass burners fed by belt from one storage
  container the player fills, sized for the site, with the fuel an hour of running takes stated
  in the plan.

### Key Entities

- **Target**: what the plan works toward: a space elevator phase (default the next) or a part at
  a rate.
- **Unlock path**: the ordered steps (HUB upgrades and milestones) from the save to the target.
- **Step**: one schematic, its cost, and per part: held, made per minute, still to make, how.
- **Outpost**: a node or group of nodes, their miners, the floor, walls and roof (as unlocked),
  its exits per resource, and its output per minute.
- **Site**: an outpost with the production beside it that uses its resource, the storage its
  parts gather in, and its own power.
- **Starter line**: one part's production at a site: machines, clock speeds and rate, where it
  stands and what feeds it.
- **Bootstrap plan**: for one save, the unlock path, the outposts and starter lines to build
  next, the power they need, and the build cost.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On a new run, the path to phase 1 lists every HUB upgrade and only the milestones
  phase 1's parts need, checked against the game data.
- **SC-002**: Every copy the feature writes loads in the game, and its production read back
  matches the plan.
- **SC-003**: Over a run from the first miner to phase 1 delivered, the user places no mining or
  production building by hand (manual check over a run).
- **SC-004**: A plan for the next step is ready in under 30 seconds.
- **SC-005**: In every copy, every machine and miner can be reached on foot along a clear
  walkway.

## Assumptions

- The user plays one run at a time; the plan follows the newest save of the chosen session.
- Before the first machines are unlocked, Tier 0 is done by hand: the plan guides it but builds
  nothing until smelters and miners are unlocked.
- Coal power needs water by pipe, which the builder does not lay, so sites run on biomass
  burners through phase 1.
- Out of scope: belts between sites or to the HUB, trucks and trains, fluids, and anything past
  what the builder can build.
- "Nearest the base" is measured from the HUB; terrain between is not known.
- The default time to finish a step (one hour of play), the node reach (300 m) and the outpost
  grouping distance (40 m) are starting values the user can change; they are recorded as choices
  to revisit.
- Blueprint stamping (002) is not needed here; outposts and lines are planned piece by piece.
- Depends on 001-advisor-mcp (progression, locked schematics, stock, production rates) and
  002-builder (placing, floors, slabs, belts, lifts, power, walkways, goal lines, checked copies).
