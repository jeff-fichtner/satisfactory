# Data Model: Builder

Positions are game units (centimetres) in world space unless marked relative; rotations are
yaw in quarter turns (0, 90, 180, 270 degrees). Class names are the game's own.

## Buildables data (extracted per game build, in the world file)

| Entity | Fields | Notes |
|---|---|---|
| Buildable | className, classPath, kind (machine, extractor, generator, storage, logistics, power, structural), buildRecipe, components [Component], clearance [Box], size (structural pieces: width, depth, height), maxLength (belts, lifts, wires, where the game defines one) | One per buildable class in the game files. |
| Component | name, class (port, power, inventory, legs, power info, other), position (relative), yaw (relative), direction (in, out, any; ports only) | Names are those the save uses for the component objects. |
| Box | min, max (relative), kind (solid, soft) | Solid boxes count for overlap; soft ones do not. |

Validation: a buildable with a port but no position, or a box with min above max, is a load
error naming the class.

## Request and layout

| Entity | Fields | Notes |
|---|---|---|
| BuildRequest | base (session or save name), one of: placements [Placement], goal (item, ratePerMin, location, floors, recipe overrides), blueprint (key, location, yaw) | A goal becomes placements through the planner and layout. |
| Placement | ref (request-local name), className, position, yaw, recipe?, clockSpeed (default 1), node? (extractors), connections [Link], power (pole ref or "new generators") | One building, structural piece, belt, lift, splitter, merger, pole or wire. |
| Link | from (ref, port), to (ref, port), belt tier | Becomes a belt (and lifts where height changes). |
| Floor | level, top height, grid cells [x, y], walls (edges), roof (yes/no) | Built from the structural pieces the save has unlocked. |
| Layout | id, base SaveRef, placements, floors, belts, wires, machine counts, power drawn and supplied, build cost [item, amount], shortfalls, refusals | Held in memory by id between preview and build; never written to disk. |

Validation (each a refusal naming the objects involved, with nothing written):
- a class the builder does not support, or one the save has not unlocked;
- a recipe not unlocked, or not made in that building;
- an extractor on a node that has one, or whose position the world data lacks;
- two solid boxes overlapping, or one overlapping an existing building;
- a belt or lift carrying more than its tier;
- a build cost above what the inventory and depot hold.

## Copy

| Entity | Fields | Notes |
|---|---|---|
| Copy | fileName, saveName, folder, base SaveRef (name, time), objects added [className, name, position], structural pieces added [className, count], cost taken [item, amount, from inventory, from depot], checks (read-back result, production rates, belt load, power) | Reported after every write. |

State: a layout is **previewed** (in memory), then **built** (a copy exists) or dropped. A
copy is never changed after it is written; a new request makes a new copy.

## Blueprint stamp

| Entity | Fields | Notes |
|---|---|---|
| Stamp | blueprint key and location, origin position, yaw, objects [new name ← blueprint name] | Every reference between the blueprint's objects is rewritten to the new names. |
