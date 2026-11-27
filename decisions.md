# Decisions

Standing choices for this repo. Newest at the bottom.

| Date | Decision | Chosen | Passed over |
|---|---|---|---|
| 2026-11-24 | How blueprints fit together | Start from the existing in-game blueprints (about 790 across six sessions) and standardize later | A standard grid of same-size blocks from the start; custom per-product builds |
| 2026-11-24 | How the AI plays | One MCP server, grown in stages: **advisor** (reads saves), then **live view** (reads the running game), then **builder** (a mod that places buildings and blueprints on request). No player body: the AI builds, it doesn't walk around | Starting the Unreal mod setup in parallel with the advisor; a visible companion character |
| 2026-11-24 | Repo visibility | Private now; public once it builds something. Before going public, check `blueprints/imported/` for other people's work | Public from the start |
| 2026-11-25 | Talking to the AI while playing | The live-view mod relays in-game chat to the AI and shows its replies in the game's chat | Talking only through Claude Code, outside the game |
| 2026-11-25 | How the AI builds | Edit a copy of the save: the AI places buildings or stamps existing blueprints into a copy, and the user loads it. Advisor parts are built when the run needs them. Supersedes the builder-as-mod part of 2026-11-24's "How the AI plays" | The builder mod first (live, but a large Unreal setup before anything is built) |
| 2026-11-26 | How the builder lays things out | Walkability and cleanliness first, for belts, power and everything else: every machine reachable on foot along clear walkways at least 4 m wide; no belt crossing a walkway at walking height (belts under the floor or overhead, using lifts); belts straight and square to the foundation grid, parallel and evenly spaced; power wires overhead along rows from poles at row ends or on walls; machines on foundations, never bare ground. The rules fix what a layout achieves, not its shape: walkways may run beside rows, down the middle, raised above the floor | One fixed pattern (a walkway on the working side of every row); a pole beside every machine |
