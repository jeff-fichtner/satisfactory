# Contract: MCP tools

The server is registered with Claude Code as `satisfactory`. Every tool returns a short
text summary for Claude plus structured JSON. Every answer that reads a save includes a
`save` field (SaveRef: session, save name, save time, follow mode). Errors are returned as
tool errors with a message that names the cause (unreadable save and why, unknown item,
missing world data); configuration errors stop the server at startup instead.

Common inputs:
- `save` (optional): a save name, a session name, or `latest`. Omitted means the save last
  chosen in this server process. A session or `latest` follows the newest save; a save
  name stays pinned.
- `near` (where used): `{ x, y }` in metres, or `{ building: id }`.

## Stage 1

| Tool | Story | Inputs | Returns |
|---|---|---|---|
| `list_saves` | 1 | `session?` | saves: session, name, time, game version, newest first; unreadable ones with reason |
| `choose_save` | 1 | `save` | the SaveRef now in use and its follow mode |
| `whats_built` | 1 | `save?`, `type?` | counts per type for everything placed; production buildings with recipe, clock, amplification, idle, position |
| `production_rates` | 1 | `save?`, `item?` | ItemRate per item, shortfalls and surpluses first |
| `stock` | 1 | `save?`, `item?` | Stock per item: containers, inventory, depot, total |
| `compare_saves` | 1 | `from`, `to` | SaveDiff |
| `progression` | 2 | `save?` | current phase, items required / delivered / remaining, complete flag, unlocked milestones, research, alternates |
| `what_to_unlock` | 2 | `save?`, `type?` | locked schematics with cost, unlocks, prerequisites |
| `game_info` | 2 | `name` (item, building, recipe, schematic) | how it is made, what uses it, what unlocks it; works without a save |
| `crash_sites` | 3 | `save?`, `near`, `limit?` | nearest unopened crash sites: distance, hard drive, loot, opening requirement |
| `sink_advice` | 3 | `save?`, `near?`, `withinMetres?` | current points and coupons; held items (and nearby crash-site loot) ranked by points |
| `coupon_shop` | 3 | `save?`, `coupons?` | shop items with prices, marked bought |
| `nearest_nodes` | 3 | `save?`, `resource`, `purity?`, `near`, `limit?` | nearest untapped nodes with distance |
| `nearest_collectibles` | 3 | `save?`, `kind`, `near`, `limit?` | nearest uncollected collectibles with distance |
| `power_grids` | 4 | `save?` | PowerGrid per grid plus totals |
| `bottlenecks` | 4 (8 adds pipes, vehicles) | `save?` | overloaded LogisticsLines with capacity, planned flow, position; lines with unknown flow listed separately |
| `search_blueprints` | 5 | `text?`, `produces?`, `sortBy?` (outputPerFoundation, unusedCapacity, buildCostPerOutput) | matching Blueprints with locations and scores |
| `blueprint_details` | 5 | `name` | Blueprint contents, scores, copies and differences, where present / missing |
| `can_build_blueprint` | 5 | `name`, `save?` | covered yes/no; shortfall per item against inventory + depot |
| `plan_production` | 6 | `targets`, `goal?`, `recipeSet?`, `use?`, `avoid?`, `save?` | Plan |
| `map_image` | 7 (8 adds side views) | `save?`, `view?`, `region?`, `heights?`, `categories?`, `highlight?` | PNG image plus legend text |
| `map_data` | 7 | `save?`, `region?`, `heights?`, `categories?` | positions and footprints of everything in scope |

## Stage 2

| Tool | Story | Inputs | Returns |
|---|---|---|---|
| `transport_routes` | 8 (9 adds trains) | `save?`, `kind?` | TransportRoute per route with rates or unknown |

`bottlenecks` gains pipes and station-fed belts; `map_image` gains `view: side-*`.

## Stage 3

| Tool | Story | Inputs | Returns |
|---|---|---|---|
| `nuclear` | 9 | `save?` | fuel per minute, waste per minute, waste stored and where, time until storage fills |

## Stage 4

No new tools: modded items, buildings and recipes appear in every tool above, labelled
with their mod. `game_info` reports unreadable mods by name.
