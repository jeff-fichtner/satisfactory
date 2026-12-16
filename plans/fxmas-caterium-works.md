# Caterium Works: build spec

The works on the ledge at (-905, 2824), planned in four passes before anything is placed:
products out, inputs, locations, then design and walkability. Building starts only when the
four passes are done, and runs in one pass from the build order at the end.

Floor level P = -45 (top of the 2 m pad). Coordinates in metres; +x east, +y south.

## Pass 1: function and products out

- **Product:** Quickwire, 60 a minute (3,600 an hour).
  - Jeff uses it for MAM research and for building: Caterium-tree research, and later AI
    Limiters and High-Speed Connectors. He already holds 775.
- **Where it ends up:** an output box at the row end, beside the stair foot, where Jeff walks
  in and out. He carries it home by hand.
  - The box holds 24 stacks of 500 (12,000), a little over 3 hours of output.
- **No ingot output:** the smelter is clocked to match the constructor exactly, so no ingots
  are left over.

## Pass 2: inputs and rates

| Step | Machine | Clock | In | Out | Power |
|---|---|---|---|---|---|
| Ore | Miner Mk.1 on the pure node (later) | 30% | | 36 ore/min | 1.0 MW |
| Ore, until the miner | Feed box, filled by hand | | | 36 ore/min | |
| Ingots | Smelter, Caterium Ingot | 80% | 36 ore/min | 12 ingots/min | 3.0 MW |
| Quickwire | Constructor, Quickwire | 100% | 12 ingots/min | 60 Quickwire/min | 4.0 MW |

- **The input will change.** The node is under a destructible rock that needs Nobelisks, which
  Jeff hasn't researched. Until then the feed box carries the line: 2,400 ore lasts 66 minutes.
- **When the miner comes:** it joins the same smelter input through a merger. The feed box
  runs dry and the miner carries the line with nothing rebuilt. A pure node gives 120 ore/min
  at 100%, so the miner runs at 30%. A second smelter and constructor pair would use the rest,
  but there is no room for one on this pad.
- **Power:** 7 MW now, 8 MW with the miner, plus lights. One biomass burner (30 MW).
- **Fuel:** Solid Biofuel. At 8 MW one piece lasts 56 s, about 64 an hour. The fuel box holds
  4,800 (about 75 hours).
- **The research module:** a MAM and a Craft Bench, for Jeff's caterium research. Neither draws
  power.

## Pass 3: locations

Measured clearances between machines:
- feed box to smelter, 2.5 m;
- smelter to constructor, 3.5 m;
- constructor to a box beside it, 1 m.

Port positions are relative to the machine centre (yaw -90: input west, output east). The
constructor's east face must stay at or west of x -888, because the pad's north-east cell is
a cliff.

| Item | Centre | Yaw | Footprint (x by y) | Ports |
|---|---|---|---|---|
| Miner Mk.1 (reserved) | node (-923.4, 2816) | output east | about -930..-915 by 2813..2819 | out (-915.4, 2816), 1 m up |
| Merger | (-909, 2816) | output east | -911..-907 by 2814..2818 | in west and south, out east |
| Feed box | (-909, 2826.5) | 180 | -911.5..-906.5 by 2821..2832 | out north (-909, 2822.5) |
| Smelter | (-902, 2816) | -90 | -904.5..-899.5 by 2811..2821 | in (-905), out (-900) |
| Constructor | (-892, 2816) | -90 | -896..-888 by 2811..2821 | in (-895), out (-889) |
| Output box | (-884.5, 2826) | 0 | -887..-882 by 2820.5..2831.5 | in north (-884.5, 2822) |
| Biomass burner | (-909, 2852) | 90 | -913..-905 by 2848..2856 | fuel in west (-912, 2852) |
| Fuel box | (-915.5, 2845.5) | 0 | -918..-913 by 2840..2851 | out south (-915.5, 2849.5) |
| Power pole A | (-908, 2810) | | | feeds the smelter and pole B |
| Power pole B | (-898, 2810) | | | feeds the constructor |
| MAM | (-883.5, 2848) | 0 (faces west) | against the module's east wall | |
| Craft Bench | (-892, 2853) | 90 (faces north) | under the module's south window | |

Belts (Mk.1):
- miner to merger (later);
- feed box to merger, north into its south input;
- merger to smelter;
- smelter to constructor;
- constructor to the output box, a quarter curve east then south;
- fuel box to burner, a quarter curve south then east.

Power: burner, then the power shed's west outlet; one wire across the shed to its north
outlet; an overhead line from there to pole A's top, clear of the shed post at (-904, 2823)
and of the feed box. Pole A feeds the smelter and pole B, along the back wall; pole B feeds
the constructor. The two street lights take their wire from the burner.

The merger stands on the floor at (-909, 2816), its origin at belt height (P+1). The feed box
belts into its south input and its output belts 2 m into the smelter. Its west input waits for
the miner.

## Pass 4: design and walkability

Layout, one cell per 8 m bay (rows north to south, columns west to east):

```text
        x: -920   -912   -904   -896   -888   -880
 y 2808     .   [ back wall of the processing shed ] cliff
 y 2816   (miner) Mg  Sm  . . Cn  . .   belt  . .
 y 2824   (rock)  FB  [ line lane, open south      ] OB
 y 2832   ROW 4: main walk  <-- stair foot (-896) | stair 2 | landing
 y 2840   fuel box  lane     apron  [ module 2x2, door west ]
 y 2848   fuel box  burner   POWER  [ MAM on the east wall  ]
 y 2856   ---------------------- south drop -------------
```

The yard and the module swapped sides against the first draft: with the yard in the east
the lane was walled in by stair 2 and the landing, and the fuel box's belt to the burner had
no room to turn. In the west, both hand-fed boxes (ore and fuel) are at the same end of the
works, and the module's north wall guards the south side of stair 2 and the landing.

- **Approach:** the plateau, the head pad (-868, 2836, top -37), stair 1, the landing (-884,
  top -41), stair 2, then the stair foot at x -896 on row 4. Gate posts (Small Metal Pillars,
  4 m) flank the opening at the head pad and at the foot.
- **Row 4 (y 2832-2840)** is the main walk: from the stair foot west to the module door.
- **The line lane (y 2821-2832)** opens off row 4 along the whole line.
  - The feed box stands at the lane's west end, where Jeff tips ore in.
  - The output box stands at its east end, beside the stair foot.
  - No belt crosses a walk.
- **South of the stair foot, the apron (R5C5):**
  - The power shed's door and the module's door both open onto it.
  - The yard lane (R5C4) opens west off it and north onto row 4.
  - Jeff fills the fuel box from the yard lane.
- **Processing shed (portal shelter) over the line:**
  - Posts: Small Metal Pillars stacked three high to P+12 (top -33). North side at
    (-911/-904/-896/-889, 2809). South side at (-904/-896/-889, 2823), with none at -911,
    where the feed box stands.
  - Roof: 1 m foundations at P+12 over x -912..-888 by y 2808..2824 (6 cells), plus one cell
    over x -888..-880 by y 2816..2824 as a canopy over the constructor's tail and the output
    belt.
  - Back: three Basic Walls (8 by 4) along the north edge, y 2808, at P. This is also the
    guard on the north drop.
- **Power shed** at R6C5 (x -904..-896, y 2848..2856), the style guide's recipe:
  - North face, onto the apron: a Side Door Wall, door at its east end; the outgoing double
    outlet on its solid west part at (-902, 2848, P+3).
  - West face, the service face toward the burner: a Basic Wall with the incoming double
    outlet at (-904, 2852, P+3).
  - East face: the module's wall, shared.
  - South face: a Windowed Wall.
  - Top: a 1 m parapet and a flat roof at P+4. A 3 m POWER sign on the parapet over the door.
- **Generator yard (R5C3, R5C4, R6C3, R6C4):**
  - The lane is R5C4. The burner stands south of it (R6C4), its fuel input facing west; the
    fuel box stands west of the lane, its long side along it.
  - Bund: 1 m walls on the south edge (y 2856, x -920..-904) and the west edge (x -920,
    y 2840..2856).
  - A 3 m GEN sign on the fuel box's north end, facing row 4.
- **Research module (compact, 2 by 2 bays)** at x -896..-880, y 2840..2856:
  - Walls: two courses and a 1 m parapet.
  - Front (west), onto the apron: a Side Door Wall in the north bay, its door toward the
    middle; the south bay is the power shed's shared wall.
  - North side: solid, since stair 2 and the landing stand against it; it is their guard.
  - South side: a Windowed Wall in the front bay.
  - Roof: glass at P+8. No corner posts: two corners stand on the stair and two over the drop.
    The stair-foot gate post marks the north-west corner.
  - Inside: the MAM along the east (back) wall; the Craft Bench under the south window.
- **Guards** (every drop of 1 m or more):
  - Row 4's west edge (x -920, y 2832..2840): a 1 m wall.
  - The cliff edge north of the output belt (y 2816, x -884..-880): a Modern Railing.
  - The east edge beside the output box (x -880, y 2816..2820.5): a Modern Railing.
  - The back walk's east end (x -888, y 2808..2812): a Modern Railing.
  - The north side of stair 2 and the landing, and both sides of stair 1: Modern Railings,
    tested on one flight first. The module's wall guards the south side of stair 2 and the
    landing.
  - The pad's west edge on rows 1-3 drops under 1 m (ground -45.4 to -45.8): no guard.
- **Gate posts** (4 m): at the stair foot (-897, 2831) and (-897, 2841); at the head pad on
  the plateau ground (-871, 2831) and (-871, 2841).
- **Lights (Street Lights)**, both wired from the burner, so no wire crosses a walk:
  - The doors: (-905, 2847) at the shed's north-west corner, head east over the apron.
  - The yard: (-917, 2854), head east over the burner and the fuel box.
  - The miner's foot, when the miner is built.
- **Signs**, set to the accent orange with emission 1: CATERIUM WORKS (4 m) on the processing
  shed's south roof edge, facing south; POWER (3 m) over the shed door; GEN (3 m) on the fuel
  box.
- **Map marker:** Caterium Works moves from Planned to New when this is built.

## Build order

1. Line machines at their spots; recipes, then the smelter's clock at 80%.
2. Feed box. Belt it to the smelter directly until the ground merger works.
3. Belts: smelter to constructor, constructor to the output box.
4. Generator yard: burner, fuel box and its belt. Then the power shed, its outlets and the wires.
5. Processing shed: posts, back walls, roof.
6. Research module, MAM and Craft Bench.
7. Guards, gate posts, lights, signs.
8. Check:
   - ore tipped into the feed box comes out as Quickwire in the output box;
   - the power check is clean;
   - Jeff can walk every route without a jump.
   Then photos, the marker, the ledger and a save.

## As built (2026-12-13)

Where the build differs from the passes above, and why:
- **Fuel box** at (-915.5, 2844), 1.5 m north of the plan: its belt to the burner needs about
  4 m to turn. It reaches 1 m into row 4's west end, which leads nowhere.
- **Power** does not pass through a shed. The burner's power socket is on its fuel face (west),
  6.4 m up, and the burner is 7.6 m tall, so a line east to the shed would cross the burner. The
  line leaves through a yard pole at (-914.5, 2855) and runs overhead, over the fuel box and the
  feed box, to pole A.
- **The power shed is the STORE**: same room, a personal storage box inside, a 3 m STORE sign
  over the door.
- **Lights:** the yard light (-917, 2854) and a lane light (-912, 2841) at the yard lane's
  mouth, both on the yard pole. The planned door light at (-905, 2847) would have needed a line
  over the burner.
- **Stair guards:** parapet walls, since railings stay flat and do not follow a stair. Stair 2's
  north side: a 4 m wall and a 1 m wall (top -40). Both sides of stair 1: the same from -41 (top
  -36). The landing's north edge has two Modern Railings.
- **Signs:** CATERIUM WORKS on the processing shed's south roof edge; STORE; and labels on the
  three boxes Jeff works: ORE (feed box), FUEL (fuel box), QUICKWIRE (output box). They are in
  the run's sign style (orange text on black).
- **Processing shed posts** on the back wall line (y 2808), not 1 m inside it, so the line
  between the poles runs clear of them.
- **Module:** no corner posts (two corners stand on the stair, two over the drop). The stair
  foot's south gate post marks its north-west corner.

Waits on others:
- the miner (Jeff's Nobelisks for the rock; with mod 1.9.0, the miner can be turned to face
  east).
