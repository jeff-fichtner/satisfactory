# fxmas: the HUB stretch (basics, space elevator, phase 1 factory)

Jeff's order of 2026-12-13: replace everything around the HUB with the three basic outposts of
the plan (iron, copper, limestone; `specs/003-bare-minimum-start`), build the space elevator at
a site worth seeing, with decor of its own, then a factory on fresh iron for the space
elevator's parts. This is the run's replace phase (style guide, "Replacing"): the early lines
here sit on bare ground, with too little output, and come down. What goes up from here on is
built to last.

Planned in passes (style guide, "Plan in passes"). Passes 1 and 2 are worked out from the save
`fxmas_131226-223106` and the game data. Passes 3 and 4 fix their numbers on site, from ground
probes and camera pictures, by the guide's arithmetic.

## Pass 0: the start-of-build check (done 2026-12-13)
- Coupons: 18 spent on Windowed Walls, Tilted Walls, Gates and Metal Barriers; 2 left.
- Hard drive: Jeff picked Stitched Iron Plate (10 Iron Plate + 20 Wire → 3 Reinforced Iron
  Plate, assembler). Five drives still wait to be researched: 2 on Jeff, 3 in the HUB's storage.

## Pass 1: what each build delivers, and where it ends up

| Build | Delivers | Ends up in |
|---|---|---|
| Iron outpost | Iron Plate, Iron Rod, Screws | its store: one container per product |
| Copper outpost | Wire, Cable | its store |
| Limestone outpost | Concrete | its store |
| Space elevator | phase deliveries (phase 1: 50 Smart Plating) | the next tiers |
| Phase 1 factory | Smart Plating | the space elevator, by belt |

- The stores are stand-ins for the Dimensional Depot, which isn't researched yet (it needs
  Mercer Spheres at the MAM). Each store keeps a clear bay for a depot uploader beside it.
- Hand-carrying from the stores to the HUB stays, as the plan says: no belts between sites,
  except the factory's belt into the space elevator.

## Pass 2: what each build needs in, at what rate

Miner Mk.1 rates: an impure node gives 30 ore/min, a normal node 60.

**Iron outpost**: three normal nodes in one cluster, 180 ore/min at full clock.

| Line | Node | Machines | Out per min |
|---|---|---|---|
| Plates | 551 (-541, 2294) | miner 100%, 2 smelters, 2 plate constructors | 40 Iron Plate |
| Rods | 497_1 (-516.4, 2293.9) | miner 100%, 2 smelters, 4 rod constructors | 60 Iron Rod |
| Screws | 496 (-490.8, 2317.1) | miner 50%, 1 smelter, 2 rod constructors, 3 screw constructors | 120 Screws |

- About 79 MW while every line runs.

**Copper outpost**: node 540 (-333.3, 2316.3), normal, on the terrace at z -14.
- Miner 100%, 2 smelters (60 Copper Ingot), 4 wire constructors (120 Wire), and 1 cable
  constructor that takes 60 of the Wire.
- Out: 60 Wire and 30 Cable a minute.
- About 33 MW.

**Limestone outpost**: node 586 (-433.2, 2395.5), impure.
- The miner keeps its 150% clock (its power shard goes back in): 45 Limestone, 1 concrete
  constructor.
- Out: 15 Concrete a minute.
- About 13 MW.

**Space elevator**:
- Costs 500 Concrete, 250 Iron Plate, 400 Iron Rod, 1,500 Wire. Jeff holds all of it.
- Footprint 54 × 54 m, 118 m tall (satisfactory-calculator.com). Draws no power.

**Phase 1 factory**, on fresh iron:
- Iron from node 495 (-350.4, 2458.1), impure, at z -25: one miner with a shard at 108.33%
  gives the 32.5 ore a minute the line needs. Node 494 stays free for a later line.
- Smart Plating at 2 a minute (phase 1's 50 in 25 minutes), with Stitched Iron Plate:
  - 1 miner and 1 smelter at 108.33%, each with a shard (32.5 Iron Ingot);
  - 1 plate constructor at 33.33%; 2 rod constructors at 66.67% and 83.33%; 1 screw
    constructor at 125% with a shard;
  - Stitched Iron Plate assembler at 35.56%, rotor assembler at 50%, smart plating assembler
    at 100%.
- Needs 13.33 Wire a minute. Until a belt comes from the copper outpost, a hand-fed WIRE box
  stands in (style guide, "Missing pieces"), filled with 2,000 Wire from the copper terrace box.
- About 50 MW.

**Power**:
- About 166 MW for everything at once. Machines draw this only while they produce: a full
  store stops its line.
- The biomass bank and its gatehouse stay as the power stand-in until coal (Tier 3, after
  phase 1). Every new build draws through one power-in point of its own (decisions.md, "How
  power is laid out").
- At 166 MW, the bank burns about 22 Solid Biofuel a minute.

## Pass 3: where everything goes

Fixed by the nodes:
- The three outposts stand on their nodes.
- Each outpost's production sits beside it, on its side toward the HUB (-561, 2363).
- The phase 1 factory stands at the iron pair.

Fixed on site (2026-12-13):
- **The space elevator** stands at (-304, 2400) on the flat field at z -20 on the east shelf,
  18 m above the HUB basin, framed by the stone arches. Its pad is 9 x 9 bays, top -19.
- **The approach** runs on the elevator's east-west axis (y 2400): forecourt, upper stair,
  and a terrace on the ledge. A lower stair at y 2452 climbs from the basin, off the axis
  because the limestone miner stands at its foot. The ledger has the numbers.
- **The phase 1 factory** is a hall at ledge level (top -25) south of the axis, x -412..-340
  by y 2412..2476, below the forecourt and reached from the lane along its west edge. The
  line runs in a U: ore and ingots west along its south edge, parts north up its west side,
  Smart Plating out of the north-west corner. Its Smart Plating lifts to the forecourt and
  goes east into the elevator's south input at x -292 (y 2420).
- **The factory's power shed** is the terrace's south-east cell (-408, 2408), at the hall's
  north-west corner: the network line lands on its north wall from the junction pole
  (-373.9, 2336.3), and its south wall feeds the hall's four poles.

To fix on site:
- **Each pad.** Probe the corners and every 8 m along each edge, then set P from the highest
  probe (style guide G2).

What stays:
- the HUB, its MAM, the AWESOME Sink and Shop;
- the biomass bank with its kitchen and gatehouse (the power stand-in);
- Caterium Works and every outpost away from the HUB.

What comes down, refunded, after its contents are moved into the new stores:

| Line | Comes down |
|---|---|
| Iron | 3 miners; smelters at (-541, 2310), (-516, 2310), (-499, 2332), (-531, 2347); constructors at (-541, 2324), (-516, 2338), (-502, 2343), (-504, 2354), (-515, 2380); 13 loose containers between x -552 and -505; the workbench at (-512, 2325); the workshops at (-498, 2299) and (-529, 2387); their belts and poles |
| Limestone | the miner; the constructor at (-449, 2390); the container at (-460, 2386); the workbench at (-437, 2383); its poles |
| Copper | the miner; the smelter at (-333, 2298); the constructor at (-335, 2288); the container at (-336, 2276); its pole |

## Pass 4: design and walkability

- Every pad, wall, roof and stair follows the style guide's principles (G1-G15) and its
  outpost plan.
- Each outpost has:
  - a power shed at its power-in point;
  - one door seen from the approach;
  - 4 m walk lanes, with the 8 m in front of every door kept clear;
  - guards at every drop;
  - a light and a sign;
  - its own character element.
- New unlocks to use:
  - windowed walls for viewports;
  - tilted walls for bunker skirts;
  - gates for the stores' fronts;
  - metal barriers for the pad edges.
- **The space elevator's decor**, its one character element: a ceremonial approach on the
  axis of its delivery face.
  - a plaza on the 8 m grid, with lamp lines on the approach;
  - label signs naming the project;
  - a viewing deck where the approach meets the plaza.

  The design is fixed once the site is.

## Build order
1. Start-of-build check (done).
2. Move Jeff once, to the HUB (ground readings far from him are wrong), and leave him there.
3. Scout the space elevator's site with the camera; probe every pad.
4. Move the old lines' contents into temporary boxes, then take the old lines down.
5. Iron outpost, copper outpost, limestone outpost, each verified (it runs, it reaches its
   store, every machine is reachable along a lane).
6. Space elevator, its plaza and decor.
7. Phase 1 factory with its belt into the space elevator; deliver phase 1.
8. Log every step in [fxmas-overnight.md](fxmas-overnight.md), with what was charged.
