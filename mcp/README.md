# satisfactory MCP server

An MCP server that lets Claude read your Satisfactory saves and the game's own data, and build
in your game by writing copies of your saves with the build added. It runs locally over stdio,
started by Claude Code.

## Settings

Every location comes from `mcp/.env` (copy `.env.example`); a missing or wrong one stops the
server at start with the setting's name. Nothing falls back to a default.

| Setting                        | What it is                                                             |
| ------------------------------ | ---------------------------------------------------------------------- |
| `SATISFACTORY_INSTALL`         | The game install folder (holds `CommunityResources` and `FactoryGame`) |
| `SATISFACTORY_SAVE_DIRS`       | One or more save folders, separated by `;`                             |
| `SATISFACTORY_BLUEPRINT_DIR`   | The game's blueprint folder (one folder per session)                   |
| `SATISFACTORY_REPO_BLUEPRINTS` | This repo's `blueprints` folder                                        |
| `SATISFACTORY_WORLD_DATA`      | Where the world-data files are written and read                        |
| `SATISFACTORY_NOW_PORT`        | The port of the "what to do now" page (`npm run now` only)             |

Register it with Claude Code once (user scope); it runs from source, so each new session gets
the current code:

```
claude mcp add satisfactory --scope user -- node --env-file=C:/dev/games/satisfactory/mcp/.env C:/dev/games/satisfactory/mcp/node_modules/tsx/dist/cli.mjs C:/dev/games/satisfactory/mcp/src/server.ts
```

## Reading

`list_saves`, `choose_save`, `whats_built`, `production_rates`, `stock`, `compare_saves`,
`progression` (phase, tiers open, what is unlocked), `what_to_unlock` (what is locked, what can be
unlocked now, costs and prerequisites) and `game_info` (anything in the game data by name, no save
needed), `crash_sites` (nearest unlooted crash sites, what opening each needs, and their loot: the
exact roll where the save holds it, otherwise the odds), `sink_advice` (points and coupons, and what
to sink for the most points), `coupon_shop`, `nearest_nodes` (untapped, by resource and purity) and
`nearest_collectibles` (somersloops, Mercer spheres, power slugs not yet taken), `power_grids`
(each grid as the game runs it, circuits joined by switches that are on: supply, draw at full clock,
batteries, headroom) and `bottlenecks` (belt runs whose planned flow is more than their slowest belt
carries, and pipe runs that no routing keeps within their capacity), `search_blueprints` (your blueprints by a word in the name or description, or by what their
machines make, ranked by output per foundation, unused capacity or cost per output),
`blueprint_details` (what one holds, makes and takes a minute, its cost and scores, where it is and
where it is missing, how its copies differ) and `can_build_blueprint` (its cost against your inventory
and depot) and `plan_production` (how to make items at rates, recipes chosen as a whole for the
fewest raw resources, machines or power; every recipe, or only a save's unlocks) read saves and the
game data and never change anything. `map_image` draws a map, top-down or seen from one side (a region, a height range or one
floor, categories shown, buildings outlined by type, recipe or item; nodes, crash sites and
collectibles marked free or taken) and `map_data` gives the positions behind it; `transport_routes` gives each train's stops, what its platforms load and unload, its vehicles and a rate for each item.
`unlock_path` gives the shortest path of HUB upgrades, milestones and space elevator deliveries
to a target (the next phase by default), each step with its parts held, made and still to make,
and how to make them.

## Building

The game has no way for another program to place buildings, so the builder writes a copy of a
save with the build added, and you load the copy.

- `buildable_types` lists what the builder can place, unlocked or locked in the save, with
  footprints and build costs.
- `plan_placements` plans buildings at chosen spots, extractors on resource nodes, rows of
  machines fed by one belt past them (a splitter at each input, outputs joined through mergers),
  floors on the world grid in storeys with walls and a roof, belts between ports, and power
  strung from a pole or generator in the save. When the grid falls short it adds burners beside
  the grid's own and says what they burn. It can also turn a miner already in the save to a new
  clock speed (1% to 100%).

Layouts put walking room and tidiness first:

- Every row keeps a 4 m walkway clear along one side (its feed side unless asked otherwise):
  nothing stands, runs or hangs in it below 3 m, and a layout that would block one is refused. A
  request may also place walkways itself: down the middle between rows, on the slab, or raised on a
  deck of thin foundations (no stairs to it). A belt that would cross a walkway goes over it: up a
  lift by its output, across 1 m above head height, down a lift by its input.
- Anything placed off a floor stands on a slab of foundations on the world grid, which reaches
  under its row's walkway. Before foundations are unlocked it stands on the ground, and the
  answer says so.
- Power poles stand in each row's own line, at its ends, with wires overhead; wires run up to
  the game's 100 m.
- Belts run straight or turn square with the game's own 2 m bends, slope up to 35°, and go
  through a lift where their ends differ in height by 2 m or more.
- Miners stand on legs that reach down past their node.
- `plan_goal` works out the machines for an item at a rate from the game's recipes and lays them
  out on one floor as a tree of rows: a row's first ingredient made by rows to its west, a second
  by rows just north of those feeding its overhead second feed, each branch with its own rows, on
  the fastest belt unlocked; when even that belt cannot carry the goal's busiest flow, as several
  identical lines side by side, each making its share.
- `plan_power_plant` sizes a bank of the best generator the builder can feed by belt for a load.
- `plan_next_step` plans the build for the next step of the unlock path: for each resource the step's
  parts come from, a site at the nearest free node or group of nodes, an outpost with the lines
  making those parts beside it, each into its own storage container, and biomass burners fed from a
  fuel box east of the lines. Lines are scaled to what one miner and its belt carry (the best miner
  and the fastest belt unlocked), and are
  single machines fed straight until splitters are unlocked. Parts nothing unlocked can make are
  listed for the craft bench. Each plan starts from the save as it stands, buildings placed by hand
  counted: a standing site whose miner has ore to spare grows instead of a new one when it gives
  at least as much (new lines south of it on its intake, its miner turned up, burners added to its
  bank when its grid falls short), and standing outposts gain the floor, walls or roof they lack
  once unlocked, unless part was changed by hand or something stands in the way.
- `list_blueprints` lists your blueprints, in the game's blueprint folder (one place per session)
  and the repo's library; `plan_stamp` places one by name at a point and quarter turn, moved onto
  the world grid. Its machines keep their recipes and clock speeds, its belts, lifts and wires
  their shapes and joins, its foundations and walls their places, whatever game version saved it;
  nothing is added round it. A type the builder cannot make yet (signs, beams, conveyor poles,
  floor holes for lifts) refuses the plan by name until you leave it out. A name in several places
  with different contents is refused until you name the place (`place/name`).
- `build` writes a planned layout into a copy.

Planning writes nothing; it returns the layout (every building, belts, power drawn and supplied,
build cost, what you are short of, and anything refused, by name) with a top view and a side
view. A layout with refusals or shortfalls cannot be built. Planning again gives a new layout id.

### The copy

- A copy is written beside the save it was built on, in the same folder and session, named
  `<session>_ai_<n>.sav` on disk and `<session> AI <n>` in the load menu, with the next free
  `n`. It keeps that save's time, so the load menu lists it beside it.
- It is written as `<name>.writing` (which the game does not list), read back from disk and
  checked object by object, and only then given its `.sav` name, by a hard link that fails
  rather than replace a file. Your own saves are only read.
- The build's cost is taken from your inventory, then the dimensional depot, in the copy.
- After writing, the copy's production beyond its base save is compared with the plan.
- A copy is built on the save as it was when the layout was planned; the answer says when a
  newer save exists, since loading the copy loses what you did after it.

### What the builder does not do yet

Pipes and fluids (so no coal generators), blueprint signs, beams, conveyor poles and lift floor
holes, machines that take three or more
ingredients, lines faster than one belt, miners for `plan_goal` lines, and stairs to a raised
walkway. It adds;
it never removes or moves what is already built. It does not know the terrain: heights come from
the ground under you, a node, a building or the height you give, and the answer says which.

### Checking in the game

Once for each new kind of build: save your own game, ask for the build, review the pictures,
say build, load the copy it names, look, then load your own save again.

## What to do now

`npm run now` serves a page at `http://localhost:<SATISFACTORY_NOW_PORT>/` that answers from the
newest save in the save folders, whichever session it belongs to. It shows the next step of the
unlock path toward the next space elevator phase as a checklist: each part with how many are held
and the one thing to do about the rest (wait on the factory, craft it, make it in a machine, mine
it), and what making the rest takes against what is held. Beside it: the steps after it, the
phase delivery, and the largest stocks. The page reloads itself when the game saves.

## World data

Resource nodes, crash sites, collectibles and every buildable's ports, power connections and
clearance boxes come from the installed game, extracted by `tools/world-data` into one file per
game build. After a game update, extract again:

```
dotnet run --project ../tools/world-data -c Release -- extract
```

The builder only builds into saves of a game build that has a world file, so a save from an older
build needs loading and saving again in the current game first.

## Checks

`npm run check` runs formatting, lint, typecheck, the unit tests and the extractor's tests; the
builder's tests write copies into temporary folders only. `npm run test:real` runs against this
machine's saves and the installed game, writing copies into a temporary folder and checking that
the save folders are unchanged.
