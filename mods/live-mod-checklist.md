# Live mod: everything it should do

The live mod (our fork of SatisfactoryMCP, `D:\SatisfactoryModding\mod-src\SatisfactoryMCP`,
MCP `satisfactory-live`) should let an agent see and do anything a player can, and set every
variable the game has. It has no opinions: what Claude may do in a given run is decided by how
it is used ([decisions.md](../decisions.md)), never by what the mod refuses.

Status: **works** (tested live), **exists** (in the mod, not yet tested live), **partly** (what is
missing is named), **missing**. Version numbers say where a tool landed.

## 1. Workarounds in use today (fix first)
- [x] `lightweight_remove` leaves catwalks and pillars standing (collision and look until a reload)
      and refunds nothing. Should remove them like a player's dismantle, with the refund. Written
      for 1.5.0 (removes through the game's instance reference; refund to the player, the rest
      to a crate; `name`, `limit`, `apply`, `refund`). Works live (1.6.0): a foundation, a catwalk
      ramp and a concrete pillar built and removed; gone from the list, the collision and the
      picture at once; the player's inventory came back exactly.
- [ ] `lightweight_convert` reports success on catwalks but leaves them lightweight. By design of
      the game: these pieces are always lightweight and only get temporary local actors near a
      converter. 1.5.0 says so in the tool's description; removing and finding now work on the
      pieces directly.
- [ ] `find_buildables` shows foundations and catwalks at 0,0,-1000; only `lightweight_list` finds
      them. One search should find everything at its real position. Written for 1.5.0
      (lightweight pieces listed with `lightweight: true`; temporary copies skipped; `yaw` added).
      Works live with near_z. Without near_z the point was ignored: written for 1.6.0 (flat
      radius, nearest first, `distance_m`, object paths); works live.
- [ ] `build_belt` via points land about 7 m above the z given. Written for 1.5.0 (the pole is
      placed on the ground under each via point, then raised to its z). Live dry run: the belt
      now lands 1.35 m above the z given (pole 7 m tall for a 5.65 m rise), and the reply shows
      only the leg after the via point. Partly fixed. Cause found: the via clicks came before the
      start was placed, and the game places one line per placement. Written for 1.12.0 (each via
      point ends a line on a support at its height; the next line starts on its end; reply lists legs).
- [ ] `build_belt`: a dry run passes where the real build fails; a 75 m belt with two corners fails
      where 45 m works; straight mode picks its own corners; a last leg under 5 m is routed over
      other belts. Every belt the game allows should build as asked, or say exactly why not.
      Live (1.11.0): free-ended belt and pipe dry runs valid, real builds "did not complete". Cause:
      the clicks did not follow the game's placement steps (start height, end, end height) and the
      dry run skipped the check. Written for 1.12.0 (clicks answer the step the game is on; a dry
      run fails where the build would; `stuckAt` names the step).
      Live (1.12.0): free starts and their height work; every free end stuck "initializing" (found
      by the player session; port-to-port lines fine). Written for 1.12.1 (child holograms ticked,
      an initializing-only flag cleared before the click, 1.11.0's aim as fallback; `aims` in the
      reply; a lift's top aimed at the point asked).
      Live (1.12.2, 2026-12-14): every free end still stuck at the end step with no reason given
      (a port start to a free end on open floor, straight or with a turn); a lift with a free top
      still builds the game's 4 m (the lift branch finishes on its first click, before aiming at
      the top). Way round: stand Conveyor Poles first, then build every belt port to port. Once
      in six such legs, a belt started on a pole where another belt ended did not join it
      (both ends left free); built again, it joined.
      Written for 1.13.0: every click presses (a quick release takes the game's defaults, the 4 m
      lift among them, by the game's own header), with the quick release as fallback; a lift
      presses at its bottom, then follows the aim to its top port or height, and the reply gives
      `liftHeightM` and `liftHeightAskedM`. New `force` on `build` and `build_line` places past
      clipping refusals (terrain, rock, other buildings, floor), never past cost, a creature, a
      player or an impossible belt shape; the reply names what it forced.
- [ ] `connected` flags in replies are read too early (stale). Written for 1.5.0
      (`connectedBefore` per end, `connectedAfter` read once the belt is built).
- [ ] `dry_run: false` still did a dry run in `build` and `build_belt` (found by the player
      session). Written for 1.5.0.
- [ ] Item and building names must be matched exactly ("Conveyor Belt Mk.1"); a plain name should
      resolve, with the candidates listed when it is ambiguous. Written for 1.5.0 (letters and
      digits compared; the shortest partial match wins; up to 12 candidates listed). Works live
      ("conveyor belt mk1").
- [x] `list_storages` lists one entry per inventory slot; it should also give totals per item.
      Works (1.5.0, `totals` per storage).
- [ ] Builds placed by `spawn_buildable` cost nothing and are charged back by hand with
      `give_item`-style bookkeeping. Spawning should optionally charge the build cost. Written for
      1.5.0 (`charge`: takes the cost, refuses when short, records the recipe so dismantle
      refunds it).
- [ ] Miners need z "about the node's height"; building on a resource node should snap to it.
      Written for 1.5.0 (node chosen by flat distance within 120 m, a free node first).
- [x] The finished-build chime is played from PowerShell; the mod should play sounds and show
      on-screen messages in the game. Written for 1.5.0 (`play_sound`, `list_sounds`, `notify`);
      works live (1.5.0).
- [x] `screenshot` returns full-resolution pictures (about 8 MB at 2560x1440, too large for an
      agent): shrink to a maximum width by default. Works (1.5.0: 1280x720 from 2560x1440).
- [x] `view` cameras placed blind land inside walls and cliffs: move the camera in front of
      whatever blocks its line to the target. Written for 1.4.0 (`clear_line`; `distance` places
      the camera around a target). Live: a target inside an object (a sign on a wall) put the
      camera at the target itself. Written for 1.6.0 (hits within 2 m of the target are passed
      through; x,y,z name the target when distance is given). Works live: the camera stays at its
      distance. New: pictures at night are much darker than the player's own view (the capture
      has no eye adaptation); `exposure_bias` helps by hand. Works live (1.11.0): a picture at 23:30
      is as readable as by day.
- [x] `power_check` lists at most 30 consumers and 6 generators, in no order, so a big site's
      machines go missing (found building the outposts). Written for 1.12.2 (`limit`, nearest
      first, `totalGenerators` and `totalConsumers`; each consumer's object path, distance,
      `hasPower` and `fuseTriggered`). Works live (1.12.2): 34 consumers at an outpost, nearest
      first, `hasPower` right; `limit` 5 lists 5.
- [x] `list_storages` ignores its point and radius without `near_z`. Written for 1.12.2 (a flat
      radius without it, nearest first, `distance_m`; `totalStorages` counts what qualifies).
      Works live (1.12.2).
- [x] `set_recipe` takes the first recipe whose product contains the name, so "Wire" could set
      Quickwire's recipe; an alternate needs its class path through `call_function`. Written
      for 1.12.2 (`recipe` by name, "Alternate: " optional; an exact product before a partial
      one and the standard recipe before an alternate; equal matches refused with the list;
      the reply names the recipe and its class). Works live (1.12.2): "Ingot" refused with the
      list, an unknown name lists the recipes, "Wire" sets Wire with the buffers kept, and the
      runner sets "Stitched Iron Plate" by name.
- [x] `set_recipe` answers `recipeSet: true` on a machine that still holds parts, and the machine
      keeps its recipe. Written for 1.14.0 (the parts go to the player first, as the game's own
      recipe window does; `changed` in the reply; an error when the recipe did not take). Works live
      (1.14.0, a dozen assemblers changed).
- [x] `build` puts a Water Extractor on an ore node within 120 m, and a miner on a far free node
      over the occupied one asked for. Written for 1.14.0 (water extractors stay where asked; the
      nearest node, a free one first only within 30 m). Works live (1.14.0: four water pumps, Mk.2
      miners on occupied sites).
- [x] `list_storages` crashed the game (fixed 1.1.1/1.1.2).
- [x] `dismantle` refunded nothing (fixed 1.1.1).
- [x] Build yaw ignored (fixed 1.1.1).
- [x] "Biomass Burner" built the HUB's burner (fixed 1.1.1).
- [x] Recipe readout empty (fixed by the 1.1.1 rebuild).
- [x] Saving needed Jeff (`save_game`, 1.2.0).

## 2. Seeing the game
- [x] Player position, health, velocity (`get_player_state`) — exists
- [x] Player inventory (`get_player_inventory`) — exists
- [x] Buildings by class and area (`find_buildables`, `list_buildables`, `get_buildables_summary`) — works
- [x] Machine recipe, connectors, power sockets (`get_machine_status`) — works
- [x] Power per area (`power_check`) — exists
- [x] Storage contents (`list_storages`) — works (1.1.2)
- [x] Resource nodes (`get_resource_nodes`) — exists
- [x] Recipes (`list_recipes`) — exists
- [x] Trains and timetables (`list_trains`) — exists
- [x] Signs (`get_signs`) — works (1.3.0)
- [x] Pictures: the player's screen (`screenshot`), any camera (`view`) — works (1.3.0)
- [ ] Machine details: clock speed, power shards and somersloops, productivity, input/output
      buffers, standby, fuel. Works (1.6.0, `machine_details`: read live on a constructor and a
      biomass burner).
- [ ] Belt and pipe contents and flow rates; splitter and merger rules; fluid levels. Written for
      1.8.0 (`logistics_details`: items on belts and lifts, speed, stalled; pipe fluid, fill, flow;
      pump and valve limits; smart splitter rules; priority merger settings). Live (1.11.0): belts
      read right (items by kind, length, speed, stalled); pipes, pumps, valves, smart splitters
      and priority mergers not read yet (none near the base).
- [x] Power grids: circuits, capacity, use, batteries, fuse state, switches (`power_grids`) —
      works (1.6.0)
- [ ] Progression: HUB milestones, MAM research, space elevator phase and parts, AWESOME sink
      points and coupons, unlocked recipes and alternates, hard drives. Works (1.6.0,
      `progression`, `schematics`: phase, active milestone, hard drive choices, sink points read live).
- [ ] Dimensional depot contents and upload limits. Written for 1.9.0 (`depot`; `depot_transfer`
      takes and uploads). Live (1.11.0): `depot` reads (no uploader built yet: limits, no items).
- [ ] Vehicles, drones, trucks: positions, routes, fuel, cargo. Written for 1.9.0 (`vehicles`:
      positions, speed, fuel, cargo; drone home, docked and destination stations); truck routes not yet.
      Live (1.11.0): runs; the world has no vehicles yet, so the fields are unread.
- [x] Collectibles and points of interest near a point: crash sites, slugs, somersloops, mercer
      spheres, artifacts. Written for 1.9.0 (`nearby`: pickups and crash sites in the loaded world;
      `open_crash_site`). Works live (1.11.0): berries with item and amount; crash sites with opened,
      looted, unlock cost and reward. `open_crash_site` not tried.
- [x] Creatures near a point. Works live (1.11.0, `nearby` creatures: family, health, enabled).
- [ ] Map markers and beacons. Player session writing it for 1.6.0 (`list_markers`).
- [x] World time, day/night; game rules and advanced settings in force. Rules written for 1.8.0
      (`game_rules`); time written for 1.9.0 (`world_time`, `set_world_time`). Both read live (1.11.0);
      `set_world_time` works live (night and back; the day count unchanged).
- [x] In-game chat: read messages (`read_chat`) — works (1.5.0)
- [ ] Changes since a moment: what was built, removed or changed (by anyone)
- [ ] Blueprints: list, read, and what a blueprint would cost. Written for 1.11.0 (`blueprints`:
      size, cost, recipes unlocked; refresh re-reads the folder). Live (1.11.0): runs; this session
      has no blueprints, so the fields are unread.

## 3. Building and removing
- [x] Build any buildable like a player (`build`, `build_many`), at any facing — works
- [x] Belts (`build_belt`) — partly (see section 1)
- [x] Power lines (`wire`) — exists
- [x] Dismantle with refund (`dismantle`) — works (1.1.1)
- [x] Clear foliage from a footprint (`clear_foliage`, player session) — exists
- [x] Spawn any class directly (`spawn_buildable`), move a building (`move_buildable`) — exists
- [ ] Pipes, pumps, valves; conveyor lifts; hypertubes; railways and signals; walls, ramps,
      stairs, beams, pillars, catwalks with every variant and material. Lines written for 1.10.0
      (`build_line`: lifts, pipes, hypertubes, railway tracks; ends snap to connectors or stand
      free); any build mode by name (`build` build_mode). Signals and variants untested. Live dry
      runs (1.11.0): belt and pipe lines valid with free ends; a non-line is refused by name; a
      wrong build mode lists the real ones; a merger on the ground is now valid, and builds live. Fault: free ends
      ignore the z asked (belt 6 m and 1 m above it, pipe 3.75 m and 1.75 m).
      Live (1.13.0, the SAM mine): a lift with a free top goes to the height asked (36 m for
      35.7 m); one whose top snaps to a port not straight above comes out 4 m. Lifts stacked by
      snapping stand side by side, about 4 m apart. A lift's bellows join it to a connector
      3-4 m away. Fault: a Conveyor Lift Floor Hole refuses lightweight foundations ("Must snap
      to a Foundation"), also after `lightweight_convert`.
      Ladders (`build` "Ladder") build one 2 m segment; the height is set after with
      `set_property` mNumSegments and `call_function` OnRep_NumSegments, up to 10 segments.
- [x] Zoop (rows and grids of foundations and walls in one action). Written for 1.11.0 (`build`
      zoop {x,y,z}). Live dry runs (1.11.0): valid; counts are extra pieces beyond the first
      ({x:3} is 4 foundations, {x:3,y:1} is 8); 12 accepted past the game's limit of 9. Works live
      (1.11.0): {x:3} built 4 foundations in a row, cost taken, removed by area with the exact
      refund; checked in a picture. 1.12.0 adds `pieces` (the total) to the reply.
- [ ] Place a blueprint (any saved blueprint, at a position and facing). Written for 1.11.0
      (`build` blueprint). Live (1.11.0): a missing name is refused clearly; nothing to place yet.
- [ ] Upgrade in place (belt and lift tiers, pipe tiers, pole tiers)
- [ ] Customizer: colour swatches, paint, materials, patterns, skins, on any building
- [ ] Mass dismantle (an area, or a list), with refund. Lightweight pieces by area work live (1.11.0,
      `lightweight_remove`: preview, then apply, exact refund). Other buildings: `dismantle` takes
      only the nearest one, and removes unless `apply` is false.
- [ ] Nudge and build modes (vertical, zoop, snap to grid) as the build gun offers

## 4. Controlling machines and logistics
- [x] Recipe (`set_recipe`) — exists
- [x] Signs: layout, texts, icons, colours, emissive, glossiness (`set_sign`) — works (1.3.0)
- [x] Train timetables and self-driving (`set_train_timetable`, `set_train_self_driving`) — exists
- [ ] Clock speed; insert and remove power shards and somersloops. Written for 1.6.0
      (`set_machine`: clock, boost, the game's own shard auto-fill from the player).
- [x] Standby / pause any machine. Works live (1.11.0, `set_machine` standby: on and off, read back).
- [ ] Smart and programmable splitter rules; priority merger settings. Written for 1.8.0
      (`set_logistics`: rules replace the whole list; merger input priorities).
- [ ] Power switches on/off, priority switches, batteries. Written for 1.6.0 (`set_power`:
      on/off, priority, name, fuse reset). The fuse reset works live (1.14.0).
- [ ] Generator fuel; valve flow limits; pump settings. Pump and valve flow limits written for
      1.8.0 (`set_logistics` flow_limit_m3_per_min); generator fuel not yet.
- [ ] Move items between the player, machines and containers (take, put, sort). Written for
      1.8.0 (`list_inventories`, `move_items`: any item and amount between any two inventories).
      Fault (1.13.0): `give_item` aimed at a box beside a Biomass Burner delivered to the
      burner's fuel slot, twice. `move_items` naming the box's `to_class` is the way round (not yet tried).
- [ ] Drone ports and truck stations: routes and settings
- [ ] Lights and light control panels: colour, intensity, schedule
- [ ] Copy and paste a machine's settings onto others (the game's clipboard)

## 5. Progression
- [x] Game phase (`set_phase`) — exists
- [x] Select and pay a HUB milestone; submit space elevator parts. Written for 1.6.0
      (`progress`: set_milestone, pay_milestone, launch, pay_space_elevator, unlock).
- [x] Start MAM research; claim results. Written for 1.6.0 (`progress`: start_research,
      claim_research). Hard drives work. Any other research crashed the game when it finished
      (1.13.0, Zipline: no research tree given). Written for 1.14.0 (the tree that holds the
      schematic is given; none, or a locked one, is refused). Works live (1.14.0, Zipline and
      Nutritional Inhaler).
- [x] Buy from the AWESOME shop, printing waiting coupons first (`shop_buy`, player session) —
      works (1.5.0)
- [ ] Sink items
- [x] Analyse hard drives and choose an alternate recipe. Written for 1.6.0 (`progress`:
      start_research on the hard drive research, claim_hard_drive, reroll_hard_drive).

## 6. The player
- [x] Teleport, with camera direction (`teleport_player`) — exists
- [x] Give items (`give_item`) — exists
- [ ] Take items from the player; drop items
- [ ] Equip and unequip; hotbar
- [ ] Craft at a workbench or equipment workshop
- [ ] Health, respawn

## 7. The session
- [x] Save as a new save (`save_game`) — works (1.2.0)
- [ ] Load a save. Written for 1.8.0 (`game_saves`, `load_game`). `game_saves` works live (1.11.0);
      `load_game` not tried.
- [ ] Pause and unpause. Written for 1.8.0 (`pause_game`).
- [ ] Game rules and advanced game settings (no build cost, flight, unlock all, and the rest).
      Written for 1.8.0 (`game_rules`, `set_game_rules`). Reading works live (1.11.0).
- [x] In-game chat: send messages as Claude (decisions.md 2026-11-25). Works (1.5.0: shown on screen, read back). Written for 1.4.0
      (`send_chat`: any sender name, player/system/ADA/custom formatting, colour).
- [ ] On-screen messages, notifications and sounds. Written for 1.5.0 (`notify`: toast or
      popup; `play_sound`, `list_sounds`). `list_sounds` works live (2503 sounds); the
      notice works (shown mid-screen, appears a moment after the call); sounds work (Jeff heard
      four of them; the HUD push-notify sound plays but can't be heard). Attention sound chosen:
      the codex blip (decisions.md).
- [ ] Map markers: add, change, remove. Player session writing it for 1.6.0 (`set_marker`,
      `remove_markers`, `marker_icons`; new markers start with the compass off).

## 8. The mod itself
- [x] Tools in their own files, registered through `McpToolRegistry.h` (1.3.0)
- [x] Pictures returned as images and kept with an index (1.3.0)
- [ ] One generic way to read and set any property of any game object by name, and call any of
      its reflected functions, for whatever the dedicated tools don't cover yet. find_objects and
      describe_object work live (1.5.0); set_property and call_function not yet tested. Written for 1.4.0
      (`find_objects`, `describe_object`, `set_property`, `call_function`).
- [ ] A live feed of game events (built, removed, chat, milestones) instead of polling
- [ ] Results that say exactly what happened, read after the game has applied it
