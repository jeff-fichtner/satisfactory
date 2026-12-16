# Our own copy of the live mod: brief

The SatisfactoryMCP live mod (ksooad/satisfactory-mcp v1.1.0, MIT; MCP `satisfactory-live`) is how
Claude builds in Jeff's game. Three faults block play (all verified on fxmas, 2026-12-12). Upstream
has nothing past v1.1.0, and the only active fork (drukqaddik) leaves all three untouched in
McpTools.cpp; its AIConsole add-on is an unvetted binary. So we fork ksooad and fix them.

## Must fix
1. **Yaw ignored.** Every build faces yaw 0; smelters at 90, 180, 270 and 1.57 all faced south.
   McpTools.cpp about line 1390 calls `H->ScrollRotate(YawDiff, 1)` once after
   `UpdateHologramPlacement`. drukqaddik's `AIConsole/Source/AIConsole/Private/AIConsoleModule.cpp`
   (about lines 437 and 961-980) shows a working way: `SetScrollRotateValue`, measuring the base
   yaw at 0 and setting the exact delta. `spawn_buildable` (an `FTransform` with the yaw) honours it.
2. **`dismantle` refunds nothing.** About lines 1489-1559: it fires the `Dismantle` event via
   `ProcessEvent` (its own comment: "skips refunds"), then force-destroys. It should refund like a
   player's dismantle, into the player inventory or a crate.
3. **`list_storages` crashes the game.** An access violation in
   `UFGInventoryComponent::GetInventoryStacks` from `ToolListStorages` (about line 403): there is no
   validity check on the inventory. drukqaddik's commit "Fix SetOverclockInRegion crash in
   GetNumItems" is the same pattern.

## If cheap
- The query "Biomass Burner" matches the HUB's `GeneratorIntegratedBiomass` before the real burner.
- `build_belt` via points land about 7 m above the z given.
- `get_machine_status` always reports `recipeProducts: none`.
- **`lightweight_remove` leaves the piece standing and refunds nothing** (seen on fxmas with
  build 1.1.2, 2026-12-13). Catwalks and pillars removed with it vanish from `lightweight_list`
  but keep their collision and look until the save is reloaded; the reload clears them. Their
  leftover still counts as floor, so a pillar can't be placed through one. It should remove the
  instance from the world like a player's dismantle and refund the cost.
  `lightweight_convert` doesn't help for catwalks: it reports `converter: true`, but the piece
  stays lightweight and `find_buildables` finds nothing to dismantle.
- The `gone` and `connected` flags in replies are stale.
- Later: in-game chat, and saving from Claude.

## Toolchain (the slow part)
SML needs Coffee Stain's custom Unreal Engine (Jeff's Epic account linked to GitHub, to reach it),
Visual Studio 2022 and Wwise (an Audiokinetic account). Only Jeff can do the account steps: list
them for him first. The project lives on D: (see [README.md](README.md)), not in this repo.
Jeff is near his usage limit: work in bounded steps and ask before anything long-running (the
engine download and build are large).

Play state and how the mod is used: [plans/fxmas-handoff.md](../plans/fxmas-handoff.md).
