# fxmas: handoff for the session that plays with Jeff

Written 2026-12-12, the end of a long planning session. Read this, then [decisions.md](../decisions.md)
(the newest rows are uncommitted and still binding). Coordinates are metres, x east, y south.

## Who does what
- The player session (Sonnet) plays with Jeff: guidance, the tours, reading the game, and
  speccing each build with him until the coordinates are agreed.
- An agreed build goes to an Opus subagent (Agent tool, `model: opus`; Jeff asked for this).
  The brief is the whole spec: every piece with query, x, y, z and expected facing; every belt
  (from, to, mode, via); every wire (pole and machine); the recipes; the inventory it should
  cost; and the mod faults below. The subagent re-reads the live game, dry-runs everything,
  builds only what was agreed, verifies with `power_check` and `find_buildables`, and reports
  what it built, what failed, and what it cost. It stops on any deviation instead of improvising:
  no new positions, no `dismantle`. The player session relays the result, plays the attention
  sound and asks Jeff to save.

## How the play loop works
- Two MCP servers. `satisfactory` reads save files (`stock`, `whats_built`, `power_grids`,
  `progression`, `plan_next_step`; call `choose_save fxmas` so it follows the newest save).
  `satisfactory-live` is the in-game mod: Claude builds through it and Jeff watches the build
  appear. Builds are charged to Jeff's inventory. Never use `give_item` (a cheat) without his yes.
- Every build: read the game as it is now (live mod, or the newest save), agree coordinates
  with Jeff, dry-run, build, check `power_check`, then play the attention sound and tell him to
  save: the live mod's `play_sound` with `{"sound":"Play_UI_CodexMessage_Blip"}`, three times,
  0.6 s apart (one is easy to miss). Not `I_HUD_PushNotify`: Jeff can't hear it.
- Jeff tweaks things during and after builds without saying so. Anything of his in the way:
  report it, never move or remove it.
- Build as clean and walkable as the current unlocks allow: square to the compass, belts straight
  and parallel, nothing crossing a walking lane, poles at row ends.
- The "what to do now" page: `npm run now` in `mcp/` (port 8890) serves the next steps from the newest save.

## Live mod faults (all verified 2026-12-12)
- **`list_storages` crashes the game.** Never call it. Read containers from the save (`stock`).
- **`dismantle` refunds nothing.** The building is destroyed and its cost is lost. Never use it
  on something that cost parts; ask Jeff to dismantle by hand (the game refunds him).
- **Turns are ignored.** Every building comes out facing yaw 0: it takes input on its north side
  and outputs south. Plan every layout to flow south, or have Jeff place the piece by hand.
- **"Biomass Burner" matches the HUB's built-in burner** (`GeneratorIntegratedBiomass`), placed
  free. Use query `GeneratorBiomass_Automated` for the real 30 MW burner (8x8 m plus clearance).
- **`build_belt` via points sit 7 m above the z you give.** Subtract 7 to keep a bend at ground.
- `get_machine_status` always says `recipeProducts: none`; judge machines by power draw
  (4 MW = constructor/smelter producing, 0.1 MW = idle). `gone: false` and `connected: false`
  in build/dismantle replies are stale; check with `find_buildables`.
- Belt query must be `Conveyor Belt Mk.1`. Miners on a node: z about the node's height.

## What stands now (fxmas, live, after this session's build)
- HUB (-560.6, 2362.9) with its two burners (40 MW). Biomass Burner (-546, 2375), 30 MW, fuelled
  by Jeff. Grid: about 48 MW draw of 70 MW once copper's constructor is powered.
- **Iron west:** miner (-541, 2294) -> smelter (-541, 2310) -> plate constructor (-541, 2324) ->
  plates container (-541, 2352). Producing. The old ingot container (-528, 2324) is no longer fed;
  Jeff empties it.
- **Iron east:** miner (-516.4, 2294) -> smelter (-516.4, 2310) -> ingot container (-516.4, 2324)
  -> rod constructor (-516.4, 2338) -> rods container (-516.4, 2352). Producing.
- **Copper (Jeff's, on the terrace at z -12):** miner (-333.3, 2316), smelter (-333.2, 2298) and
  container (-333.1, 2287), all flowing north toward the cliff edge (about y 2265).
- **Limestone (Jeff's):** miner (-433.2, 2395.5), concrete constructor (-448.8, 2389.9),
  container (-460.1, 2385.7).
- Power poles, Mk1, 4 connections each. Free slots: (-340.6, 2306.4) has 1; (-533, 2302),
  (-524, 2302), (-510.5, 2328.5), (-555.9, 2382.3), (-445.8, 2383) are full; (-373.9, 2336.3) has 2.

## Open now: hook up the copper wire constructor
- A wire constructor stands at (-318, 2278), facing south (input north at y 2275, output south
  at y 2281), recipe set to Wire. No belts, no power, no container yet.
- Jeff's copper container outputs north at (-333.1, 2283.2), so the feed has to loop round the
  constructor's north side. At ground level the game rejects every loop ("surface too uneven"
  near the cliff). One loop dry-runs valid: `mode straight`, via (-333.1, 2266, z -11.4) and
  (-318, 2266, z -11.9) given as z, which puts the bend about 7 m up, on conveyor poles.
  Jeff said "you fix"; the arched belt is untidy, so show him that before building it, or offer
  that he turns the constructor east by hand (he gets the refund) and Claude lays straight belts.
- Wire container: dry-runs valid at (-318, 2292) (south of the output). Needs 10 plates and
  10 rods; Jeff held 7 rods.
- Power: wire from pole (-340.6, 2306.4) (its last free slot) to the constructor.

## Owed to Jeff, not yet ruled on
- Lost to the mod's dismantle: 1 constructor (2 reinforced iron plates, 8 cable) and 1 storage
  container (10 plates, 10 rods). Ask whether to give them back with `give_item` or let it go.

## Unlock order agreed
Base Building (200 concrete, 100 plates, 100 rods) -> Logistics (150 plates, 150 rods, 300 wire;
splitters, mergers, lifts) -> Field Research (300 wire, 300 screws, 100 plates; MAM, FICSMAS
decorations for 380 gifts; he has 420) -> Resource Sink Bonus Program (400 concrete, 500 wire,
200 rods, 200 plates; the AWESOME Shop, 25 coupons waiting). Quartz and glass come later.

## The platform (Jeff's main design, decisions 2-5 open)
- A hub platform about equidistant from the iron, limestone and copper outposts. One style for
  all, sizes and machines differ. Each outpost has a small factory of its own and passes its
  products neatly to the platform, where Jeff hand-delivers for later upgrades.
- Built against the landscape: the upper terrace (z about -12) is the ground floor; vehicles
  can drive underneath; the gorge (floor z about -38) is the hidden operations and supply level,
  "hidden from an investor". Record this principle at decision 4 once Jeff confirms.
- Decision 1, agreed: centre about (-430, 2325), south of the rock. The flat ground at
  (-470..-410, 2310..2350) is z -38.3 to -39.7. A blue power slug sits at (-446.4, 2291.4, z 2.8).
- Still open: 2 what each outpost's factory makes; 3 how products reach the platform; 4 the
  platform itself, with its terrace height; 5 what is built now and what after foundations.

## The biomass bank (tour stop 2 of 5 answered)
- Jeff chose 12 burners in his usual two-row layout. Extra burners cost parts but no fuel. He
  said "build them now", so ask whether that means all 12 or 6 now (180 plates, 180 rods,
  300 wire for 12; 15/15/25 each).
- His ask: improve on his design and push back. Optimise hard, and drop what was overengineered
  and served no purpose. He likes even distribution, the fuel kitchen on its own circuit, and the
  kitchen sometimes growing into an offload for somersloops and for power slugs into shards.
- What his best past bank (north_1.1 at 9 h) actually was: 12 burners in two rows of 6 at 8 m
  spacing, rows 32 m apart, on foundations at about z 177; Mk2 poles down the middle; a
  splitter chain down one side (5 splitters) plus 2 more, fed from one container; a kitchen of
  3 constructors (Biomass from Wood, Biomass from Leaves, Solid Biofuel) with containers, fed
  up a 4-lift stack. **The kitchen was on the same circuit as the burners**, not its own: raise
  that when discussing "own circuit". Banks retire at 13-15 h when 8 coal generators take over.
  grass_1.11 (this map) had 5 burners at about (-439, 2323), which is the platform site.
- Remaining stops: 3 where it goes (gorge vs terrace, refuel walkability); 4 the fuel kitchen
  (his critique request belongs here and in 3); 5 when to build it. One stop per turn.

## Parked
Inventory auto-sorting (expected later); somersloop at (-509.3, 2200.1); in-game chat via
Ficsit Remote Monitoring; building our own copy of the mod (fix the crash, add chat and save);
the builder removing buildings itself; planner line sizing; a chunk plan through Tier 3; Gift
Tree and Wonder Star layouts; giant tree and decorations; a Satisfactory look-over; steel; DSP backup.

## Records waiting on Jeff's yes
- decisions.md: "AI builds go live through the mod, charged to inventory" (supersedes 2026-11-25
  "edit a copy of the save"); amend 2026-12-11 "Building before an unlock", whose reason says
  dismantling refunds everything: true by hand, false through the mod.
- Commit decisions.md (4 uncommitted rows) and this file when he asks.
