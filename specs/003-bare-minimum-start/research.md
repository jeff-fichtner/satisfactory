# Research: Bare-minimum start

All findings come from the installed game's data (build 520140), the user's saves and the
builder's own measurements. No third-party sources.

## R1. What phase 1 needs, and what unlocks it

- **Finding**: Phase 1 takes 50 Smart Plating. With standard recipes: Smart Plating (assembler)
  ← Reinforced Iron Plate (assembler) + Rotor (assembler); those ← Iron Plate, Iron Rod, Screws
  (constructor) ← Iron Ingot (smelter) ← iron ore (Miner Mk.1). The buildings and recipes are
  unlocked by: the six HUB upgrades (smelter: 2; constructor, poles, screws, reinforced plates,
  concrete: 3; belts: 4; Miner Mk.1, storage container: 5; biomass burner: 6), Base Building
  (Tier 1: foundations, walls), Logistics (Tier 1: splitters, mergers, lifts) and Part Assembly
  (Tier 2: assembler, rotors, smart plating). Iron ingots, plates and rods come with Starting
  Blueprints. Roofs come from the AWESOME shop (FICSIT Roofs), not a milestone.
- **Decision**: the unlock path is computed from the catalog, not listed by hand: the recipes
  and buildings a target's production needs, the schematic that unlocks each (milestones and
  HUB upgrades over MAM research, shop and alternates; the cheapest where several do), their
  prerequisites, the HUB gate on tiers beyond 0, and phase deliveries for tiers not yet open.
- **Alternatives considered**: a fixed list for phase 1 (breaks on the next phase and on any
  game update).

## R2. The order of steps

- **Finding**: prerequisites and the HUB gate fix most of the order; within what is left, the
  costs of later steps are what the factory must make (Base Building alone costs 200 concrete,
  100 plates, 100 rods).
- **Decision**: a topological order; among the steps ready at any point, first the one that
  unlocks making the most of the parts the remaining steps cost (by amount), then lower tier,
  then lower total cost.
- **Alternatives considered**: tier order alone (puts Logistics, which the plate lines need,
  after milestones that cost hundreds of plates).

## R3. Parts: held, made, still to make, how

- **Finding**: the advisor already reads stock (inventory, depot, containers) and production
  rates; recipes list their producers, and those the craft bench can make include
  `BP_WorkBenchComponent_C`.
- **Decision**: each step's parts are matched against stock and the save's production per
  minute; "how" is the standard recipe in a machine unlocked by that step's turn, or the craft
  bench when no unlocked machine makes it yet.

## R4. Where the base is, and which nodes

- **Finding**: the HUB is `Build_TradingPost_C` in the save; a new run before the HUB is placed
  has only the player. Node positions, resources and purities are in the world data; a node with
  an extractor on it is taken (the builder already knows which).
- **Decision**: the base is the HUB, else the player. Nodes for a resource are the free ones
  within the reach (default 300 m) by straight distance from the base, nearest first, purer
  first among equals within 10 m. Nodes of any resources within 40 m of each other share an
  outpost (single-link grouping: a node joins a group when it is within 40 m of any member).

## R5. Outposts

- **Finding**: miners stand on their nodes on legs (002); foundations snap to the world grid;
  a miner's solid box reaches 5 m behind and 9 m ahead of its node. Walls stand on foundation
  edges (002). Doors are a separate wall type, not always unlocked.
- **Decision**: an outpost's floor is the grid cells around its miners plus a 4 m walkway ring,
  its top 1 m below the lowest miner's base (so legs reach it); walls round its outer edge once
  unlocked, with an opening at each exit and one walk-in opening facing the site's production;
  a flat roof of thin foundations once roofs are unlocked, clearing the tallest miner by 1 m.
  Each resource leaves by its own belt through its exit opening.
- **Alternatives considered**: no floor (fails the walkability rule); one floor for the whole
  site (nodes rarely sit level).

## R6. Production at a site

- **Finding**: the builder lays out lines (rows fed by one belt, outputs merged) and stands
  them on slabs with walkways; goal lines take single-ingredient stages today; reinforced
  plates, rotors and smart plating take two ingredients (queued as builder work before this
  feature's build).
- **Decision**: each site's production is the builder's goal layout for its parts, placed on
  the site's side of the outpost away from the node cluster, ending in a storage container per
  part; rates from the step's needs over the time to finish (default one hour).

## R7. Power at a site

- **Finding**: a biomass burner is 30 MW; the builder plans banks of burners fed by one belt
  with a splitter at each, from a feed it names.
- **Decision**: each site gets a bank sized for its machines, fed from a storage container (the
  fuel box) by the bank's own belt; the plan states fuel per hour for each fuel the burners take.
  No wires between sites.

## R8. One copy per step

- **Finding**: the builder writes one checked copy per layout; a layout holds buildings, belts,
  poles, wires, lifts and pieces from one request.
- **Decision**: a step's outposts, lines and power are combined into one layout (one request
  with several slabs and structures) and built as one copy.
