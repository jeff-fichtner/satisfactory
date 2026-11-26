# Satisfactory

Factory plans and a version-controlled blueprint library.

## Layout
| Folder | What goes there |
|---|---|
| `plans/` | One markdown file per factory plan (copy `plans/_template.md`). Screenshots in `plans/screenshots/`. |
| `blueprints/library/` | **Master copies** of your own blueprints. Each blueprint is a pair: `Name.sbp` (data) + `Name.sbpcfg` (description/icon). Subfolders are fine here for organizing (e.g. `logistics/`, `power/`); the sync script flattens them. |
| `blueprints/wip/` | Blueprints still being iterated on. Also where `-Pull` drops new blueprints saved in-game. |
| `blueprints/imported/` | Other people's blueprints. Add a line to `imported/CREDITS.md` for each. |
| `tools/` | Scripts: blueprint sync, and `world-data`, which extracts nodes, crash sites and every buildable's parts from the installed game. |
| `mcp/` | The MCP server that reads saves and builds by writing copies of them (see `mcp/README.md`). |
| `saves/` | Optional manual save backups (gitignored). |
| `mods/` | Notes and links about mod work. The SML/Unreal project itself lives outside this repo. |
| `decisions.md` | Standing choices: what was chosen, what was passed over. |

## Where the game keeps things
- Blueprints: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints\<SessionName>\`
- Saves: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\<SteamOrEpicId>\`

## Syncing blueprints
```powershell
# See which session folders exist
.\tools\sync-blueprints.ps1 -List

# Repo → game (library + wip + imported, flattened into the session folder)
.\tools\sync-blueprints.ps1 -Session "MySession"

# Game → repo (copies blueprints that exist in-game but not in the repo into blueprints\wip\)
.\tools\sync-blueprints.ps1 -Session "MySession" -Pull

# Dry run either direction
.\tools\sync-blueprints.ps1 -Session "MySession" -WhatIf
```
If there is only one session folder, `-Session` can be omitted.
Push never deletes anything in the game folder; it overwrites same-named files.

## Editing blueprints outside the game
The `@etothepii/satisfactory-file-parser` npm package can read and write `.sbp`/`.sbpcfg`.
Put scripts for that in `tools/` (e.g. `tools/bp/` as a small Node project).
