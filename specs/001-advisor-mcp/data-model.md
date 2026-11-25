# Data Model: Advisor

In-memory shapes the server builds from game files. Nothing is stored by the server
itself. Positions are game units (centimetres) as in the save; distances are reported in
metres. Class names are the game's own (for example `Desc_IronPlate_C`), with a display
name from the game data alongside.

## Catalog (from the install's game data)

| Entity | Fields | Notes |
|---|---|---|
| Item | className, displayName, form (solid, liquid, gas), sinkPoints, energyValue, stackSize | Includes resources, parts, equipment, biomass, nuclear fuel (with spent-fuel item). |
| Recipe | className, displayName, ingredients [item, amount], products [item, amount], durationSeconds, producedIn [building], isAlternate, variablePower (min, max) where applicable | Per-minute amounts derived as amount × 60 / duration. |
| BuildingType | className, displayName, category, powerConsumption, powerProduction, fuels [item, burn per minute], beltSpeed or pipeCapacity, buildCost [item, amount], footprint | Belt and lift tiers carry items per minute; pipes carry m³ per minute. |
| Schematic | className, displayName, type (milestone, mam, alternate, shop, hardDrive, customization, custom, tutorial), tier, cost [item, amount], unlocks [recipe or other], dependencies [schematic] | Shop schematics carry coupon cost. |

Validation: a recipe referencing an unknown item or building is a load error that names
the recipe (the game data is malformed or misread), never skipped silently.

## World (from the extracted world file, per game build)

One file per game build, `world-<build>.json` in `SATISFACTORY_WORLD_DATA`, where build is the
changelist save headers record (`buildVersion`). It also holds the game version, when it was
extracted, and `problems`: anything the extractor could not read, by object. Every id is the
save's object name for that object (`Persistent_Level:PersistentLevel.<name>`).

| Entity | Fields | Notes |
|---|---|---|
| ResourceNode | id, kind (node, geyser, well satellite, well core), resource item, purity (impure, normal, pure; none for a well core), position, core (a satellite's well core) | A node is mined or pumped by miners and oil extractors; wells are a core plus satellites. |
| CrashSite | id, position, hardDrive (yes/no), loot: one source per object that gives loot (the pod, its debris marker, its debris pieces and ship wreckage), each with its pool's bundles [weight, items [item, amount]], openRequirement (power MW, or items [item, amount], or none) | Unknown parts are recorded as unknown. The game rolls one bundle per pool; the world file holds the pools, the save holds the roll. |
| Collectible | id, kind (somersloop, mercer sphere, power slug blue/yellow/purple), position | |
| Pickup | id, position | An item stack placed in the world. The game decides its item and count in play; the save holds them (`mPickupItems`), the asset files do not. |
| PhaseCost | phase, id (the game phase asset), lastTier (the last milestone tier the phase opens), items [item, amount] | Space elevator phases in order; phase 0 costs nothing. |

## Save model (built from one save)

| Entity | Fields | Notes |
|---|---|---|
| SaveRef | path, session, saveName, saveTime, gameVersion (save version, build), followMode (session or pinned) | Every answer carries the SaveRef it came from. |
| Building | id, type, position, rotation, footprint, recipe?, clockSpeed, amplification, idle, buildTime | Lightweight buildables (foundations, walls) become Buildings with type and transform only. |
| ItemRate | item, producedPerMin, consumedPerMin, net, status (shortfall, surplus, balanced) | Generators contribute fuel burned and waste produced. |
| Stock | item, containers, inventory, depot, total | |
| Progression | currentPhase, phaseItems [item, required, delivered, remaining], complete, unlocked [schematic], locked [schematic, cost, unlocks, prerequisites] | Required amounts come from PhaseCost. |
| CrashSiteState | crashSite, opened, looted, loot (exact items where the save holds each pool's roll as `mDismantleRefundsIndex`, otherwise the possible bundles with odds), distance? | Joined from world data and the save's present/taken lists. |
| SinkStanding | points, coupons, pointLevel, shopBought [schematic] | |
| NodeState / CollectibleState | node or collectible, tapped or collected, distance? | |
| PowerGrid | id, generators [building, capacityMW], consumersMW, batteries (capacityMWh, chargeMWh), headroomMW | Grids split by unconnected wiring and open switches. |
| LogisticsLine | id, kind (belt, pipe), tier, capacityPerMin, from [building], to [building], plannedFlowPerMin (or unknown), overloaded, position | Splitters split evenly unless filtered or programmed. |
| TransportRoute | id, kind (truck, drone, train), stops [station, loads, unloads], vehicles, ratePerMin [item, rate or unknown] | Stages 2–3. |
| SaveDiff | from SaveRef, to SaveRef, built, removed, changed, unlocked, stockDelta, deliveriesDelta | |

## Blueprints

| Entity | Fields | Notes |
|---|---|---|
| Blueprint | key (name), locations [game session or repo section], description, designerSize, footprint, buildings by type, recipes, inputsPerMin, outputsPerMin, buildCost, scores, complete | key is the file name without extension. |
| BlueprintScores | outputPerFoundation [item, value], unusedCapacityShare, buildCostPerOutput | Computed from the blueprint's own buildings. |
| BlueprintCopies | key, identical (yes/no), differences (buildings, recipes, cost) | |

## Plans

| Entity | Fields | Notes |
|---|---|---|
| PlanRequest | targets [item, ratePerMin] or [item, quantity, minutes], goal (raw, machines, power; default raw), recipeSet (all, unlocked-in save), use [recipe], avoid [recipe] | |
| Plan | request, goal, recipeSet, steps [recipe, building, machines, clockSpeed], rawPerMin [item, rate], powerMW, blocked? [item, unlockingSchematic] | |

## Map

| Entity | Fields | Notes |
|---|---|---|
| MapRequest | save, view (top, side-north/south/east/west), region (centre + size, or around a building), heightRange or floor, categories shown, highlight (type, recipe or item) | |
| MapView | image (PNG) or data [id, category, type, position, footprint], scale, orientation | |

## State

The only state with transitions is which save the server works from: **pinned** (a named
save; stays put) or **following** (a session; moves to the newest save before each
answer). Choosing a named save sets pinned; choosing a session or "latest" sets following.
