# Contract: MCP tools (bare-minimum start)

Same conventions as the advisor and builder: a short text summary plus structured JSON; every
answer that reads a save carries `save`; errors name their cause. Planning writes nothing; a
plan's `layout` id is built with the builder's existing `build` tool.

| Tool | Inputs | Returns |
|---|---|---|
| `unlock_path` | `save?`, `target?` (`{ phase }` or `{ item, ratePerMin }`; default the next phase) | UnlockPath: steps in order, each with its cost as PartStatus, and why it is on the path; what cannot be reached |
| `plan_next_step` | `save?`, `target?`, `minutes?` (time to finish the next step; default 60), `reach?` (metres; default 300), `group?` (metres; default 40) | BootstrapPlan: the next step, the sites to build or extend (outposts, lines, power), their pictures, build cost, shortfalls, notes (what outposts gain later, how much fuel to put in each fuel box), and a `layout` id for `build` |

Both describe Tier 0 HUB upgrades as parts to craft by hand when nothing unlocked makes them;
`plan_next_step` builds nothing until miners and smelters are unlocked, and then says so.
