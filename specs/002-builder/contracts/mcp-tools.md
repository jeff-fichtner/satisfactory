# Contract: builder tools

Added to the `satisfactory` MCP server beside the advisor's tools, with the same conventions:
a short text summary first, then structured JSON; answers that read a save carry its SaveRef;
tool errors name the cause; configuration errors stop the server at startup.

Positions in inputs are metres in world space (`{ x, y, z? }`), or relative to a named point:
`{ near: "player" | <node id> | <building id>, offset: { x, y, z? } }`. Rotations are yaw in
quarter turns: 0, 90, 180 or 270.

No tool here writes anything except `build`, and `build` only writes a new copy.

| Tool | Story | Inputs | Returns |
|---|---|---|---|
| `buildable_types` | 1 | `save?` | every type the builder supports, each marked unlocked or locked in that save, with its footprint and build cost |
| `plan_placements` | 1, 2, 3 | `save?`, `placements` (Placement list), `floors?` (Floor list), `links?` (Link list), `power?` | a Layout (id, every object with position, counts, power, cost, refusals and shortfalls) plus a top view and a side view as PNG; nothing written |
| `plan_goal` | 4 | `save?`, `item`, `ratePerMin`, `location`, `floors?`, `recipes?` (item → recipe overrides) | a Layout as above, with the production math (machines, clock speeds, raw inputs per minute) |
| `plan_power_plant` | 3 | `save?`, `loadMW`, `location` | a Layout of a bank of the best unlocked generator, fed by one supply belt divided across all of them |
| `plan_stamp` | 5 | `save?`, `blueprint` (key), `location`, `yaw?` | a Layout of every object in the blueprint at that spot |
| `build` | 1–5 | `layout` (id) | the Copy: file and save name, base save and its time, objects added, cost taken, checks. The copy is built on the base save as it was read when the layout was planned (kept with the layout, since autosaves overwrite their files), and the answer says when a newer save of the session exists |

A Layout with any refusal or shortfall cannot be built; `build` returns the same refusals.
Changing a request means planning again, which gives a new layout id.
