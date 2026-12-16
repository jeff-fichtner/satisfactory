# Building through the live mod: runbook

How Claude builds in Jeff's running game through the `satisfactory-live` MCP server, from an
empty site to a verified, logged build. What to build and how it should look is the style
guide's job ([plans/fxmas-style-guide.md](../../plans/fxmas-style-guide.md)); this is how to get
it into the world right the first time.

Everything runs from the repo root with Node (no packages):

```
node tools/live-build/cli.mjs <command> ...
```

## The procedure

1. **Start-of-build check** (memory: start-of-build check). Coupons spent on the shopping list;
   hard drives waiting for Jeff named to him.
2. **Where Jeff is.** The mod builds only where the world is loaded around him, and ground
   readings far from him are wrong. Never move him to look; move him once to a finished build
   only (memory: moving Jeff). `call get_player_state` tells where he is.
3. **Plan in passes** (style guide): what it delivers, what it needs at what rate, where every
   machine goes, then design and walkability. Write the result as a layout spec in
   `tools/live-build/specs/` (format below).
4. **Look at the site** with `look`: pictures from a camera that never moves Jeff. At night use
   exposure 2-6.
5. **Probe the ground** with `probe x0 x1 y0 y1 [step]`: a table of ground heights. P (the pad
   top) is 0.5-1 m above the highest reading; a 4 m foundation costs the same as a 2 m one and
   hides a 2 m fall under the pad edge. The style guide's "Sloped ground" table says what to do
   when the spread is larger. Readings well above the rest are rocks or things already built:
   `call find_buildables` near them tells which.
6. **What comes down first.** An old line on the site goes into the spec's `remove` list. Its
   boxes' stock moves to the stock yard first (`move <item> all <box> <yard box>`); what the
   machines hold is refunded to Jeff with them, so check he has free slots (`call
   get_player_inventory`, usedSlots). Trace its poles before removing them (below, "Power").
7. **`plan`** (offline). It knows every machine's ports and power sockets from the game's own
   data, and reports machine overlaps, pieces with no pad cell under them, each belt's shape
   and each wire's length. Fix every WARN
   before going on: a tight turn or a belt that doubles back costs a rebuild later.
8. **`dry`**. The game checks every placement without building. It lists every refusal at once;
   belts wait until the pieces at their ends stand.
9. **`build`**. Stage by stage: remove, pads, pieces, belts, wires, settings (recipes,
   clocks, sign texts). It skips whatever already stands, so after a stop, fix the cause and
   run it again from the top. It stops at the first refusal and prints what the build cost
   Jeff. Splitters and mergers refuse without a floor under them, so a dry run before the pad
   exists refuses them all: build `--only=pads` first, then dry the rest.
10. **`verify`**. Everything in `remove` gone, every piece standing, every machine port
    connected, every machine and light on a network that gives power, and one line per machine (running,
    productivity, clock, input, output). A removal where the spec builds the same class again (a miner back
    on its node) is not checked: the new piece cannot be told from the old.
11. **Two pictures** of the finished build with `look`, read before reporting. Clear the
    foliage that grows through a new pad with `call clear_foliage` (dry_run first).
12. **A powered test** when the grid has fuel: every store should receive its product within
    two minutes. Without fuel, `verify` proves only that everything stands and connects.
13. **Log it** in the run's ledger (`plans/fxmas-overnight.md`): what was built, where, and what
    it cost Jeff, with anything charged by hand.

## Commands

| Command | Does |
|---|---|
| `plan <spec>` | offline checks; exit 1 on warnings |
| `probe x0 x1 y0 y1 [step]` | a table of ground heights |
| `dry <spec> [--only=stages]` | the game's checks, no building |
| `build <spec> [--only=stages]` | builds; stages: remove, pads, pieces, belts, pipes, wires, settings |
| `verify <spec>` | reads the build back; exit 1 on problems |
| `status x y z [r]` | one line per machine near a point |
| `look name x y z yaw pitch [fov] [exposure]` | two pictures, prints the file |
| `look name '{"x":..,"look_x":..,"clear_line":false,"exposure":3}'` | the same, aimed at a point; `clear_line: false` for wide shots (otherwise the camera jumps in front of whatever is in the way); `exposure` 3-5 at night; an unknown setting is refused |
| `call <tool> '<json>'` | any live tool, its answer printed |
| `tools [filter]` | the live tools and their arguments |
| `inventory` | Jeff's inventory |
| `move <item> <n \| all> <from> <to>` | items between `player` and a storage at `x,y,z`; moves what the source holds when it holds less, never loses items |
| `craft <product> <n> '<recipe json>'` | a bench craft: ingredients taken from Jeff, product given |
| `blip` | the attention sound in the game |
| `node tools/live-build/haul.mjs [--verbose] [--once] [--skip=<item>] [--skip=<item>@x,y,z]` | keeps the box-fed machines stocked from the yard, a round every 15 seconds (its table of routes is in the file; a new row goes into its `ROWS`, a new box into `YARD`); a machine rests while its product box holds its `most`; prints only shortages and errors. `--skip` leaves an item out, or the one route into the box named. Build a row's boxes before the hauler names them: a route whose source has no box fails whole |
| `node tools/live-build/steward.mjs [--once] "<milestone>" …`, or `steward.mjs --elevator` | every two minutes brings finished parts to Jeff, pays the Space Elevator and the active milestone, launches when it is paid and the ship is there, then picks the next milestone named; prints payments and launches. With `--elevator` it pays the elevator only, and the active milestone takes nothing |
| `node --env-file=mcp/.env mcp/node_modules/tsx/dist/cli.mjs tools/live-build/notes.mts [--once] [--print]` | keeps Jeff's in-game panel on the one thing to do now: the task, why and what is next in the private notes, its building or recipe on the to-do list. Jeff's own text and pins stay; its own pin is kept in `.pinned.json`. `--print` shows the note and writes nothing |

## Layout spec

A module in `specs/` whose default export is:

```js
{
  name: "Iron outpost",
  P: -37,                                   // pad top; pieces stand on it unless given z
  remove: [{ cls, x, y, z, id? }],          // what comes down first, refunded
  pads: [{ id, t: 4, cells: [[x, y], ...], P?, yaw?, force? }],   // 8 m cells by centre, t = 1, 2 or 4 m thick
  pieces: [
    { id, part, x, y, yaw, z?, recipe?, alternate?, clock?, shards?, text?, segments?, force? },
  ],
  belts: [{ id, from: "pieceId.Output0", to: "pieceId.Input0", mode?, via?, query?, force? }],
  pipes: [{ id, from: "pieceId.PipeOutputFactory", to: "junctionId.Connection0", mode?, force? }],
  wires: [{ id, a, b, ra?, rb? }],
}
```

- A piece may carry `flatZ`, the height a structural piece (railing, catwalk, pillar, ladder) is
  held at instead of snapping.
- `force` places a pad, piece or belt past the game's clipping refusals (rock, terrain, "Surface
  is too uneven"); placements a player could not make are allowed. `plan` still warns when two
  pieces' boxes overlap (x, y and z).
- A ladder (part `ladder`) builds 2 m tall; `segments` sets its height in 2 m steps, at most 10,
  2 Iron Rod each. Its back faces along its yaw: the climber faces the wall and steps off forward.
- `part` is one of `PART` in [act.mjs](act.mjs): machines, box, burner, splitter, merger, pole
  (power), support (Conveyor Pole), light, railing, ladder, walls (`wall`, `wall1`, `doorWall`,
  `windowWall`), and the spawned `roof`, `outlet`, `sign2/3/4` and `poleAt` (a power pole stood
  at its exact point, in rock or mid-air where the build tool cannot aim). Spawned parts are
  charged to Jeff by the mod.
- Belt ends name ports as the game does (`Input0`, `Output0`; a smelter's output is `Output2`,
  a splitter's `Input1` and `Output1-3`). A wrong name fails with the list of real ones. A literal
  `{ x, y, z }` is a free end.
- Wire ends are a piece id (its power socket), `id.ConnectorName`, or a literal point; the line
  joins the connectors nearest each end within `ra`/`rb` metres (default 2).
- `recipe` is a product name and sets its standard recipe; `alternate` names an alternate
  recipe ("Stitched Iron Plate", with or without "Alternate: ").
- `miner2` is a Miner Mk.2. Each needs 2 Portable Miners, made at the bench.
- [specs/plate-press.mjs](specs/plate-press.mjs) exports `press({ name, X, Y, stages, feed, out })`:
  box to box, three lanes, any number of machine rows between; the screw and sheet presses use it.
- `kit.mjs` makes assemblies:
  - `cells(x0, y0, nx, ny)` for pad cells; `clear(cells, boxes)` drops the cells that touch
    any box (a miner's footprint, a rock, a building).
  - `shed(id, { cell, P, front, door, doorEnd })` for the power shed: its pieces, its wires,
    `feed` (wire the network to it) and `out` (wire the outpost from it).
  - `band(id, { node, P, flow, row0, clock, shards, stages, store, rest, light })` for a
    whole mining line: miner, machines in rows folded between two buses, every belt straight,
    the store at the end, a light at the miner's foot. `flow` (S, E, N, W) is the direction the
    line runs from the node. Its doc comment has the details.
  - `autoWire({ root, pieces, poles, consumers, taps })`: the poles chained from the shed's
    `out`, each machine wired to its nearest pole with a free socket (4 per Mk.1 pole). Its
    error lists each pole's sockets in use: add a pole where they are full.
- The outposts are the examples: [specs/iron-outpost.mjs](specs/iron-outpost.mjs) (three bands
  flowing south, one with a Mk.2 bus), [specs/copper-outpost.mjs](specs/copper-outpost.mjs)
  (flowing east, with a `rest` store and its old line in `remove`),
  [specs/limestone-outpost.mjs](specs/limestone-outpost.mjs) (one machine, the miner
  overclocked with a shard). [specs/phase1-factory.mjs](specs/phase1-factory.mjs) is a factory
  laid out by hand. [specs/sam-mine.mjs](specs/sam-mine.mjs) works down a shaft: lifts joined by
hand, power through rock by a pole midway, and a ladder route on ledges.
[specs/leftovers.mjs](specs/leftovers.mjs) only takes things down
  (`pieces: []`). [specs/elevator-decor.mjs](specs/elevator-decor.mjs) chains lamps from a
  light that stands already, and adds a deck to a floor that stands (railings removed, a pad
  on footings, railings held by `flatZ`). Each passes `verify` as built.
- Pieces that need what Jeff lacks (label signs need 3 Quartz Crystal each) wait in the spec's
  `later` list, which the runner does not build.

## Geometry

- World: metres, +x east, +y south, z up. A piece's frame has its input side toward -y; yaw
  turns it: (lx, ly) -> (lx cos - ly sin, lx sin + ly cos). Yaw 0 sends a machine's output
  south, 180 north, 90 west, -90 east.
- Ports stand 1 m above the floor. Splitters and mergers stand at P+1 (the runner sets it).
- Foundations' positions are their centres (a 4 m one at P-2); walls' are their bottom centre
  (yaw 0 runs along y, 90 along x); a Small Metal Pillar's is its centre.
- A Side Door Wall's door sits 2 m toward its local -y: at yaw 0 the north end.
- A label sign's face points along its local +y: yaw 0 faces south, 90 west. `signYaw` in
  kit.mjs gives the yaw that faces it out of a side (N 180, S 0, W 90, E -90).
- A Street Light's head is on its local +y; its socket is 9.5 m up, 1.7 m behind the head.
- A double wall outlet's two connectors sit 0.7 m out from each face of its wall.

## Power

- A Street Light takes 2 lines, so a row of lamps chains from one to the next without poles.
- A Power Pole Mk.1 takes 4 lines. To read one: `call describe_object '{"object":"<pole
  path>","component":"PowerConnection","filter":"Wire","max_value_chars":0}'` gives
  `mNumWiresConnected` and the lines; each line's `mConnectionLocations` (cm) gives both ends.
  A line's location is one of its ends, so `find_buildables` near a pole misses lines that
  start elsewhere.
- Before removing an old line's poles, trace them: a pole that carries another site's power
  cuts that site off (the old iron line carried the AWESOME Sink's).
- `power_grids` is the truth for a whole circuit (power, fuse, capacity, draw);
  `set_power reset_fuse <id>` restores a blown fuse.
- The coal plant's own miner and pump are on the main grid: once the fuse blows with the trunk
  empty, a reset blows again before coal arrives. Open the HUB's power switch at (-406, 2408),
  reset circuit 10, wait for the generators to hold a few minutes, then reset 11 and close it.
- Fuel goes into a generator with `call move_items` naming `to_class` and `to_inventory:
  "FuelInventory"`; `give_item` picks its own target among nearby generators.
- A Particle Accelerator's draw climbs through each cycle (Nuclear Pasta: to five times its start), so several on one grid
  start an even share of a cycle apart; together they then draw a level load. A standby of one puts it out of step.
- A peak above capacity drains batteries in minutes, and they charge at a few hundred MW at most: size the load to the
  lowest capacity the grid shows, not to its average.

## Rules while building

- Anything placed free is charged to Jeff: spawned parts by the mod, each power line one Cable
  (the runner does both). Bench crafts take the ingredients. Refund what is removed without a
  refund.
- Creatures block placement ("Creature", "Encroaching"): the runner waits them out, six tries
  4 s apart. Never park Jeff idle near creatures.
- Stop a line of work at the first surprise; read the world back before going on. The world is
  the truth, not notes: check what stands with `verify` or `call find_buildables`.
- Foundations, walls, railings, catwalks and pillars are lightweight: `lightweight_list` finds
  them, and `find_buildables` with `near_z` lists them with `lightweight: true`. A spec's
  `remove` takes them out through `lightweight_remove`: refunded, gone from the world at once.
- Railings, catwalks and pillars snap to the nearest edge, which can be a footing below the pad:
  give them `flatZ` (the pad top) to hold them at the height asked.

- Build a tower's storeys one spec build at a time: the next storey's checks read the one below as it stands.
- A pipe or belt laid while the machine at its end is missing is not joined to the machine built later: remove the
  piece and lay it again.
- A machine given a new recipe keeps its old parts on the feed belt, and they block it: take them out of the belt's box
  and the machine first.
- Every Quantum Encoder stalls when its residue pipe has no drain: give the pipe a Dark Matter Crystal maker that runs.
- Nothing radioactive stays in Jeff's hands (Uranium, cells, rods, waste): it kills the character. Carry box to box.
- Teleport close to the floor, or the fall costs health.
- A machine on standby still has its boxes filled by the hauler, unless its routes are skipped.
- Every call opens its own connection, and Windows runs out of local ports at a few thousand within minutes (`ENOBUFS`):
  read many boxes or machines with one wide call, not one call each.

## The mod's quirks (1.13.0)

- A piece over a cell left out of the pad (around a miner) is refused ("Invalid aim location");
  `plan` warns when a piece given no z has no pad cell under it. A dry run answers for the world
  as it is: one run before the pads stand can pass what the build then refuses, so dry again
  after `--only=pads`.
- A miner stands where its node lets it, up to about 1.3 m off the node's reported height: give
  the spec the height the miner stands at once it is built.
- A label sign costs 3 Quartz Crystal; a Mk.2 belt 1 Reinforced Iron Plate per 2 m, a Mk.2 lift
  1 per m; a 2 m or 4 m foundation through the build 5 Concrete and 2 Iron Plate.
- A miner whose z in the spec is over 1 m off is not found where it stands, and the next build
  tries to place another on the nearest free node: correct the spec before building again.
- Belts do not join belts: a belt started at another belt's end starts at its wrong end, and one
  ended on a belt's start stays unjoined. Use mergers as joints (a merger's side input also turns
  a corner), each on a small pad, each leg under the 56 m belt limit. Straight mode measures the
  leg along its corners; `mode: "curve"` takes the shorter way.
- A lift folds back on itself: its far end faces the way it came from. One whose end snaps to a
  port comes out 4 m: end it free and join it to the port with a short belt.
- Splitters and mergers are asked for by class: "Conveyor Splitter" also names the one that
  stands on a lift ("Must be built on a lift!").

- A belt with a free end failed in 1.12.2 ("line placement did not complete", stuck at the end),
  `via` points included; not yet tried in 1.13.0. Port to port works. For a belt that needs supports, stand Conveyor Poles
  first (part `support`) and run each belt port to port between their tops, the pole's z + 1 m.
  `build` sets no height: a pole stands 1 m. A pole takes a belt from the side it faces: yaw -90
  for a belt heading south, 180 east, 90 north, 0 west.
- A belt started on a pole where another belt ends can fail to join it, leaving both ends free:
  the runner refuses a belt whose start joined nothing; take it down and build it again.
- A belt laid right after another was taken down at the same two ports can stand joined, pass `verify` and carry
  nothing: its box stays full and the machine's slot empty. Take it down and lay it once more. Check with `status` a
  minute after any change of a machine's parts that each part arrives.
- A lift goes to the height asked when its top is free. A lift whose top snaps to a port not
  straight above it comes out 4 m: end it free, 3-4 m short of the next connector, and join the
  belt from there; its bellows close the gap and the two join. Lifts stacked by snapping stand
  side by side, about 4 m apart.
- A Conveyor Lift Floor Hole refuses lightweight foundations ("Must snap to a Foundation"), also
  after `lightweight_convert`.
- `give_item` near a generator delivers to the generator's fuel slot, also when a box is asked:
  fill a box with `call move_items` naming its `to_class` (not yet tried on a box).
- Straight mode climbs on a leg's first stretch: a leg with a turn rises before the turn and runs
  level after it.
- Tight turns: the curve mode refuses a turn with less than about 4 m along the output's facing
  ("Invalid Conveyor Belt shape"). Use a splitter or merger as the corner. Straight mode can
  loop over a small height step; curve mode is fine there.
- A belt's location (what `logistics_details` reports) is one of its ends, not always its start.
- `power_check` reads 0.1 MW for machines that are running; `machine_details` (via `status`)
  has the truth.
- `list_storages` leaves out empty boxes unless given `include_empty: true`.
- `move_buildable` did not move a storage container; dismantle (refunded) and build again.
- A belt that drops 4 m over 11 m is refused ("too steep"); over 16 m it is fine. A last leg that
  ends to the side of its port needs `mode: "curve"` ("Invalid Conveyor Belt shape" otherwise).
- Belt rates: Mk.1 carries 60 a minute, Mk.2 120, Mk.3 270. A box-fed part the machine takes over 60 of a
  minute names a faster belt in its `parts` entry: the standard Rotor takes 100 Screws a minute, Copper
  Rotor 195, Heavy Modular Frame 240.
- A box-fed part's low mark is at least two crafts' worth: with one, the machine stands idle while the next
  load is hauled and rides its belt.
- A machine or box that hangs 1 m over its pad's edge is refused ("Surface is too uneven"); half a
  metre passes. `plan` warns over 0.6 m.
- `get_ground_z` answers only for ground the game has loaded, around the player: far off it gives
  null, and rock that is not loaded reads as a floor about 50 m down.
- Pipes run port to port between machines and junctions (part `junction`, `Connection0` to `3`: west,
  east, south, north at yaw 0),
  5 Copper Sheet each, about 1 sheet per 4 m of pipe.
- `move_items` takes `amount`.
- `give_item` to a full inventory or box adds what fits and drops the rest; its answer's `added` says how
  many fitted. `carry` in [act.mjs](act.mjs) puts the rest back; move items with it, or with `move`.
- What lies on the belts and in the machines taken down goes to Jeff too, and fills his slots: with the
  inventory full, refunds land in a crate beside him.
- A lift whose end comes near a Conveyor Pole snaps to it and comes out 4 m: take the pole down first.
- A power line reaches 100 m between Mk.1 poles.
- `get_resource_nodes` lists 60 unless given `limit`, and lists hand-mined deposits beside real nodes:
  dry-run a miner on the spot before laying any floor.
- A tree or bush lifts the machine placed on it by about 3 m. `clear_foliage` (`x, y, z, half_x,
  half_y, yaw, z_range_m`) clears a footprint first; what it clears does not grow back.
- Before laying a pad, list what stands there (`find_buildables` with `near_x/near_y/near_z`): Jeff's
  own benches and boxes are on the same meadows.
- A pole aimed exactly at the seam of two pad cells can fall through it: stand it 0.3 m to a side. One past the
  pad's edge falls to the ground, or into the lake.
- A miner, or a pole off a pad, whose height in the spec is over 1 m off is "not found" and is tried again at
  the next build: correct the spec from what `find_buildables` gives.
- `list_storages` lists 200 boxes at most (`totalStorages` tells how many there are): ask in smaller circles.
- A wire is skipped when its ends are already on one grid. To replace a line, take the old one down
  first, then build the new one.
- Grid ids change when grids join or split: find a grid by its size, not by a number kept from before.
- An assembler draws up to a hundred of each input ahead. Where parts are short, give the haul route
  its `machine`, so that what the machine holds counts as stock.
- Changing a box-fed cell's recipe: empty its boxes, take its input belts down (parts left on a belt
  block it), set the recipe, build again.
- The shop refuses parts not unlocked yet. What it sells lands in the shop's own inventory
  (`ShopInventory`); `move_items` takes it out.
- A short belt that has to climb wants `mode: "curve"` ("too steep" otherwise), and a tight corner of
  about 12 by 5 m wants straight mode (curve gives "Invalid Conveyor Belt shape"). 2.5 m of height
  over 10 m passes, 4 m does not.
- A pipe longer than about 56 m is refused. A water pump wants deep water: dry-run it on a grid of
  spots and keep the ones that pass.
- `set_recipe` with a product that does not exist answers with the recipes the machine can take.
- A resource well: pressurizer and its power first, then the heads; unpowered, the heads are refused. A
  node that `get_resource_nodes` lists may be a deposit, which no miner sits on.
- A junction placed on a standing pipe splits it. Take the split piece down and lay it again.
- Where rock comes through a floor, give a pole an explicit height (`poleAt` with the floor's z).
- Lay a works' floor and boxes first: the hauler fills them while the machines go up, and it refuses a
  route whose box does not stand yet.
- `find_buildables` filters by `name`, and the server ignores an argument it does not know, so a misspelt
  filter returns every piece in range, wires of passing power lines included. A script that takes pieces down
  from such a list checks each one's class itself and prints the list first.
- A splitter's or merger's position is its middle, 1 m over the floor: `flatZ` sinks it. Give it none.
- A blown fuse stays blown until reset: `call set_power {"reset_fuse":0}`. Shed load first with
  `set_machine` (`standby: true`), or it blows again.
- The biomass bank's box takes no Biomass; it goes into each burner's `FuelInventory` with `move_items`.
- A night picture needs `exposure` 2-5, a day one 1-1.5. A game day lasts 50 minutes, a night 10.
- The factory slows with the frame rate: with another game on the graphics card it ran at a fifth.
- `get_machine_status` and `machine_details` want `near_x/near_y/near_z`; `dismantle` wants
  `x/y/z`.

- `Server_PickUpItem` does nothing, without an error, while a window such as the inventory is open: call the game UI's
  `PopAllWidgets` first, and count the bag afterwards.
- A machine's clock and production boost set by `set_machine` are pending until its next cycle.
- The to-do list (`ShoppingListComponent` of the player state) takes a class as
  `/Script/Engine.BlueprintGeneratedClass'/Game/...'`; a bare path makes an entry without a class. It shows buildings and
  recipes, not plain items, and counts what the player carries and the Dimensional Depot, not boxes. The private notes
  are redrawn by `UpdatePrivateNotes` and `UpdateContentVisibility` of `Widget_ShoppingList_C`.

## Progression

- MAM research other than hard drives needs mod 1.14.0: earlier ones start it without its tree,
  and the game crashes when it finishes.
- Claim a finished hard drive (`claim_research`, then `claim_hard_drive`) before starting the next:
  `progression` shows a finished one only as `completed`, and two finished at once pay one result.

## Settings

`world.mjs` reads `SATISFACTORY_INSTALL` and `SATISFACTORY_WORLD_DATA` from the environment or
from `mcp/.env`, and loads the world file for the installed game build; extract it again with
`tools/world-data` after a game update. `live.mjs` finds the server's address and token in
`~/.claude.json` and never prints them.
