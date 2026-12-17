# fxmas: overnight build, 2026-12-13

Jeff asked at bedtime: "build all of these pieces we talked about the hub and the camps … i'll make
up any items i'm behind on … rip and awaken when 5hr usage resets … just go".

## What can and can't be done tonight
- **Camps: not tonight.** The live mod only builds where the world is loaded around Jeff, who is
  standing at the north stair (-354, 1936). Every camp is kilometres away, and moving him is ruled
  out (decisions.md, "What the AI may do"). They wait for trips (plans/fxmas-cozy-outposts.md).
- **Hub area: loaded from where he stands** (ground reads at the platform site and the HUB).
- **Anything removed through the mod stays standing until Jeff reloads.** No undo without him, so
  build in small verified steps and stop a line of work at the first surprise.
- **The platform itself is not built:** its design questions 2-5 (handoff) are Jeff's. The power
  station hall was built anyway on Jeff's word; its roof (top -24.5) is the floor level the
  platform design has to meet or clear.

## Tonight's order
1. North stair landing column: blocked until a reload (the old column's leftover is in the way).
   After a reload: pillars at (-338.266, 1951.63), yaw 60, flat_z -13.2, -9.7, -6.3 (top -2.3).
2. Hub gatehouse for the biomass power station: a 2-cell room on the kitchen slab's east edge
   (x -384..-376, y 2320..2336, floor top -37.5), under the network pole on the ledge
   (-373.9, 2336.3, z -24.6). Front double outlet in the east wall takes the network line; one wire
   across the room to a double outlet in the west wall; that feeds H2 (-434, 2324.5), the bank's
   power point. Then the direct H2-to-ledge line is dismantled.
3. The power station hall: built (see Progress), after Jeff said to build as if every recipe
   were unlocked.

## Facts learned tonight
- Basic Wall (4 m), query `Wall_8x4_01`: yaw 0 runs north-south (along y), yaw 90 east-west.
  Pivot at the bottom centre; give flat_z or it drops to the ground beside the slab.
- Bank slab top -37.5; foundations centred on x -460..-420, y 2308..2348 (+ row y 2356 for
  x -444..-420); kitchen slab x -412..-380, y 2308..2356.
- Unknown pole at (-432, 2352) on the bank's south edge; wires to the south (workbench poles).

## Ledger (owed to or by Jeff tonight)
- Settled. The 2 missing Iron Plate were the test wall's: in the live game a Basic Wall (4 m)
  costs 2 Concrete and 2 Iron Plate (the game files say Concrete only). Refunded.
- The two double wall outlets were spawned (the build tool can't aim at a wall face), so their
  cost was charged by hand: 16 Wire, 4 Iron Rod.
- Settled: the 41 Iron Plate loan (hall roof 28, stair landing column 4, bottom pad 2, summit 3,
  posts 4) was taken back from Jeff's plates box (-541, 2352).
- Moved from that plates box to Jeff's pockets for the pod station: 80, then 100 Iron Plate.
  The box holds 3411 after.
- Pod station: six overlapping half foundations removed (they stay visible until a reload),
  refunded 30 Concrete + 12 Iron Plate. Its two double wall outlets were spawned, charged
  16 Wire + 4 Iron Rod. 200 of Jeff's Solid Biofuel went in as its first fuel: 100 into
  burner A, 100 into the fuel box.
- The hall's 78 concrete walls were spawned (the build tool's search for the plain concrete wall
  picks the conveyor-hole wall instead) and charged by hand: 312 Concrete. Eight roof cells over the burners' chimneys
  were spawned too (the build tool's aim lands on the burner), charged 40 Concrete + 16 Iron Plate.

## Progress (night of 2026-12-13)
- Done: the hub gatehouse's room. Walls two courses high, a door in the west wall's north cell,
  a flat roof (the glass roof is refused as unaffordable; its live cost differs from the files).
  Double outlets in the east (front) and west (back) walls of the south cell, one wire across the
  room between them, and the back outlet wired to H2 (-434, 2324.5).
- Done: the direct line from H2 to the floating network pole (-373.9, 2336.3) is dismantled
  (refunded by the mod).
- Done with Jeff's OK: his pole at (-432, 2352), which also fed the bank from the south network,
  is dismantled (refunded by the mod), and the floating pole is wired to the gatehouse's front
  outlet. The wire tool confirms the bank and the network share one circuit.
- Found: the floating pole (-373.9, 2336.3) stands 14 m above the gorge floor in mid-air.
  It links the copper terrace pole (-340.6, 2306.4), the south pole (-441.3, 2379.3) and the
  bank. Replace it with a grounded junction when the gatehouse takes the network lines.
  - Corrected (2026-12-13): it isn't floating. Two camera pictures (`view`, taken with Jeff
    700 m away and not moved) show its base standing on the grass at the cliff-top edge. The
    "14 m" came from a ground reading: probes in a 1.5 m ring round it all return a flat -38.34,
    the gorge floor, through the cliff top the pictures show. Nothing to replace.
- Found: the bank is out of fuel. The kitchen's boxes are empty (no wood or leaves came in), so
  every burner is dry and the hub reads unpowered. The stash holds 81 Solid Biofuel; Jeff carries
  716.
- Done after Jeff's reload: the north stair's landing column, four pillars at
  (-338.266, 1951.63), yaw 60, centres -13.2 / -9.7 / -6.3 / -4.3, top -2.3 under the corner.
  A Small Metal Pillar's position is its centre (4 m tall, so it spans centre ±2 m): the first
  three stopped 2 m short, seen on a screen capture and confirmed by probing the gate posts' tops.
- Done: the north stair's bottom pad, one 1 m foundation (yaw 60) centred (-323.044, 1944.0),
  top -14.3 level with the first step; the two foot posts stand on its stair-side corners. The
  ground pokes up to 0.2 m through its left edge near the stair.
- Done: a Small Pillar Support under the landing column, spawned (the game's placement check
  refuses it with the column inside), top -12.3: 2 m above the bottom pad and 10 m below the
  landing. Its position is its top: a first one spawned at -13.3 is buried out of sight. Both
  charged by hand, 3 Concrete each (the files' cost; the live cost is unread).
- Found by measurement: the posts at both ends already stand the same height above their
  ground (5.5 m at the foot, 5.2 m at the top); they only looked squat from above.
- Done, Jeff's pick: the summit. The rock where the old ramp ended was 0.1-0.65 m above it, so
  the ramp (removed; it stays visible until a reload, refunded 2 Iron Rod + 1 Iron Plate) became
  a fourth catwalk stair, 9.7 to 13.7, onto a 2 m foundation pad (yaw 60) centred
  (-323.9, 1974.512), top 13.7, standing 1.35-1.9 m clear of the rock. A catwalk ramp (yaw 240)
  centred (-320.9, 1979.708) runs down its far side to the rock; its last 0.7 m sinks into it.
- Done: all four gate posts stand exactly 6.0 m above their pads (tops -8.3 at the foot, 19.7 at
  the summit), half of each 12 m climb. The two foot extensions were spawned (the game refuses
  them on its floor check) and charged 2 Iron Plate + 4 Concrete.
- Heights of the whole climb: foot pad -14.3, landing -2.3 (+12), deck 9.7 (+12), summit 13.7
  (+4). Landing column 10 m above its footing (-12.3).
- Not started: the camps (out of reach without moving Jeff).
- Done, after Jeff's "build as if recipe is unlocked": the power station hall around the bank.
  Concrete walls three courses high (floor -37.5, top -25.5) on the bank's edges: north y 2304,
  west x -464, east x -416 with a concrete side door at y 2332, and the south side jogging round
  the strip (x -448 / y 2360 / x -424 / y 2352). The fuel belt enters through a conveyor-hole
  wall at (-424, 2356). Roof: 39 cells of 1 m foundation, top -24.5, over all 36 bank cells and
  the 3 strip cells. Verified by listing every piece and probing the roof top.
- Shop list for Jeff (recipes the hall used that may not be unlocked yet): concrete walls and
  the concrete conveyor wall, concrete side door, 1 m foundation.
- Done, after Jeff's "rip": the east pod station at the crash site (-100, 2276).
  - Pad of half foundations (query "Foundation (4" builds the 4 m-wide Half Foundation), top -9.0:
    x -102..-74, y 2256..2272, plus a bay x -88..-80, y 2272..2276 under the fuel box.
  - Burners A (-90, 2260) and B (-78, 2260) face each other. A splitter between them at
    (-84, 2260) feeds both. The fuel box (-84, 2270, yaw 180) feeds the splitter from the south.
    The box is 10 m long and its clearance keeps it 9.5 m from the burners' centre line, which is
    why the bay is there. Verified: the box passed 32 fuel down the belts and both burners hold fuel
    (60 MW against the pod's 40).
  - Power shed in the west strip, the gatehouse's twin: x -102..-94, y 2256..2272, basic walls
    two courses high, a door in the west wall's north cell, flat roof (top -0.74). Front outlet
    in the east wall (-94, 2268, -7) takes both burners and the street light; one wire across the
    room to the back outlet in the south wall (-98, 2272, -7), which faces the pod.
  - Street light at (-78, 2268), under burner B's centre line, head turned in over the pad; lit
    (1 MW).
  - Left for Jeff: one wire from the back outlet's outside face to the pod's socket
    (-99.4, 2280.3, -10.2). The wire tool can't see the pod (it isn't a building).
  - Waiting on a reload: the six removed half foundations still show along the pad's middle and
    south edge (x -92 / -84 / -76, y 2264 / 2272).
- Found: holding Jeff in the air for a 1.5 s photo builds up fall speed, and he lands hard when put
  back. Two photos of the pod station took his health from 100 to 90. Photos now stand him on
  the ground at the camera spot instead (one move to 1.2 m above the ground reading; he settles
  1.0 m above it, so a teleport's z is his body's centre). The first such photo cost no health.
  The camera always faces his own facing, so a view is chosen by standing on the opposite side.
- Done, with Jeff's "you can literally touch anything on the map": the north research post at
  (-520, 1704).
  - His MAM and workbench were taken down (refunded) and rebuilt on the pad.
  - Pad: 3 x 3 Foundation (4 m) (query `Foundation_8x4_01`), x -532..-508, y 1692..1716, top
    36.0. The ground under it runs 32.7-35.9, so the pad stands up to 3.3 m proud on the downhill
    west side and flush on the east.
  - The way in is the ridge that runs south from the pad's south-east cell. It meets the pad
    at grade (36.0-36.1) on that cell's centre line, x -512. Just east of the ridge, off the pad's
    corner, is a sinkhole (x -510..-506, y 1716..1727).
  - Research room across the back two cells (x -524..-508, y 1692..1700): basic walls two
    courses high, its door on the entry line (x -512), flat roof (top 44.26). The MAM
    (-518.5, 1696, yaw 90), the Crafting Bench (-511, 1695) and a personal box (-509.2, 1698.7)
    inside. The roof cell over the MAM was spawned (the aim lands on the MAM), charged 3 Concrete
    + 2 Iron Plate.
  - Power shed in the south-centre cell (x -524..-516, y 1708..1716), the gatehouse's twin with its
    door in the east wall facing the entry. Burner (-528, 1712, yaw 180) in the south-west cell,
    fed by a fuel box in line north of it (-528, 1702.5); burner -> front outlet (west wall) ->
    one wire across -> back outlet (east wall, beside the door) -> the two street lights flanking
    the entry at (-514.5, 1714.5) and (-509.5, 1714.5), heads over the path. Both lit (1 MW each).
  - Queries that pick the HUB's built-in versions at no cost: "WorkBench" builds the HUB's
    bench and "Personal Storage" the HUB's box. Use `WorkBench_C` and `StoragePlayer`.
  - Not built: the sign (the mod can't set its text) and the room's viewports (window walls not
    tried; the glass roof was refused at the gatehouse as unaffordable).
  - Ledger: 100 more Iron Plate moved from the plates box to Jeff's pockets (the box holds 3311);
    its two outlets spawned, charged 16 Wire + 4 Iron Rod; 100 of Jeff's Solid Biofuel went into
    the burner (the mod's delivery picks a generator within about 15 m, so the fuel box is empty).
  - Settled: the 8 Quickwire loan, taken from his caterium box (-898.4, 2836.8).
- Moved to Jeff's pockets for the rebuilds: 300 Concrete, 100 Iron Plate, 60 Iron Rod,
  40 Quickwire, and 60 Silica from the quartz box (-917, 645).
- Installed: Pak Utility Mod (chat `!noclip`, `!fly`) into the game's Mods folder and the
  "Claude" profile; profiles.json backed up beside itself first.
- Found: a ground probe only sees rocks near Jeff. The first survey of the research post ran with
  him far away and read smooth ground south of the pad; with him there, a boulder 10-15 m tall
  stands against the pad's south edge from x -516 to -503 (tops 45-51), with no gap. The old
  entry and its two lights faced straight into it. Survey a site with Jeff on it.
- Done: the north research post rebuilt to the style guide's research-post recipe.
  - Pad: one column added on the east (x -508..-500, rows 1696-1712), so 4 x 3 bays,
    x -532..-500, y 1692..1716, top 36.
  - Module, 3 x 2 bays (x -524..-500, y 1692..1708): two courses (36-44) and a 1 m parapet
    (44-45). Front: windows at x -520 and -504, Center Door Wall at -512. Sides: windows in the
    front bay, basic in the back. Six glass roof cells at 44 (skylight), hidden by the parapet.
  - Inside: MAM centred on the back wall (-512, 1695.5, yaw 90); Crafting Bench front-left under
    the window (-520, 1705.5); personal box front-right (-504, 1705.5). MAM, bench and box were
    taken down (refunded) and rebuilt; the MAM and bench need no power.
  - Posts: Small Metal Pillars two high on the front face at the corners and bay lines
    (x -524/-516/-508/-500, y 1709.25) and at the back corners (y 1690.75, with a footing post
    below, since the ground there is 1.7 m under the pad). The game refuses pillars beside walls
    ("surface too uneven"), so 15 were spawned.
  - Porch: flat roof over the door bay (-512, 1712, 40) on two posts (-515/-509, 1715).
  - Label Sign (4 m) spawned over the door (-512, 1708.35, 41.5), blank: type "RESEARCH".
  - Yard: burner and fuel box unchanged in the west column; 1 m bund on its west, north and
    south edges; a 1 m guard on the apron's east end (3.3 m drop). The boulder guards the rest
    of the south edge.
  - Power: one wire, burner -> the door's street light (-518.5, 1714.5, head east over the
    porch post); lit, 1 MW. The old shed, its two outlets and the two old lights are gone.
  - Measured live costs: Basic Wall (4 m) and (1 m) 2 Concrete + 2 Iron Plate each; Single
    Window 2 Iron Plate + 2 Silica; Center Door Wall 2 Concrete + 2 Iron Plate; glass flat roof
    3 Concrete + 2 Silica; Small Metal Pillar 2 Concrete + 1 Iron Plate; Foundation (4 m) 7.
  - Ledger: 11 old walls and 3 flat roofs removed by hand (refund 31 Concrete + 28 Iron Plate);
    15 spawned pillars (charge 30 Concrete + 15 Iron Plate); paid back the net 1 Concrete +
    13 Iron Plate. The sign charged 4 Iron Plate + 4 Quartz.
  - Threshold: a Ramp (1 m) (query `Ramp_8x1_01`, 5 Concrete + 2 Iron Plate) at (-522, 1720),
    yaw 90, flat_z 35.44: high end on the apron's south edge at 36, low end 35 at the boulder's
    foot. A ramp's position is its top's centre; at yaw 0 its high end faces west. A first one
    at yaw 0 was removed and refunded.
  - After Jeff's review: the upper wall over the door had gone in turned 90 degrees (the build
    snapped to the door actor below); removed, refunded 2 Concrete + 2 Iron Plate, rebuilt at
    yaw 90. The MAM faced the back wall; rebuilt at yaw 270 (refunded and charged the same 65).
  - Waiting on a reload: the wrong-way ramp and the turned wall over the door still show.
  - A tree grows inside the room, east of the MAM. Jeff: trees are his to keep or cut, but the
    builder may clear foliage under anything it places unless the build is designed around it.
    The mod gets a `clear_foliage` tool for that (packaged as 1.1.4).
- East pod station, taken down for the rebuild 8 m+ back (the pod, BP_DropPod41 at
  (-99.9, 2276.3, -10.2), is already opened and looted, so its wire comes down for good):
  - Dismantled, refunded by the mod: both burners, the splitter, three belts, the fuel box, the
    door, both outlets (the pod's wire with them) and the street light. 99 Solid Biofuel came
    back from the burners.
  - Removed by hand: 11 shed walls, 2 flat roofs and 15 pad pieces (class
    QuarterPipeMiddle_Ficsit_8x4, the "Foundation (4" query's piece); refunded 103 Concrete +
    56 Iron Plate.
  - Site: a shallow bowl, floor -9 to -10.5 round the pod, rising to -3..-6 on every side.
- Done after the 1.2.0 reload: the east pod station rebuilt to the style guide's pod-station
  recipe, its long axis on the pod.
  - Pad: Foundation (4 m), top -6.5, west column x -112..-104 for y 2236..2260, east column
    (the lane) x -104..-96 for y 2244..2260. The north-east slab was taken out again: the hill
    covered it (ground up to 1.9 m over the slab top), so the lane now starts where the ground
    meets the pad.
  - Pier: one Foundation (1 m) (query `Foundation_8x1_01`, flat_z = top - 0.5) at
    (-100, 2264), top -6.5, centred on the pod; it ends about 6 m short of the wreck. Four
    spawned Small Metal Pillar legs (-103.5/-96.5, 2264/2267.5, centre -9.5).
  - Guards: eight Basic Wall (1 m) (query `Wall_Orange_8x1`, the FICSIT 1 m wall; `Wall_8x1_01`
    matches nothing), on every edge that drops 1 m or more: the pad's west edge (south two
    bays), its south edge (west bay), its east edge (middle and south bays), both sides of the
    pier and across its end. The lane's north end is the way in.
  - Yard: burner (-108, 2240, yaw 0, input south) and fuel box (-108, 2249.5, yaw 180, output
    north), one 2.5 m belt; both ends connected. A box's yaw 180 points its output north.
  - Street light at the pier's south-west corner (-102.5, 2266.5), yaw 0: head south toward
    the pod. A street light's head points opposite its power socket (yaw 0: south, yaw -90:
    east). Wired from the burner; lit, 1 MW.
  - Sign: Label Sign (4 m) spawned at (-95, 2241.9, -3), yaw 180 (face north), on one Small
    Metal Pillar post outside the pad's north-east corner (-95, 2243). Blank: type
    "POD STATION EAST". A label sign's face points opposite its yaw: yaw 0 faces south.
  - Small Metal Pillars are 2 m square; spawned ones become lightweight pieces (find them with
    `lightweight_list`, not `find_buildables`).
  - Deviation from the guide, on purpose: one burner and no power shed, since the pod is open
    and the light is the only load.
  - clear_foliage found nothing to clear on the footprint.
  - Waiting on a reload: the removed north-east slab and two first gate posts at y 2236.5
    still show.
  - Ledger: the build tool charged the pieces it built. By hand: 100 of Jeff's Solid Biofuel into
    the burner; charged for spawns (5 pillars: 10 Concrete + 5 Iron Plate; the sign: 4 Iron
    Plate + 4 Quartz) and for the refunds of two signs taken down (8 Iron Plate + 8 Quartz);
    refunded the removed slab (5 Concrete + 2 Iron Plate); charged 2 Cable for the power line (the
    wire tool lays lines free, and taking the first light down refunded its line's Cable).
    Net from Jeff for the whole station: 56 Concrete, 63 Iron Plate, 29 Iron Rod, 29 Wire,
    10 Quickwire, 4 Quartz, 1 Cable, 100 Solid Biofuel.
- Done: the north stair's guards. Every flight, the landing corner, the deck and the summit
  ramp are catwalk pieces, which carry their own rails, so only the summit pad was open:
  - Two Basic Wall (1 m) on its long sides (yaw -30 for a wall along a yaw-60 pad), centred
    (-327.15, 1976.38) and (-320.65, 1972.63), top 14.7.
  - Two bollards beside the ramp head, each two spawned Small Metal Pillars (centres 8.7 and
    12.7, yaw 60) from the rock to 1 m above the pad, at (-325.0, 1978.6) and (-319.8, 1975.6).
    They close the 2 m gaps either side of the 4 m ramp; the gate posts do the same at the
    stair side.
  - The foot pad sits on the ground (no drop), so it needs no guard.
  - Ledger: walls charged by the build tool (4 Concrete + 4 Iron Plate); the four pillars
    charged by hand (8 Concrete + 4 Iron Plate).
- Done: the south trail's waystation, to the guide's rest-stop recipe, where Jeff's roadside
  bench stood (-483.6, 2671.85). The ground is flat at -32.3 under trees, with a sandy trail
  just west of the site.
  - Pad: two Foundation (1 m), (-484, 2668) and (-484, 2676), top -32.0 (0.3 m above the
    trail, walkable without a step). clear_foliage removed 2 small boulders and ground cover.
  - Shelter over the north bay: four spawned Small Metal Pillars at its corners (-487/-481,
    2665/2671, centre -30), a Basic Wall (4 m) windbreak on the east edge (x -480.25), and a
    FICSIT Flat Roof (query `Roof_Orange_01`; its position is its underside) at -28.0, top
    -27.74. Open toward the trail.
  - Under it: Jeff's Crafting Bench rebuilt (-482, 2668, yaw 0, facing the trail; refunded and
    charged the same 6) and a Personal Storage Box (-485, 2670.8) by the burner's input.
  - South bay: burner (-484, 2676, yaw 180, input north toward the box). 200 of Jeff's Solid
    Biofuel went into it: the mod's delivery picks the nearest generator, so the box got none.
  - Street light off the pad's north-west corner (-489.5, 2664.5), yaw 90 (head over the
    trail), wired from the burner; lit, 1 MW.
  - Sign: Label Sign (4 m) hung as a lintel across the shelter's opening (-488.1, 2668, -28.5),
    yaw 90 (face west). Blank: type "WAYSTATION". A first one on the windbreak was hidden
    behind the bench's canopy; taken down and charged back.
  - Deviation: no container-and-belt feed (a 10 m container does not fit the 16 m pad beside
    an 8 m burner). The personal box is the spare-fuel box for the road.
  - Ledger, net from Jeff: 23 Concrete, 37 Iron Plate, 25 Iron Rod, 29 Wire, 10 Quickwire,
    4 Quartz, 1 Cable, 200 Solid Biofuel (spawns, the sign and the line charged by hand).
- Found: the wire tool builds power lines without charging Cable. Lines laid before this
  (research post, gatehouse, hall) were not charged.
- Research post, after the reload: clear_foliage over the whole pad removed 19 instances (5
  DioTree_03, an oleander, ground cover, 3 small boulders, 3 stalactites); the tree in the room
  is gone. The big boulder on the south edge is not foliage and stays.
- Done: the south trail's stair climb, rebuilt as a stair tower beside the rock pillar with a
  bridge onto its top. The pillar top (x -626..-615, y 2783..2791) is flat at about -9; the
  meadow east of it is flat at -36.7 to -37.0.
  - Base: two Foundation (1 m) at (-604, 2776) and (-604, 2784), top -36.5 (x -608..-600,
    y 2772..2788; the north 4 m is the apron at the foot).
  - Tower: seven Catwalk Stairs of 4 m rise in two lanes 4 m apart (west lane x -606 climbs
    south, yaw 90; east lane x -602 climbs north, yaw -90; centre y 2782), from -36.5 to -8.5.
    U-turn landings of two Catwalk Corners each, alternating ends: far (y 2786) at -32.5,
    -24.5, -16.5; near (y 2778) at -28.5, -20.5, -12.5. The top landing (-606, 2786, -8.5) is
    one corner opening north to the last flight and west to the bridge.
  - Catwalk Corner facings (corrected 2026-12-13 from top-down photos; the table first written
    here was a quarter turn off and every corner in both stair towers was built wrong): yaw 0
    opens south and west (rails north and east); yaw 90 opens north and west; yaw 180 north and
    east; yaw -90 south and east. Build corners with flat_z at the deck height, or the hologram
    snaps to a neighbouring stair end at another level. Catwalk Stairs at yaw 0
    climb toward +x; the pivot is the footprint centre at the bottom. Straight Catwalk at yaw 0
    runs east-west. Query names: `CatwalkStairs`, `CatwalkTurn`, `CatwalkStraight`.
  - Bridge: two Straight Catwalks at (-610, 2786) and (-614, 2786), deck -8.5, onto a head pad,
    one Foundation (1 m) at (-620, 2786), top -8.5, sitting on the pillar top.
  - Legs: four columns of spawned Small Metal Pillars on the tower's corners, each from the
    base to the highest landing at its corner (north pair to -12.5, south-west to -8.5,
    south-east to -16.5). The south pair stand on the slab's edge, so each has a footing pillar
    sunk below it.
  - Guards: the catwalk pieces carry their own rails. The head pad has Basic Wall (1 m) on its
    north, south and west edges; two 1 m bollards (Small Metal Pillars, centre -9.5) close the
    2 m gaps either side of the bridge. Gate posts at the foot, the same height above the
    slab: (-607, 2773) and (-601, 2773), centre -37.5.
  - clear_foliage removed 9 instances on the base (2 DioTree_03, 2 oleanders, a small boulder,
    ground cover) and 15 on the pillar top.
  - Checked: Jeff stood on the slab, every landing, the bridge and the pad without falling.
  - Removed: the seven old catwalk stairs, and one corner first built facing the wrong way.
    Waiting on a reload: they still show and still block (the ground reading hits them).
  - Ledger, net from Jeff: 81 Concrete, 57 Iron Plate, 30 Iron Rod. The build tool charged
    the pieces it built; by hand, 30 pillars charged (60 Concrete + 30 Iron Plate) and the 8
    removed catwalk pieces refunded (16 Iron Rod + 8 Iron Plate). Saved as
    fxmas_131226-175246.
- Ramp run: the eight old catwalk ramps removed and refunded (and one test ramp: a Catwalk
  Ramp costs 1 Iron Plate + 2 Iron Rod). Their slope was 27 degrees, too steep for a ramp, so
  the climb is to be a stair tower against the plateau's north face (x -714..-708, a vertical
  drop from -37 to -61). Not built yet: the ground reads true only with Jeff nearby.
- Done: the north-face stair tower, built with Jeff parked on the pillar-top pad (99 m off).
  - Survey: the plateau top is -37; its north edge is sharp at y 2826 for x -714..-711 and
    overhangs further west (x -720..-716, y 2824..2827). The valley below falls from -55 at
    y 2800 to -61 at the cliff foot.
  - Base: one Foundation (1 m) at (-712, 2811), top -57, the entry apron, cut into the slope
    on its north-east side. It sits 2 m east of the tower's centre line, so the tower's west
    legs stand on their own footings.
  - Tower: five Catwalk Stairs of 4 m rise, -57 to -37, in two lanes (east x -712 climbs
    south, yaw 90; west x -716 climbs north, yaw -90; centre y 2817). U-turn landings of two
    Catwalk Corners: far (y 2821) at -53 and -45, near (y 2813) at -49 and -41. The top is a
    Straight Catwalk (-712, 2821, -37, yaw 90) onto the head pad.
  - Head pad: one Foundation (1 m) at (-712, 2827), top -37, flush with the plateau. Its
    north edge hangs over the cliff, so it has Basic Wall (1 m) on its east and west edges and
    two 1 m bollards either side of the top deck (-715 and -709, 2824). Gate posts at the foot
    (-715, 2808) and (-709, 2808), 1 m above the slab.
  - Legs: four columns of spawned Small Metal Pillars on the tower's corners (x -718 and
    -710, y 2811 and 2823), each up to the highest landing at that corner; 23 pillars with
    the posts.
  - clear_foliage removed two small boulders under the base and tower.
  - Checked: Jeff stood on the slab, the first flight, every landing, the top deck and the pad
    without falling, at full health.
  - Ledger, net from Jeff: 60 Concrete, 45 Iron Plate, 28 Iron Rod (the build tool charged
    the foundations, catwalks and walls; by hand, 23 pillars as 46 Concrete + 23 Iron Plate).
    Saved as fxmas_131226-192242.
- SAM to Jeff: 600 SAM moved from the cave box into Jeff's inventory (it filled), and the
  same 600 taken out of the box; 135 stay there.
- Mod 1.5.0 installed (shop_buy, refunding lightweight removal, the dry_run fix).
- Bought through shop_buy: Modern Railing, 1 coupon printed from the sink and spent; 4
  coupons still wait to print. A test railing built by mistake at (-560, 2390) was removed
  with its 2 Iron Rod refunded.
- Map-marker system written into the style guide (Map markers); marker tools came with 1.6.0.
- Mod 1.6.0 installed (list_markers, marker_icons, set_marker, remove_markers, and the other
  session's machine, power and progression tools).
- Done: the map put into the marker system, 14 markers, every one off the compass. Saved as
  fxmas_131226-201156.
  - Jeff's three, brought in: "1 Mine iron here" became Iron Mine and "Copper" became Copper
    Mine (both are built: a miner and smelter on each), and "Loot: crash site" became Pod
    Station East, moved to the station's centre (-88, 2264), since that pod is looted. All
    three were on the compass at "always"; now off.
  - Outposts: Research Post North, Waystation, Power Station. Ways: North Stair, South Trail
    Stair. New: SAM Mine, Caterium Stair (the north-face tower). Planned: Caterium Works,
    Salvage Post West, Quartz Works, Sulfur Relay.
- Mod 1.3.0 installed (set_sign, get_signs, screenshot, view). The three signs now read
  RESEARCH POST NORTH, POD STATION EAST and WAYSTATION (second line cleared).
- Done, at Jeff's request: the SAM mine's cave floor, just to get SAM flowing. The headframe,
  lift and surface module come later.
  - Miner Mk.1 on the normal SAM node (-240.7, 2698.6, -132.7), yaw 0: output 8 m south.
  - Pad: three Foundation (1 m), top -132.7, at (-240, 2714), (-232, 2714) and (-240, 2722)
    (the last placed directly; the rock refused the build). The floor is about -133.4.
  - A storage container (-240.66, 2715.6, yaw 0, input north) on a 5 m belt from the miner;
    a biomass burner (-232, 2714) wired to the miner and to a street light at the pad's west
    edge (-243.5, 2714, yaw -90, head east over the pad).
  - Checked: 10 of Jeff's Solid Biofuel in the burner; the miner drew 5 MW and the box held 28
    SAM after 40 s, 58 a little later. Jeff fuels it from here.
  - The cave has a Stinger and gas flowers beside the node; a creature on the pad's spot held
    up the build for a minute.
  - Ledger, net from Jeff: 25 Concrete, 46 Iron Plate, 33 Iron Rod, 29 Wire, 10 Quickwire,
    2 Cable, 10 Solid Biofuel (the portable miner charged as 2 Iron Plate + 4 Iron Rod).
    Saved as fxmas_131226-185032.
  - Jeff died while parked on the surface above the cave (-250.5, 2699.8, -25) so the cave
    stayed loaded: a hog was there at night. His inventory goes to a crate at that spot when
    he respawns.
- Fixed, Jeff's report: every Catwalk Corner in both stair towers faced a quarter turn wrong
  (rails across the arriving flights, open edges over the drop). North-face tower: 8 corners,
  south-trail tower: 12 landing corners and the top corner, each rebuilt at yaw + 90 with
  flat_z. A first pass without flat_z snapped four corners to other levels and left the north
  tower without landings for a few minutes while Jeff stood at its top; all strays were
  removed. Checked by top-down photos of each tower. Net from Jeff: nothing.
- Fixed, Jeff's report: the north-face tower's 1 m gate-post stubs. The two at the foot were
  removed (one stood inside a leg column; the legs frame the entry). The two bollards at the
  head (1 m up, 2 m hanging below the pad) became full 4 m gate posts standing on the pad,
  (-715, 2824) and (-709, 2824), centre -35. Net from Jeff: 4 Concrete, 2 Iron Plate.
- Fixed, Jeff's report: the gatehouse's back wire ran 49 m straight to H2 through the hall's
  east concrete wall. It now ends on a new double wall outlet above the hall's side door
  (-416, 2332, -33.5, spawned and charged), and a second wire runs from its inner face to H2;
  the wire tool confirms one circuit. Net from Jeff: 8 Wire, 2 Iron Rod, 1 Cable (3 Cable charged
  for the new wires, 2 refunded for the old).
- Caterium works, in progress (not finished; stopped to replan from the output end after
  Jeff pointed out the layout was being found by trial):
  - Jeff's old setup taken down with refunds: Concrete 1, Cable 26, Quickwire 745, Wire 81,
    Iron Plate 52, Iron Rod 44, Reinforced Iron Plate 7, Caterium Ore 2.
  - Jeff's catwalk bridge from the north mesa (three Foundation 8x1, three Catwalk Ramps)
    removed and refunded: 15 Concrete, 9 Iron Plate, 6 Iron Rod. Rule from Jeff: his stopgap
    builds that a real feature replaces are deleted, not worked around.
  - Jeff's portable miner on the node picked up: its 100 Caterium Ore and the miner itself to
    Jeff. The node is under a BP_DestructibleFlatRock, so a Miner Mk.1 needs Nobelisks first
    (Jeff has not researched them).
  - Pad: 26 Foundation (2 m) cells, top -45. The node rock refuses cells west of x -912 on
    rows y 2812-2828.
  - Way in: head pad (-868, 2836, top -37), Foundation Stairs (4 m) at -876 (yaw 180), landing
    (-884, top -41, an 8x4 on an 8x2), Foundation Stairs at -892 down to the pad. Foundation
    Stairs are placed by their centre; yaw 180 climbs +x.
  - The line machines were built, measured and taken down again (all refunded); the pad holds
    no machines. The build spec is plans/fxmas-caterium-works.md, written in four passes.
  - Clearances measured: storage container to smelter 2.5 m, smelter to constructor 3.5 m,
    constructor to a box beside it 1 m. Ports at yaw -90: smelter in -3 / out +2, constructor
    in -3 / out +3, storage container in -4 / out +4 (metres along x from the centre). A Miner
    Mk.1's output is 8 m from its node, 1 m up.
  - Killed: a small forest spitter and a non-flying bird that blocked two pad cells.
  - Net from Jeff so far: 145 Concrete, 55 Iron Plate; Jeff is up 6 Iron Rod (the bridge's
    refund). Not saved yet.
- Done: Caterium Works, built in one pass from plans/fxmas-caterium-works.md (as built there).
  Jeff was placed once on the plateau (-858, 2848) and left there: moving him to a spot and back
  flashes his stream.
  - Line: feed box (ORE) -> smelter (80%) -> constructor -> output box (QUICKWIRE), Mk.1 belts
    in right-angle mode (the curve mode refuses tight quarter turns). Checked end to end: 12
    Caterium Ore into the feed box came out as 20 Quickwire in the output box, every buffer
    empty after; smelter 2.98 MW, constructor 4 MW.
  - Power: the burner's power socket is on its fuel face, 6.4 m up (burner 7.6 m tall), so its
    line leaves through a yard pole beside that face, runs overhead over the boxes to pole A by
    the back wall, then the smelter, pole B and the constructor. Both street lights hang off the
    yard pole. A Street Light's socket is 9.5 m up, 1.7 m behind the pole from its head.
  - The planned power shed became the STORE (personal box inside): with the burner's socket
    facing away from it, no line could pass through it without crossing the burner. Its two
    spawned outlets came out again (refunded).
  - Fuel box moved 1.5 m north (rebuilt): its belt needs about 4 m to turn.
  - Queries learned: `Wall_Orange_8x1_C` (without `_C` the 1 m wall query built triangular
    `Wall_Orange_Tris_8x1` pieces; removed and refunded); `Wall_Door_8x4_03` is the Side Door
    Wall, and turning it 180 moves the door to the other end; a wall built on top of a door snaps
    90 degrees off, so walls over doors are spawned; `Mam_C`, `WorkBench_C`, `StreetLight`,
    `PowerPoleMk1`, `Modern Railing` (`Build_Railing_01_C`, 4 m, pivot at the base, 2 Iron
    Rod); Label Signs `Build_StandaloneWidgetSign_Small_C` (2 m, 2 Iron Plate + 2 Quartz),
    `SmallWide` (3 m, 3 + 3), `SmallVeryWide` (4 m, 4 + 4).
  - Railings do not follow a stair's slope (one built on stair 2 sat flat in mid-air; removed),
    so the stair sides got parapet walls whose top is 1 m above the top tread.
  - The view tool's picture lags a fresh build by a frame or two: take it twice before judging.
  - Marker: Caterium Works moved from Planned to New.
  - Ledger, net from Jeff for this pass (inventory before and after): 187 Concrete, 212 Iron
    Plate, 80 Iron Rod, 95 Wire, 29 Cable, 7 Reinforced Iron Plate, 40 Quickwire (20 of them pay
    back the 12 test ore, spawned), 100 Solid Biofuel (into the burner). Moved from his quartz
    box to his pockets: 20 Silica and 16 Quartz Crystal; 8 Silica and 3 Quartz are left over.
- Mod 1.11.0 installed (Jeff restarted the game): blueprint placement, `blueprints`, zoop, and
  the ground merger.
- Done: Caterium Works' merger at (-909, 2816), between the feed box and the smelter; its west
  input waits for the miner.
  - A merger placed by aim lands on whatever is above it (it first stood on the processing
    shed's roof). With flat_z it is placed by its origin, which sits at belt height: on a floor
    at P, give flat_z P+1. At flat_z P it sank 1 m and its belt to the smelter was too steep.
  - Near an existing belt, 1.11.0 snaps a merger onto it; the old belt's corner was too sharp,
    so the belt came out first.
  - Checked: 3 Caterium Ore (spawned) through the merger made 5 Quickwire in the output box
    (20 to 25); the 5 Quickwire were charged back.
  - Net from Jeff: 2 Iron Plate, 2 Iron Rod (the merger; the two new belts cost what the old one
    refunded).
- Shop: the 20 FICSIT Coupons in the box beside the HUB (-555.4, 2345.8) moved to Jeff's
  pockets (box checked empty first), then bought through shop_buy: Windowed Walls (6), Tilted
  Walls (5), Gates (5), Metal Barriers (2). 18 spent, 2 left on Jeff, none waiting to print
  (428,538 points). Steel Pipe isn't in the shop yet: its unlock needs steel.
- Hard drives: one researched drive waits for Jeff's pick at the MAM, Stitched Iron Plate or
  Inflated Pocket Dimension (+6 slots), no reroll used. Five more wait to be researched: 2 on
  Jeff, 3 in the HUB's storage. Read from the save (the research manager's unclaimed drives);
  the live mod has no research tool yet, so picks and research stay Jeff's.
- Done: the space elevator and its approach (the HUB stretch, plans/fxmas-hub-stretch.md).
  - Site: the flat field at z -20 on the east shelf. Space Elevator at (-304, 2400) on a 9 x 9
    pad of 4 m foundations, top -19. Its arms leave an open channel running east-west, and the
    approach runs up that axis (y 2400) from the west. The stone arches frame it from the
    basin; a natural rock pillar stands at its south-east corner.
  - Its six belt inputs are 1 m above the pad: three on the north face, at x -286/-289/-292,
    y 2380, facing north; three on the south face, at the same x, y 2420, facing south.
  - Forecourt: 4 x 9 cells west of the pad (x -368..-344), top -19, with 14 footings where it
    overhangs the ledge.
  - Upper approach, 24 m wide on the axis: a terrace on the ledge (x -416/-408, top -25), then
    2 m flights, a landing at -21 and the last flight onto the forecourt.
  - Lower approach, 8 m wide, at y 2452: from the basin floor (foot pad -37) up three 4 m
    flights and two landings to a head pad on the ledge (-428, top -25). A lane along the cliff
    (x -420..-412) leads north from it to the terrace. The limestone miner stands at the foot of
    the axis, which is why the lower approach is off it.
  - Guards: stair sides get 4 m walls with tops 1 m above the treads; landings and pads on the
    stairs get 1 m walls; 51 Modern Railings go on flat edges where the drop exceeds 1.5 m.
  - Learned: a 4 m foundation costs 5 Concrete + 2 Iron Plate through the build. The recipe
    lists only the Concrete, and the default foundation finish adds the plates.
  - Learned: ground readings are right from 200 m away (Jeff at (-305, 2448)); only far ones
    were wrong.
  - Bench-crafted for the factory, recipes charged to Jeff: 28 Reinforced Iron Plate (168 Iron Plate, 336 Screws),
    2 Rotors (10 Iron Rod, 50 Screws), 50 Cable (100 Wire), 2 Portable Miners (4 Iron Plate,
    8 Iron Rod).
  - Build cost from Jeff: elevator 500 Concrete, 250 Iron Plate, 400 Iron Rod, 1,500 Wire;
    pad, forecourt and stairs 955 Concrete, 382 Iron Plate; guards 42 Concrete, 42 Iron Plate,
    102 Iron Rod.
  - Moved from the boxes to Jeff, no charge: 500 Concrete, 700 Iron Plate, 200 Iron Rod,
    400 Screws, 100 Wire, 4 Reinforced Iron Plate, 7 Rotors, 8 Cable.
- Game crash at 23:11 (2026-12-13): the graphics driver, not the mod (DLSS Frame Generation
  failed to present a frame, "stale fullscreen state", DXGI_ERROR_INVALID_CALL). The phase 1
  factory's floor (54 cells) and its ten machines had been built after the 23:06 autosave, so
  they were lost with what they cost; nothing to refund.
- Mod 1.12.0 installed on that close (hash checked, every file verified): lines go through the
  game's own placement steps, free ends stand on supports at the asked height, each via point
  ends one line, dry runs fail where the real build would.
- Built: the phase 1 factory, rebuilt after the crash (plans/fxmas-hub-stretch.md). It makes
  2 Smart Plating a minute from one iron node.
  - Hall: 54 cells of 8 x 4 foundation at top -25 on the ledge below the forecourt (west
    block x -408..-376 by y 2416..2472, east block x -368..-344 by y 2440..2472).
  - Machines: Miner Mk.1 on node 495 and a smelter, both at 108.33% with a shard; Iron Plate
    33.33%; two Iron Rod at 66.67% and 83.33%; Screws 125% with a shard; Rotor 50%; Stitched
    Iron Plate (alternate) 35.56%; Smart Plating 100%. Wire comes from a hand-fed box (2,000 in
    it, about 2.5 hours at 13.33 a minute).
  - Belts: 19 lines and 6 splitter or merger corner pieces. 1.12.0 refuses a line with a
    free end and the tight turns, so the corners stand in for bends.
  - Power: a shed on the terrace cell (-408, 2408): Basic Walls north and south with double
    wall outlets, a Side Door Wall to the lane, a Windowed Wall to the stair, 1 m parapets and
    a flat roof. The network line lands on its north outlet from the junction pole
    (-373.9, 2336.3); the south outlet feeds four hall poles and the nine machines. 15 lines,
    one Cable charged per line. A 3 m label sign reads POWER over the door (the door is at the
    north end of the side wall), and a street light west of the door, fed from the north
    outlet, hangs its head over the doorway.
  - The Smart Plating output stays open until 1.12.1: its line lifts to the forecourt and runs
    east into the elevator's south input at x -292.
  - Build cost from Jeff: floor 270 Concrete, 108 Iron Plate; machines about 10 Concrete,
    66 Cable, 8 Wire, 12 Rotors, 24 Iron Plate, 15 Iron Rod, 32 Reinforced Iron Plate,
    1 Portable Miner; corners 2 Cable, 12 Iron Plate, 10 Iron Rod; belts 85 Iron Plate; shed,
    poles and lines 21 Concrete, 2 Silica, 15 Cable, 28 Wire, 8 Iron Rod, 18 Iron Plate; sign
    and light 3 Iron Plate, 3 Quartz, 4 Iron Rod, 4 Wire, 10 Quickwire, 1 Cable; 3 Power
    Shards.
  - Moved box to box, no charge: 2,000 Wire from the copper terrace box (-336, 2276) to the
    factory's Wire box (-370, 2463).
- Mod 1.12.1 armed (hash checked, staged): it installs when the game next closes, with 1.12.0
  kept in D:\SatisfactoryModding\builds\SatisfactoryMCP-1.12.0-installed.
- Built: the stock yard south of the iron field (`tools/live-build/specs/stock-yard.mjs`), the
  first build through the layout runner. 14 cells of 2 m foundation at top -37.5 (x -552..-504,
  y 2404..2412) and 8 storage containers at (-551 + 6k, 2408). Cost from Jeff: 70 Concrete,
  108 Iron Plate, 80 Iron Rod. Every loose box's contents around the old iron line moved into
  it, no charge: Iron Plate (-551), Iron Rod (-545), Screws (-539, -533), Iron Ingot and Ore
  (-527, -521), FICSMAS items (-515), Reanimated SAM (-509).
- Taken down, refunded: the old iron line (`specs/iron-old-line.mjs`, 47 pieces: 3 miners,
  4 smelters, 5 constructors, 12 boxes, the workbench, 2 workshops, 15 belts, 5 poles). Nothing
  left in crates.
  - Its poles had carried the AWESOME Sink's line to the bank, so the sink, the MAM pole and
    the pole south of it stood on their own circuit until the iron outpost's line W3 joined
    them back.
- Found: no power anywhere on the bank's circuit. All 12 biomass burners are out of fuel, the
  fuse is blown, and the kitchen that feeds them (leaves and wood to biomass to biofuel) has
  empty inputs. The reserve is 400 Solid Biofuel in the box at (-407, 2345) and 100 in Jeff's
  hands. Nothing burned overnight: everything is built unpowered and proved with a short
  powered test once the three outposts stand. Lasting fix: coal (Tier 3) or a steady biomass
  supply.
- Built: the iron outpost (`specs/iron-outpost.mjs`, plans/fxmas-hub-stretch.md pass 3).
  - Floor: 78 cells of 2 m foundation at top -37.5 (x -548..-468, y 2304..2376), stopping
    short of the miners, the MAM and the rock at the south-east. Foliage under it cleared.
  - Three lines, each folded between two buses south of its miner (the kit's `band`):
    - West node: miner at 50%, 1 smelter, 2 Iron Rod, 3 Screws into the SCREWS store
      (-525, 2355.5); the screw bus is Mk.2 (120 a minute).
    - Middle node: miner 100%, 2 smelters, 4 Iron Rod into the IRON ROD store (-516.4, 2353.5).
    - East node: miner 100%, 2 smelters, 2 Iron Plate into the IRON PLATE store
      (-481.8, 2357.5), which lies across the line's foot because a rock stands where its bus
      would run on.
    - Out at full power: 120 Screws, 60 Iron Rod, 40 Iron Plate a minute.
  - Power: a shed in the north-east corner (-472, 2316) takes the bank's line on its east
    outlet; its west outlet feeds 14 poles in the lanes, wired by the kit's `autoWire`, which
    also joins the sink's pole back to the grid. 40 lines, one Cable charged per line. A street
    light at each miner's foot and one at the shed door.
  - Verified: every piece stands, every belt is connected at both ends, every machine is on
    the bank's network. Not yet run: the network has no power (above).
  - Waiting on 12 Quartz Crystal (Jeff has none): the three store labels and the shed's POWER
    sign, listed in the spec's `later`.
  - Build cost from Jeff: floor 390 Concrete, 156 Iron Plate; machines, boxes, poles, lights
    and shed 61 Concrete, 144 Iron Plate, 123 Iron Rod, 120 Cable, 114 Wire, 22 Reinforced
    Iron Plate, 3 Portable Miners, 40 Quickwire, 2 Silica; belts 130 Iron Plate, 8 Reinforced
    Iron Plate; lines 40 Cable.
  - Bench-crafted, charged: 30 Reinforced Iron Plate (180 Iron Plate, 360 Screws), 80 Cable
    (160 Wire).
  - Moved, no charge: to Jeff 800 Iron Plate (yard), 400 Concrete (limestone box
    (-460, 2386)), 400 Wire (copper box (-329.2, 2265.4)); from Jeff to the yard, to free his
    full inventory, 400 Iron Ingot (-521), 1,000 Screws (-533), 594 Iron Rod (-509).
- Built: stock yard boxes 9-12 (`specs/stock-yard.mjs`, 6 more cells east to x -480). Cost from
  Jeff: 30 Concrete, 52 Iron Plate, 40 Iron Rod. Moved into them, no charge, from the old copper
  line's boxes: 4,611 Wire (box 9, -503), 1,351 Copper Ingot (box 10, -497), 1,833 Cable
  (box 11, -491). Box 12 (-485) is kept for the limestone stock.
- Taken down, refunded: the old copper line (`specs/copper-outpost.mjs` `remove`, 15 pieces:
  miner, smelter, 2 constructors, splitter, 2 boxes, 6 belts, 2 poles). Refunded to Jeff with
  what the machines held: 12 Concrete, 52 Iron Plate, 25 Cable, 22 Wire, 27 Iron Rod,
  1 Portable Miner, 4 Reinforced Iron Plate, 200 Copper Ore, 200 Copper Ingot.
- Built: the copper outpost (`specs/copper-outpost.mjs`).
  - Floor: 41 cells of 4 m foundation at top -12 on the terrace (x -344..-256,
    y 2288..2320), a plinth over the ground that falls away south.
  - One line running east from the miner on node 540 (the cliff is to its west), band to the
    north: miner 100%, 2 smelters, 4 Wire on a Mk.2 bus, 1 Cable taking half of it. Out at full
    power: 30 Cable a minute into the CABLE store (-265.8, 2300.3) and 60 Wire into the WIRE
    store (-265.8, 2316.3).
  - Power: a shed by the miner (-340, 2300) takes a line from the junction pole below the
    factory's ledge (the old line's pole had held that socket); 5 poles along the north lane.
    17 lines, one Cable charged per line.
  - Verified: every piece stands, every belt is connected, every machine is on the network.
    Not run: no fuel in the bank.
  - Waiting on 9 Quartz Crystal: the CABLE and WIRE labels and the POWER sign.
  - Build cost from Jeff: floor 205 Concrete, 82 Iron Plate; machines, boxes, poles, light and
    shed 32 Concrete, 76 Iron Plate, 54 Cable, 59 Wire, 65 Iron Rod, 10 Reinforced Iron
    Plate, 1 Portable Miner, 30 Quickwire, 2 Silica; belts 48 Iron Plate, 14 Reinforced Iron
    Plate; lines 17 Cable.
  - Bench-crafted, charged: 20 Reinforced Iron Plate (120 Iron Plate, 240 Screws).
  - Moved to Jeff, no charge: 400 Iron Plate, 150 Iron Rod, 100 Cable, 300 Screws from the yard;
    300 Concrete from the limestone box.
- Moved, no charge: 4,934 Concrete from the old limestone box (-460, 2386) to yard box 12
  (-485, 2408).
- Taken down, refunded: the old limestone line (`specs/limestone-outpost.mjs` `remove`,
  7 pieces: miner, constructor, box, 2 belts, 2 poles; the workbench at (-437, 2383) stays).
  Refunded to Jeff: 12 Concrete, 26 Iron Plate, 14 Cable, 6 Wire, 12 Iron Rod, 1 Portable
  Miner, 2 Reinforced Iron Plate, 1 Power Shard, 8 Limestone.
- Built: the limestone outpost (`specs/limestone-outpost.mjs`).
  - Floor: 16 cells of 2 m foundation at top -37.5 (x -476..-444, y 2384..2416); its west
    column meets the stock yard's floor.
  - The line runs west from the miner on node 586 toward the yard: miner at 150% with the old
    miner's power shard back in, 1 Concrete constructor into the CONCRETE store
    (-457.2, 2411.5). 15 Concrete a minute at full power.
  - Power: a shed where the old box stood (-464, 2388) takes a line from the iron outpost's
    pole E3; one pole feeds the miner, the constructor and the miner's light. 7 lines, one
    Cable charged per line.
  - Verified: every piece stands, every belt is connected, every machine is on the network.
    Not run: no fuel in the bank.
  - Waiting on 6 Quartz Crystal: the CONCRETE label and the POWER sign.
  - Build cost from Jeff: floor 80 Concrete, 32 Iron Plate; pieces 28 Concrete, 42 Iron Plate,
    25 Iron Rod, 10 Cable, 27 Wire, 2 Reinforced Iron Plate, 1 Portable Miner, 20 Quickwire,
    2 Silica, 1 Power Shard; belts 9 Iron Plate; lines 7 Cable.
- Powered test of all three outposts. 63 of Jeff's 100 Solid Biofuel went into seven bank
  burners (9 each) and the bank's fuse (circuit 23, which now joins the bank, the three
  outposts, the phase 1 factory and the AWESOME Sink: 115 connections, 204 MW at most) was
  reset. The draw rose from 59 to 153 MW and the fuse held. About 75 seconds after the reset
  every store had received its product: Screws, Iron Rod, Iron Plate, Cable, Wire, Concrete.
  The fuel runs out about three minutes after the reset and the grid goes dark again. Jeff
  keeps 37 Solid Biofuel and the reserve box (-407, 2345) its 400.
- Old lines' leftovers (`specs/leftovers.mjs`). A survey of everything near the outposts that no
  spec accounts for found four pieces of the old lines; the rest is the HUB, the MAM, the sink
  and shop, and the biomass bank, which stay.
  - Moved, no charge, from the loose box at (-542.8, 2381.7): 135 Screws to yard box
    (-533, 2408); 100 Iron Plate to (-551, 2408); 62 Wire to (-503, 2408); 97 Iron Rod, 62
    Quickwire, 200 Steel Beam, 134 Stator, 70 Plastic, 127 Encased Industrial Beam, 39 Copper
    Sheet and 185 Rubber to (-509, 2408), which now holds the yard's odd parts. 2 Hard Drives and
    2 FICSIT Coupons to Jeff.
  - Taken down, refunded: that box; a pole at (-548.7, 2377.7) whose one line ran to the sink
    pole and fed nothing; a street light half inside the copper outpost's floor at
    (-321.8, 2319.3), beside the outpost's own; the limestone workbench at (-437.4, 2383.4)
    (the stretch plan's list). Refunded to Jeff: 1 Concrete, 13 Iron Plate, 1 Cable, 10
    Quickwire, 7 Wire, 18 Iron Rod.
  - Verified: all four gone; every outpost, the yard and the phase 1 factory verify clean.
  - The runner's `verify` now checks that everything in a spec's `remove` list is gone.
- Built: the space elevator's lamp lines (`specs/elevator-decor.mjs`). Two pairs of street
  lights 1.5 m inside the 24 m approach's edges, heads over the walk: on the landing between
  the flights (-384, top -21) and in the plaza's first bay where the last flight arrives
  (-368, top -19). A street light takes two lines, so they chain from the power shed's light
  on the terrace, which had one free. Verified: all four stand and are on the network (1 MW
  each; dark until the bank has fuel). `verify` now checks lights' power as well as machines'.
  - Build cost from Jeff: 40 Quickwire, 16 Wire, 16 Iron Rod; lines 4 Cable.
- Built: the space elevator's viewing deck (`specs/elevator-decor.mjs`). One bay west of the
  plaza, north of the last flight, level with the plaza (x -380..-372, y 2372..2388, top -19),
  on two footings reaching the ground under the ledge's edge. The flight's north wall, 1 m above
  the deck, guards its south side; six Modern Railings close the west and north sides; four of
  the plaza's railings where it joins came out. From it the base and the stone arches lie
  below to the west. Verified: the floor, the railings and the lamps stand.
  - Surprise: one railing snapped to the footing's edge, 4 m below the deck; removed (refunded)
    and built again held at the deck's top (`flatZ`).
  - Learned: `lightweight_remove` dismantles like a player now (refund, gone at once); the
    runner removes lightweight pieces with it.
  - Build cost from Jeff: floor and footings 20 Concrete, 8 Iron Plate; railings 12 Iron Rod.
    Refunded: 5 railings, 10 Iron Rod.
- Mod 1.12.2 (fork commit 7618f62, package
  `D:\SatisfactoryModding\builds\SatisfactoryMCP-1.12.2-7618f62-plus-uncommitted-markers.zip`,
  SHA-256 9F7ABACD…0A61C): `power_check` nearest first with a `limit`, totals, each consumer's
  power and fuse; `list_storages` with a point and no height, nearest first; `set_recipe` by
  recipe name, and a product prefers the exact item and the standard recipe. Built clean; it
  contains 1.12.1. Armed to install when the game next closes, in place of 1.12.1; not yet
  tested live.
- Game closed cleanly at 11:29 (2026-12-14); mod 1.12.2 installed on that close (every file
  hash-checked, no mismatches; 1.12.0 kept in `D:\SatisfactoryModding\builds\SatisfactoryMCP-1.12.0-installed`).
- Found in the game's logs: an earlier crash at 22:31 (2026-12-13), also the graphics driver
  (a Direct3D 12 fatal error), not the mod.
- Mod 1.12.2 tested live after Jeff relaunched (2026-12-14): `power_check` listed an outpost's
  34 consumers nearest first with power right, and `limit` 5 gave 5; `list_storages` works
  with a point and no height; `set_recipe` refused the tie "Ingot" with the list, listed the
  recipes for an unknown name, and set "Wire" with the buffers kept. The runner now sets
  alternates by name: re-applying phase 1's settings set "Alternate: Stitched Iron Plate", no
  cost.
- Built: the Smart Plating belt into the space elevator (`specs/phase1-factory.mjs`, belts
  `sp_elevator1-6`). From the Smart Plating assembler's output east and south across the hall
  floor, east along the forecourt's south edge (y 2442) at floor height, up the terrain step
  south of the forecourt, along the ground, and north over the elevator's pad into its south
  input (-292, 2420). Six belts, about 140 m, joined end to end on five Conveyor Poles. Verified:
  the elevator's input reads connected, and the plates waiting in the assembler ran down the
  line into it without backing up.
  - Surprise: belts with a free end still fail in 1.12.2 (stuck at the end step, no reason
    given), and a lift with a free top still comes out 4 m tall. The test lift came down
    (refunded). Way round: the poles stand first, built like any piece, and each belt runs
    port to port between them.
  - Surprise: the first belt started on a pole did not join the belt that ended there; taken
    down (refunded) and built again, it joined. The runner now refuses a belt whose start
    joined nothing.
  - Learned: a Conveyor Pole stands 1 m tall and takes a belt from the side it faces (yaw -90
    for a belt heading south, 180 east, 90 north); `build` cannot set a pole's height.
  - Build cost from Jeff: belts 70 Iron Plate; poles 5 Iron Rod, 5 Iron Plate, 5 Concrete.
    Test pieces taken down and refunded in full (a lift, three poles, one belt).
  - Jeff's verdict: the ugliest path; a factory's belt should not leave its floor. Cause: the
    route was fitted around what the mod could place, and the style guide's pass for transport
    between sites was skipped. To be redone hidden (queue item 8); Jeff allows clipping
    through rock and terrain.
  - Taken down at Jeff's word, the same day: six belts and five poles, refunded in full
    (75 Iron Plate, 5 Iron Rod, 5 Concrete back with Jeff). The Smart Plating already
    delivered stays delivered; the assembler holds new plates until the hidden belt is in.

- Mod 1.13.0 built (commit 1b9bcc5 in the fork, zip in `D:\SatisfactoryModding\builds`,
  SHA-256 FC843515...4A0F). Every click presses instead of a quick release (the quick release
  takes the game's defaults: the cause of the 4 m lift, likely also of the stuck free ends);
  a lift follows the aim to its top and reports its height; `force` places past clipping
  refusals. Not installed by Jeff's first restart (the installer was not yet waiting); it
  waits for the next one. Untested live.

- Mod 1.13.0 installed on Jeff's second restart (10 files, the old 1.12.2 kept in
  `D:\SatisfactoryModding\builds\SatisfactoryMCP-1.12.2-installed`). Tested live while building
  the SAM mine (2026-12-14): a lift goes to the height asked (36 m for 35.7 m asked); `force`
  placed pads, a ladder and belts past clipping refusals. Learned:
  - A lift's ends have bellows: a lift stands 3-4 m from the connector it joins and still joins
    it, the gap closed by the bellows.
  - Lifts stacked by snapping stand side by side, about 4 m apart, not in one line.
  - A lift whose top snaps to a port that is not straight above it comes out 4 m.
  - A Conveyor Lift Floor Hole refuses lightweight foundations ("Must snap to a Foundation"),
    also after `lightweight_convert`: a mod fix, not a spec fix.
  - A ladder builds one segment (2 m, 2 Iron Rod); its height is set after
    (`mNumSegments`, then `OnRep_NumSegments`), at most 10 segments.
  - `give_item` to a box near a generator delivers to the generator's fuel slot.
- Built at Jeff's word: the SAM mine (`specs/sam-mine.mjs`). Before it, Jeff climbed into the
  sinkhole for each load. Now:
  - The miner and a constructor folding SAM into Reanimated SAM stand on the pit floor (z -133).
  - Three lifts carry the Reanimated SAM 108 m up the shaft to a box on a pad at the top
    (z -25), beside the Biomass Burner that powers the mine.
  - Power reaches the pit through two lines in the rock, by a pole midway.
  - The way down is six ladders and five ledges that alternate between two spots on the
    shaft's east wall, railed, with a landing at the top and a foot pad at the bottom.
  - Verified: Reanimated SAM rode all three lifts (8, 7 and 12 seen on them) and reached the
    top box (21, then 43); the miner and the constructor ran on the burner's power.
  - Not verified: a climb (only Jeff can climb).
  - Cost from Jeff:
    - Build: 63 Concrete, 64 Iron Plate, 46 Iron Rod, 42 Wire, 20 Quickwire, 15 Cable and
      2 Reinforced Iron Plate. The 2 plates were bench-crafted from 12 Iron Plate and 24 Screws.
    - Lifts: 36 each, charged by the mod for their length.
    - Pads: about 45 Concrete.
    - Ladders: about 106 Iron Rod. Railings: 72 Iron Rod.
    - The top box moved 3 m to fit its lift: 13 Iron Plate and 10 Iron Rod, with the old box
      refunded.
    - The fuel belt: 2 Iron Plate.
    - 40 Cable came from Jeff's box at (-266, 2300).
    - 150 Solid Biofuel went into the burner twice, from Jeff's own stock.
  - Removed and refunded: the old box, light and burner at the pit, and a test ledge and
    ladder on the wrong spot (18 Iron Rod back). The 16 Iron Rod the test ladder's segments
    gained uncharged was charged back.
  - Found after: the fuel box and its belt gone, a bench at (-247, 2698) and a depot uploader on
    the top box. Not this session's work, nor the other session's; taken to be Jeff's, and left
    as found.

## The takeover (2026-12-14, plans/fxmas-takeover.md)

- The frame works (`specs/frame-works.mjs`): four box-fed assemblers on the meadow south-west of
  the HUB, two making Reinforced Iron Plate, two Modular Frame.
  - Cost: 282 Concrete, 292 Iron Plate, 122 Iron Rod, 32 Reinforced Iron Plate, 16 Rotor,
    46 Cable, 6 Wire. 20 of the Reinforced Iron Plate were bench-crafted.
- The coal plant (`specs/coal-trunk.mjs`): its trunk is Mk.2 from the miner to the first splitter,
  joined by two mergers; shards on the miner (200%), the pump (250%) and the generators (250%,
  200%, 200%). 487.5 MW capacity.
  - Cost: 69 Reinforced Iron Plate; 7 of the 8 shards, 4 of them made from Jeff's 2 yellow slugs.
  - Taken down and refunded: the old Mk.1 belts and the two Conveyor Poles that held them.
- The main fuse blew twice in the evening. The miner and pump are on the same grid, so with the
  trunk drained a reset blew again before coal arrived. Cleared by opening the HUB's switch at
  (-406, 2408), resetting the plant's half, and closing it 7 minutes later.
- The steel works (`specs/steel-works.mjs`): on the meadow at (-40, 2845), two iron miners, two
  foundries, two Steel Beam constructors, each into a box. Coal from the pure node on the mesa at
  (172, 2808) by a 27 m lift and a 230 m Mk.2 trunk. Power from the SAM mine's outer pole.
  Verified by the runner: every piece stands, every belt joins, every machine has power.
  - Cost: 210 Concrete, 179 Iron Plate, 58 Iron Rod, 140 Reinforced Iron Plate, 20 Modular Frame,
    20 Rotor, 35 Cable, 31 Wire. 85 of the Reinforced Iron Plate were bench-crafted.
- Hard drives: the second drive's result was lost. It had finished unclaimed when the third was
  started, and claiming paid one result for both. The result taken: Fine Concrete.
- The steel works' framework end (in `specs/steel-works.mjs`): the second beam line feeds a
  Versatile Framework assembler at (-84, 2851); Modular Frames come from a box at (-62, 2855.5).
- A fourth generator and a second water pump at the coal plant, by hand calls: generator at
  (-818.5, 1524.1), pump on the lake at (-770, 1522), three cross junctions between them.
  - Cost: 30 Reinforced Iron Plate, 20 Rotor, 55 Concrete, 22 Iron Plate, 54 Copper Sheet (from
    about 190 bench-pressed ingots), about 38 Cable.
  - The main fuse blew once more: the belt between the first two splitters was still Mk.1, so the
    added generator starved the others. That belt is now Mk.2 (4 Reinforced Iron Plate).
- The plant's east bank (`specs/coal-plant-east.mjs`): two generators on the free half of Jeff's
  pad, their own miner on the node at (-868, 1382), a 125 m Mk.1 trunk. Two cross junctions and
  four pipes join them to the second pump, which holds Jeff's last shard (150%). 713 MW capacity.
  - Cost: 40 Reinforced Iron Plate, 20 Rotor, 68 Cable, about 100 Iron Plate, 21 Concrete,
    1 Portable Miner (bench-crafted), 25 Copper Sheet, 1 Power Shard, 36 Coal to start them.
- The frame works' two plate assemblers changed to Stitched Iron Plate; their Screws went back to
  the yard (-539, 2408), Wire from the copper outpost's box took their place.
- The frame triple (`specs/frame-triple.mjs`), west of the frame works: one stitching assembler
  feeds two Modular Frame assemblers.
  - Cost: 167 Concrete, 165 Iron Plate, 24 Reinforced Iron Plate, 12 Rotor, 37 Cable,
    54 Iron Rod, 6 Wire.
- The rotor cell (`specs/rotor-cell.mjs`), east of the frame works: Copper Rotor from the yard's
  1010 Copper Ingot and 6000 of its Screws.
  - Cost: 152 Concrete, 128 Iron Plate, 12 Reinforced Iron Plate, 4 Rotor, 33 Cable, 34 Iron Rod,
    6 Wire.
- The Smart Plating line (`specs/smart-plating.mjs`), south of the frame works: two assemblers fed
  by the second plate cell's box and a rotor assembler.
  - Cost: 121 Concrete, 139 Iron Plate, 24 Reinforced Iron Plate, 12 Rotor, 38 Cable,
    41 Iron Rod, 3 Wire.
- Milestones: Jump Pads (150 Cable was owed). Hard drives: Steel Rotor (over Iron Alloy Ingot),
  Steeled Frame (over Steel Screws).
- While Dyson Sphere Program ran (21:08 to about 21:37) the factory ran at a fifth of its speed:
  the graphics card was full and the game drew 2 to 3 frames a second.
- FICSIT Blueprints launched about 21:46 (12 of 42 milestones). Advanced Steel Production chosen:
  500 Concrete, 1 Steel Pipe, 5 Modular Frame and 5 Rotor paid.
- The two new screw belts (rotor cell, Smart Plating) changed to Mk.2: a Mk.1 belt's 60 a minute
  starved the rotor assemblers. Cost: 12 Reinforced Iron Plate.
- `tools/live-build/haul.mjs`: tops the workshops' boxes up from the yard, once a minute.
- The plate press (`specs/plate-press.mjs`), south of the rotor cell: three constructors, 60 Iron
  Plate a minute from the yard's ingots.
  - Cost: about 106 Concrete, 106 Iron Plate, 6 Reinforced Iron Plate, 30 Cable, 23 Iron Rod.
- The framework works (`specs/framework-works.mjs`), on the plateau at (-476, 2970): two iron
  miners, a coal miner, foundries, two beam constructors and a Versatile Framework assembler.
  Two of its three foundries stood, and its belts were Mk.1, when the game went down.
  - Cost so far: about 286 Concrete, 400 Iron Plate, 12 Reinforced Iron Plate, 20 Modular Frame,
    24 Rotor, 59 Cable, 53 Iron Rod, 33 Wire, 3 bench-made Portable Miners.
- 21:56:56: the game crashed. Cause: the live mod's `progress start_research` gave the game no
  research tree. A hard drive needs none; Zipline, the first other research started this way, took
  the game down when it finished 3 seconds later. The newest save is 21:52:22. Lost with the last
  4 minutes: the sixth drive's reading and pick (Steel Cast Plate), the last 73 Smart Plating paid,
  and whatever of the framework works was built after the save.
- Mod 1.14.0 written while the game was down: research starts in its own tree and is refused when
  none holds it; `set_recipe` empties the machine first, as the game's recipe window does, and
  fails when the machine keeps its recipe; water extractors no longer snap to ore nodes; a miner
  takes the nearest node, a free one first only within 30 m.
- About 22:06: Jeff restarted the game on mod 1.14.0, from the 21:52:22 save; DSP closed. Rebuilt
  what the save had lost, and finished it:
  - The plate press: about 106 Concrete, 104 Iron Plate, 6 Reinforced Iron Plate, 30 Cable, 23 Iron
    Rod, 3 Wire. The two Mk.2 screw belts: 12 Reinforced Iron Plate.
  - The framework works (two foundries, its assembler, two splitters, coal belts on Mk.1): 20
    Modular Frame, 24 Rotor, 8 Reinforced Iron Plate, 40 Concrete, about 146 Iron Plate, 17 Cable.
- Research through the mod works: Zipline (100 Quickwire, 50 Cable) and Nutritional Inhaler (2 Bacon
  Agaric, 4 Paleberry, 10 Beryl Nut) both finished and were claimed with the game running. 55 MAM
  researches. The sixth hard drive: Steel Cast Plate.
- 2 coupons spent on 400 Steel Pipe at the AWESOME Shop.
- The frame triple's two frame assemblers changed to Steeled Frame, pipes in place of rods: 6 Iron
  Plate for belts.
- The special orders cells (`specs/special-orders.mjs`), east of the rotor cell: four box-fed
  assemblers for whatever part is wanted next. Two make Rotor, two Stitched Iron Plate.
  - Cost: about 282 Concrete, 286 Iron Plate, 38 Reinforced Iron Plate, 16 Rotor, 46 Cable, 122 Iron
    Rod, 6 Wire.
- About 22:19: Jeff's character moved from (860, 2338, -31.7) to the coal plant's east bank at
  (-790, 1512, -47.1), to stay there. It also loads the ground for the second plant.
- 22:25: Advanced Steel Production launched (13 of 42 milestones). Vehicular Transport chosen.
- The second coal plant (`specs/coal-plant-two.mjs`), on the sand east of Jeff's: a pad of 30 cells
  for four generators, a miner on the normal node at (-760, 1306), a 180 m Mk.1 trunk in straight
  legs, a water pump on the lake at (-751, 1538). The first generator stands.
  - Cost so far: 183 Concrete, 203 Iron Plate, 30 Reinforced Iron Plate, 20 Rotor, 44 Cable, 15 Iron
    Rod, 9 Wire, 36 Copper Sheet (pressed from 160 ingots out of two wire machines at the copper
    outpost), 1 bench-made Portable Miner.
  - 16 test slabs stood on the site for a few minutes to measure the ground; removed, refunded.
- The steel works' cast line (in `specs/steel-works.mjs`): a third foundry on Steel Cast Plate, 45
  Iron Plate a minute from 15 Iron Ingot and the 15 Steel Ingot the pipe machine left over.
  - Cost: 71 Concrete, 60 Iron Plate, 10 Modular Frame, 10 Rotor, 4 Cable, 21 Iron Rod, 3 Wire.
- The second coal plant finished: three more generators, three cross junctions, its pipes and a pipe
  to the first plant's junction. Eight generators run; 1,013 MW with the biomass burners.
  - Cost: 60 Reinforced Iron Plate, 30 Rotor, about 93 Cable, about 10 Iron Plate, about 27 Copper
    Sheet.
- The framework works' coal trunk changed to Mk.2 belts (95 Reinforced Iron Plate), and its third
  foundry (20 Concrete, 26 Iron Plate, 10 Modular Frame, 10 Rotor, 1 Cable).
- The screw press (`specs/screw-press.mjs`): three constructors, Iron Rod to Screws. About 106
  Concrete, 102 Iron Plate, 8 Reinforced Iron Plate, 31 Cable, 24 Iron Rod, 6 Wire. It stood without
  power from about 22:41 to 22:50: its old line came down after the new one had been skipped.
- The sheet press (`specs/sheet-press.mjs`): three smelters and three constructors, Copper Ore to 30
  Copper Sheet a minute. 120 Concrete, about 115 Iron Plate, 6 Reinforced Iron Plate, 32 Cable, two
  boxes, three smelters.
- The west copper outpost (`specs/copper-west.mjs`): about 170 Iron Plate, 185 Concrete, 23 Reinforced
  Iron Plate, 79 Cable, 61 Iron Rod, 55 Wire, 10 Quickwire, 1 Portable Miner; then its Mk.2 miner and
  ore box: 10 Modular Frame, 10 Encased Industrial Beam, 20 Steel Pipe, 2 Portable Miner, 9
  Reinforced Iron Plate, 16 Iron Plate, 10 Iron Rod, 10 Concrete, 1 Cable.
  - 54 trees and plants cleared around (-951, 1628). The first floor covered Jeff's Craft Bench at
    (-953.5, 1646.7) for a few minutes; it came up again, refunded, and the line moved 8 m north. The
    trees by the bench are gone.
  - 30 slabs laid on the lake at (-794..-714, 1562..1578) for a copper node that turned out to be a
    hand-mined deposit, and taken up again, refunded.
- The frame works' cells c3 and c4 changed to Smart Plating (18 Iron Plate), the special orders' o4 to
  Automated Wiring (12 Iron Plate).
- 22:44: Vehicular Transport launched (14 of 42 milestones). Logistics Mk.3 chosen. 6,000 Quickwire
  moved from the yard to the sink's box.
- About 22:53: the rotor cell takes Copper Sheet straight from the sheet press; its two sheet
  constructors came down, refunded. The special orders' o1 and o2 changed from Rotor to Smart Plating.
  43 Iron Plate for belts.
- The iron outpost's west miner runs at 100% instead of 50%, its spare ore smelted by one more smelter
  into a box at (-562, 2308): 30 Iron Ingot a minute. 19 Iron Plate, 15 Iron Rod, 8 Wire, 10 Concrete,
  1 Cable.
- About 23:00: the cable machine at the copper outpost stands by, so its 60 Wire a minute go to the
  plate cells.
- The framework works' east line (`specs/framework-works.mjs`), a mirror of the west one: three more
  foundries, two beam constructors, a Versatile Framework assembler. All three miners there are Mk.2,
  the coal trunk Mk.3.
  - Cost: 190 Concrete, about 208 Iron Plate, 60 Modular Frame, 34 Rotor, 30 Encased Industrial Beam,
    60 Steel Pipe, 6 bench-made Portable Miners, 98 Steel Beam, about 62 Reinforced Iron Plate (about
    90 came back from the Mk.2 trunk), about 30 Cable, 37 Iron Rod, 15 Wire, 60 Concrete for foundries.
- 23:09:33: Logistics Mk.3 launched (15 of 42 milestones). Hypertubes chosen, 50 Encased Industrial
  Beam paid.
- The special orders' o5 and o6 (Stitched Iron Plate): 138 Iron Plate, 121 Concrete, 61 Iron Rod, 16
  Reinforced Iron Plate, 23 Cable, 8 Rotor, 3 Wire. o4 changed to Steeled Frame: 12 Iron Plate.
- About 23:15: the main fuse blew. The biomass bank had burned dry, and 879 MW were in use. 241 of
  Jeff's Solid Biofuel and 432 Biomass from the HUB's storage went into the burners, 22 machines stood
  by for a few minutes, the fuse was reset.
- The second coal plant's south row (`specs/coal-plant-two.mjs`): four more generators, a Mk.2 miner,
  a Mk.3 trunk, two more water pumps at (-762, 1560.6) and (-787.4, 1566.6). Fourteen coal generators
  run; about 1,300 MW without the biomass.
  - Cost: 80 Reinforced Iron Plate, 40 Rotor, 126 Cable, 122 Concrete, 61 Iron Plate for the row; 10
    Modular Frame, 10 Encased Industrial Beam, 20 Steel Pipe, 2 Portable Miner for the miner; 91 Steel
    Beam for the trunk; 89 Copper Sheet, 20 Reinforced Iron Plate, 20 Rotor for the water.
  - Its pumps hang on Jeff's pole at (-768.9, 1511.8); its pipes join the first plant's junction.
- The AWESOME Sink's belt at (-566.9, 2321.5), Jeff's, changed from Mk.1 to Mk.2 in the same place (8
  Reinforced Iron Plate). 1 coupon spent on 200 Steel Pipe.
- The iron outpost's middle line makes Iron Plate in place of rods: 40 a minute.
- The steel works' pipe line (in `specs/steel-works.mjs`): a fourth foundry and a Steel Pipe
  constructor into a box at (-57, 2866); the second iron miner is a Mk.2.
  - Cost: about 96 Iron Plate, 76 Concrete, 13 Iron Rod, 16 Cable, 30 Modular Frame, 20 Rotor, 10
    Encased Industrial Beam, 20 Steel Pipe, 2 Portable Miner; its Mk.2 belts came out about even.
- 23:28: the special orders' o7 Stator, o8 Motor, o9 Encased Industrial Beam, for tier 5.
  - Cost: 199 Iron Plate (100 bench-made from 150 ingots), 161 Concrete, 91 Iron Rod, 24 Reinforced
    Iron Plate, 34 Cable, 12 Rotor, 3 Wire.
- The steel works' pipe foundry runs at 67%, what its pipe maker uses: at 100% it took coal from the
  beam line beside it. 1 coupon spent on 200 Steel Pipe (275 picked up), 227 of them paid to Hypertubes.
- 23:42: the sheet works (`specs/sheet-works.mjs`), on the plateau at (-260, 2840): a Mk.2 miner on the
  normal copper node at (-213, 2831), 4 smelters, 6 constructors, 60 Copper Sheet a minute.
  - Cost: 172 Concrete, 177 Iron Plate, 61 Iron Rod, 39 Reinforced Iron Plate, 87 Cable, 57 Wire, 10
    Quickwire, 10 Modular Frame, 10 Encased Industrial Beam, 20 Steel Pipe, 2 Portable Miner (one
    bench-made).
- The rotor cell's screw belt on Mk.3: 3 Steel Beam (7 Reinforced Iron Plate came back).
- About 23:39: the north power line (`specs/north-line.mjs`), 13 poles from the second coal plant's
  north pole up two cliffs to (-554, 513, 210), toward the oil field at (-400, -75). 39 Wire, 13 Iron
  Rod, 18 Concrete, 13 Cable, 2 Iron Plate.
- 23:43:02: Hypertubes launched (16 of 42 milestones).
- A floor of 55 cells laid on the plateau at (-600, 1328) for a steel works, and taken up again,
  refunded: its iron node turned out to be a hand-mined deposit.
- Expanded Power Infrastructure is the active milestone; 42 Encased Industrial Beam, 3 Steel Beam, 62
  Modular Frame and 108 Wire went into it before the steward was told to leave it.
- About 23:54: the steel works' north row (in `specs/steel-works.mjs`): the coal miner and the first iron
  miner are Mk.2, the coal trunk Mk.3 with a Mk.3 lift, two more foundries, three Steel Pipe makers
  into a box at (-84.5, 2788): 60 pipes a minute.
  - Cost: 165 Concrete, about 160 Iron Plate, 40 Modular Frame, 20 Rotor, 20 Encased Industrial Beam,
    40 Steel Pipe, 4 bench-made Portable Miners, 95 Steel Beam, about 50 Cable; its Mk.2 belts came
    out of the old trunk's refund.
- After that, to 2026-12-15 00:02: the special orders' o5 and o6 make Stator in place of Stitched Iron
  Plate (24 Iron Plate for belts), and the sheet works' presses 3-6 make Wire, 120 a minute (two belts
  on Mk.2, one on Mk.3; about 4 Steel Beam and a few Reinforced Iron Plate).
- Parts lost to a fault in the steward, 23:56 to 00:01: Jeff's inventory was full, so what it took out
  of the boxes did not fit and was gone, an estimated 60 Smart Plating and 50 Versatile Framework. Not
  replaced from nothing; the cells make them again. The scripts now put back what does not fit.
- Moved from Jeff's inventory to the empty yard box at (-521, 2408): 901 Coal, 222 Iron Ore.
- 00:13: the second coal plant's east end (`specs/coal-plant-two.mjs`): four more generators, twelve in
  all, a Mk.1 miner on the second node at (-784, 1292), the trunk's corner moved 22 m east, two more
  pumps. All 18 coal generators at full load: 1,350 MW from coal.
  - Cost: 80 Reinforced Iron Plate, 40 Rotor for the generators; 20 Reinforced Iron Plate, 20 Rotor, 40
    Copper Sheet for the pumps; about 125 Cable, 165 Concrete, 130 Iron Plate, 60 Copper Sheet, 11
    Steel Beam beyond the old belts' refund, 1 Portable Miner.
- 00:13: the four box-fed Smart Plating cells, done with the elevator's share, changed orders: x -584
  and -572 Encased Industrial Beam, x -640 Motor, x -628 Steel Rotor. About 48 Iron Plate for belts.
- 00:17: the oil lookout (`specs/oil-lookout.mjs`), a closed room at (-470, -30), floor at 262, on the
  north plateau. 40 Concrete, 32 Iron Plate, 8 Silica (40 taken from the HUB's box).
- 00:20: 5,000 Quickwire put in the sink's box for coupons (about 85,000 points, two coupons); about 2,600 kept.
- 00:24:43: the elevator's phase 2 paid. Saved as `fxmas_151226-002455`, then sealed and sent through the
  elevator's own functions (SetSpaceElevatorState Seal, Send, StartSpaceElevatorUpgradeTimer 30).
  00:25:32: phase 3, tiers 5 and 6 open. 2 Versatile Framework already paid toward it.
- The three framework assemblers are on standby (turn them back on for phase 3).
- 00:26: Jeff's character moved from the HUB to the oil lookout (-470, -30, 263), where it stays.
- 00:27-00:30: the oil works' floor, manifolds, belts, boxes and two sinks (`specs/oil-works.mjs`) and the
  power line to it (six more poles in `specs/north-line.mjs`); 744 trees and plants cleared there.
  - Cost: 567 Concrete, 226 Iron Plate, 123 Copper Sheet, 64 Reinforced Iron Plate, 73 Cable, 52 Iron
    Rod, 36 Wire, 4 Steel Beam.
- 00:30: the steel works' north row makes Steel Beam in place of pipes (22 a minute), and the special
  orders' o5, o6 Encased Industrial Beam in place of Stator: five such cells now.
- 00:30 to 01:26, logged afterwards, so the costs are rough. The oil works' first site turned out to be the
  wrong field: it was taken down with its refund and built again on the lake shore at (530, -41)
  (`specs/oil-works.mjs`): one extractor, 8 refineries (80 Plastic and 80 Rubber a minute), 3 refineries
  and 4 generators on the residue, 1,000 MW.
- The power lines there: the north line's last poles and the east line t0-t9 (`specs/north-line.mjs`,
  `specs/east-line.mjs`). The oil control room, a closed room beside the works, where Jeff's character
  stood from then until 01:25.
- The concrete works at (654, 80) (`specs/concrete-works.mjs`) and the quartz outpost at (380, 1205)
  (`specs/quartz-outpost.mjs`, 5 of 8 floor cells still missing).
- East steel works (`specs/east-steel.mjs`), floor 96, x 1244-1340: 150 Steel Pipe a minute, half to the
  motor works. 350 Concrete, 2 miners, 5 foundries, 10 constructors.
- Motor works (`specs/motor-works.mjs`), floor 83, x 1244-1332: 7.5 Motor a minute. About 365 Concrete,
  8 assemblers.
- Wire works (`specs/wire-works.mjs`), floor 151.5, x 1528-1608: 480 Wire a minute. About 420 Concrete,
  1 miner, 8 smelters, 16 constructors.
- East frame works (`specs/east-frames.mjs`), floor 80, x 1152-1240: 10 Versatile Framework a minute.
  About 340 Concrete, 2 miners, 5 foundries, 5 constructors, 2 assemblers.
- Parts hall (`specs/parts-hall.mjs`), floor 83, x 1198-1282: 8 box-fed assemblers. About 455 Concrete.
- Iron works (`specs/iron-works.mjs`), floor 113, x 1308-1404: 120 Iron Rod and up to 80 Iron Plate a
  minute. About 420 Concrete, 1 miner, 8 smelters, 16 constructors.
- Cable works (`specs/cable-works.mjs`), floor 83, x 1188-1245: 120 Cable a minute. 70 Concrete, 4
  constructors. Out of use since 01:43 (the electronics row makes the Cable from a quarter of the wire).
- 01:18:00: Industrial Manufacturing launched (20 of 42 milestones).
- About 01:25: the basin control room (`specs/basin-control-room.mjs`) at (1316, -334, 84): 38 Concrete, 32
  Iron Plate, 10 Silica. Jeff's character moved there, its third move of the night; it stays there.
- Crash sites opened and looted from there: (1255, -349) free, (1115, -545) for 10 of Jeff's Copper Sheet.
- Hard drives read this stretch: Quickwire Cable, Electrode Circuit Board, Iron Alloy Ingot, Insulated
  Cable and, at 01:36, Caterium Circuit Board (over Heavy Flexible Frame, after a reroll). The sixth went
  into research at 01:37.
- Also used of Jeff's: 280 Iron Ingot pressed into rods.
- 01:32: 2 coupons spent on 500 Concrete.
- 01:33-01:36: the engine hall (`specs/engine-hall.mjs`), floor 134, x 660-740, y -106..6: 8 manufacturers
  (5 Modular Engine, 1 Adaptive Control Unit, 1 Computer, 1 Heavy Modular Frame). 700 Concrete, 80 Motor,
  160 Modular Frame, 400 Plastic, 400 Cable, 34 boxes (340 Iron Plate, 340 Iron Rod), 280 Iron Plate for
  the floor.
- 01:37: the electronics row (`specs/electronics.mjs`) at its east side: 2 Circuit Board (Caterium), 2
  Automated Wiring, 1 Insulated Cable. 280 Concrete, 40 Reinforced Iron Plate, 20 Rotor, 50 Cable, 15 boxes.
- 01:38: the parts row (`specs/parts-row.mjs`) at its south side: 3 Stator, 1 Motor, 2 Smart Plating. 315
  Concrete, 48 Reinforced Iron Plate, 24 Rotor, 60 Cable, 18 boxes.
- 01:38: the fuel works (`specs/fuel-works.mjs`) at (580, -120): an extractor on the normal node at (526,
  -89), 2 refineries, 4 generators, 1,000 MW; the resin goes into a sink. 95 Motor, 100 Encased Industrial
  Beam, 60 Steel Pipe, 160 Copper Sheet, 200 Rubber, 200 Quickwire, 245 Concrete.
- 01:39: the screw row (`specs/screw-row.mjs`) at the hall's west side: 120 Screws a minute. 100 Concrete, 3
  constructors, 6 boxes.
- 01:39:40 to about 01:41: half the grid was dark. The east line's wire t0-t1 ran through the new
  generators and was taken down, while one wire of the plant that was to replace it had never been laid.
  Laid, and the fuse reset. The runner now tells a wire that hangs from two ends that share a grid, and
  `verify` checks every wire.
- 01:39:25: the first 5 Modular Engines paid into the elevator.
- 01:45:02: Jetpack launched (21 of 42 milestones): 50 Motor, 1,000 Cable, 1,000 Iron Plate.
- 01:47:02: the first Adaptive Control Unit paid into the elevator.
- About 01:48: the sixth hard drive read, Caterium Computer (over Plastic AI Limiter); the computer maker in
  the engine hall runs it. No hard drives left.
- Plastic and Rubber beyond 3,000 go into the AWESOME Sink's box at (-565, 2318) from here on.
- 01:49-01:55: two coal outposts (`specs/coal-outpost.mjs`) on the basin's last free coal, (1388, -240) and
  (1281, -248): 360 Coal a minute into two boxes. 2 miners.
- 01:49-01:53: the beam works (`specs/beam-works.mjs`), floor 107, x 564-636, y -749..-709, with a row of 3
  Encased Industrial Beam makers on a shelf at 114 and 8 poles from the trunk line: 56 Steel Beam a minute.
  About 400 Concrete.
- 01:50-01:55: the east concrete works (`specs/concrete-east.mjs`), floor 160, x 1594-1662, y 46..110: 150
  Concrete a minute, its silica hauled in. About 280 Concrete, 6 assemblers.
- 01:54-01:57: the frame row (`specs/frame-row.mjs`), floor 137, x 740-812, y -122..-66: 2 Stitched Iron
  Plate, 4 Steeled Frame. 6 assemblers, about 290 Concrete.
- 10 Portable Miner pressed at the bench (20 Iron Plate, 40 Iron Rod).
- Also moved between boxes of Jeff's: 432 Screws, 8 Automated Wiring, 186 Iron Rod.
- 01:52-01:59: the pipe works (`specs/pipe-works.mjs`), floor 106, x 640-704, y -786..-738: 80 Steel Pipe a
  minute. 1 miner, 3 foundries, 6 constructors, 2 boxes, about 240 Concrete.
- 02:04: the second fuel works (`specs/fuel-north.mjs`) over the lake at (545, -180), on the normal node at
  (494, -47): 1,000 MW; the grid has 4,973 MW. 95 Motor, 100 Encased Industrial Beam, 60 Steel Pipe, about
  250 Copper Sheet, 200 Rubber, 200 Quickwire, 245 Concrete.
- 02:05-02:07: the control works (`specs/control-works.mjs`), floor 133, x 592-704, y -208..-142: a second
  Adaptive Control Unit maker, Modular Engine makers 6 and 7, 2 Automated Wiring, 1 Stator, 1 Circuit Board.
  490 Concrete, 30 Motor, 60 Modular Frame, 150 Plastic, 190 Cable, 32 Reinforced Iron Plate, 16 Rotor, 25
  boxes.
- The cable works is in use again from 02:08 (the hauler brings its wire).
- 02:09-02:10: the plate row (`specs/plate-row.mjs`), floor 133, x 592-640, y -264..-208: 4 Stitched Iron
  Plate, 22 Reinforced Iron Plate a minute. 210 Concrete, 32 Reinforced Iron Plate, 16 Rotor, 12 boxes.
- 02:11-02:15: the rod works (`specs/rod-works.mjs`), floor 97, x 672-768, y -934..-830, on the pure iron at
  (681, -810): 240 Iron Rod a minute, and 6 makers of Screws (240 a minute). 610 Concrete, 1 miner, 8
  smelters, 22 constructors, 14 boxes.
- Pressed at the bench: 51 Reinforced Iron Plate (306 Iron Plate, 612 Screws), 2 Portable Miner.
- Moved out of the Smart Plating line's boxes: 180 Iron Rod (into buildings), 400 Screws (to the Heavy
  Modular Frame maker).
- 02:16-02:18: the north works (`specs/north-works.mjs`) over the lake, x 510-590, y -324..-208: a second
  Heavy Modular Frame maker and a second Computer maker (standard recipe), 2 Circuit Board (standard), 4
  Stator; at 02:30 also 2 Copper Rotor and 1 Motor. 660 Concrete, 20 Motor, 40 Modular Frame, 100 Plastic,
  about 190 Cable, 72 Reinforced Iron Plate, 36 Rotor, 36 boxes.
- 02:17: two of the oil works' Plastic refineries switched to Rubber: 40 Plastic and 120 Rubber a minute. 02:21: a
  fifth generator there for the extra residue (15 Motor, 15 Encased Industrial Beam, 50 Rubber, 50
  Quickwire, 45 Concrete); the grid has 5,223 MW.
- 02:18: the rod works' north half switched to Iron Plate: 120 Iron Rod and 80 Iron Plate a minute. 02:23: a
  second row of 6 Screws makers there (200 Concrete, 12 boxes): 480 Screws a minute.
- 02:22: the beam works switched to Steel Pipe, 80 a minute, but for one maker of Steel Beam; the six Encased
  Industrial Beam makers paused (549 in stock).
- 02:26: the second wire works (`specs/wire-north.mjs`), floor 99, x 564-664, y -892..-828, on the pure copper
  at (561, -860): 480 Wire a minute. About 410 Concrete, 1 miner, 8 smelters, 16 constructors.
- 02:26: a second Insulated Cable maker in the electronics row, on standby since 02:29 to spare rubber; the
  cable works runs on wire instead.
- 02:27: fast belts on the Screws of both Heavy Modular Frame makers. Each takes 240 a minute and had a Mk.1
  belt, which carries 60, so they had run at a quarter of their speed.
- 02:27:36: Expanded Power Infrastructure launched (22 of 42 milestones). Logistics Mk.4 is next.
- The hauler now reads every box in a few calls and starts a round every 15 seconds instead of every 60.
- 02:32-02:33: the north frame row (`specs/frame-north.mjs`), floor 132, x 438-510, y -268..-212: 1 Stitched Iron
  Plate, 5 Steeled Frame. 315 Concrete, 48 Reinforced Iron Plate, 24 Rotor, 18 boxes.
- 02:37: the plating row (`specs/plating-row.mjs`), floor 132, x 438-486, y -212..-156: 2 Copper Rotor, 2 Smart
  Plating. About 210 Concrete, 32 Reinforced Iron Plate, 16 Rotor, 12 boxes.
- 02:42: the western coal (`specs/coal-west.mjs`): two Mk.2 miners with a box each on the pure nodes at (-1076, -524)
  and (-1136, -504), 480 Coal a minute, and nine poles from the north line's pole at (-530, 106). No ground height can be read
  there, so the poles stand at guessed heights; some may float or sit in the rock until somebody goes by.
  2 miners (4 Portable Miner from the bench, 20 Encased Industrial Beam, 40 Steel Pipe, 20 Modular Frame).
- 200 Rotors taken out of the second Smart Plating line's two idle assemblers, for the mill's foundries.
- From 02:45: the steel mill (`specs/steel-mill.mjs`), floor 97, x 754-836, y -940..-860, on the pure iron at
  (842, -864) and (835, -905): 10 foundries, 5 makers of Steel Beam (56 a minute), 5 of Steel Pipe (100 a minute).
  About 450 Concrete, 180 Iron Plate, 100 Modular Frame, 100 Rotor, 2 miners, 10 constructors, 4 boxes.
- The beam works' foundry line moved into the kit (`steelLine`), which the mill uses twice. Nothing changed in
  the beam works itself.
- 02:47: the hauler refills the Heavy Modular Frame and Adaptive Control Unit makers earlier; they had stood
  idle a quarter of the time with parts in stock.
- 02:49: the mill's south line makes the pipes and its north line the beams: pipes were what the frame makers
  stood idle for. The south line ran from 02:50, the whole mill from 02:53.
- 02:51: the framework row (`specs/framework-row.mjs`), floor 133, x 592-632, y -324..-268: 3 Versatile Framework
  makers (15 a minute). 175 Concrete, 70 Iron Plate, 24 Reinforced Iron Plate, 12 Rotor, 9 boxes.
- 02:53-02:58: the heavy works (`specs/heavy-works.mjs`), floor 139, x 730-794, y -194..-138: a third Adaptive
  Control Unit maker and two more of Heavy Modular Frame. 280 Concrete, 30 Motor, 60 Modular Frame, 150 Plastic,
  150 Cable, 15 boxes.
- 02:56: 50 Smart Plating taken out of the first factory's Smart Plating machine, where it had nowhere to go, for
  the engines; 120 Reinforced Iron Plate put into the second Smart Plating line's two machines.
- 02:57: the hauler serves frames to the Versatile Framework makers first. Five of the eight had stood idle with
  beams and no frames.
- 03:00: the steward also fetches from the framework row (80 had piled up there) and pays every minute.
- 03:01: four of the beam works' makers switched back to Steel Beam. The 435 Steel Ingot they held were pressed at
  the bench: 105 Steel Beam, and from those 33 Encased Industrial Beam (198 Concrete).
- 03:01: the bauxite outpost (`specs/bauxite-outpost.mjs`): a Mk.2 miner with a box on the pure node at (-593, 146),
  240 a minute.
- 03:02: the aluminium works (`specs/aluminium-works.mjs`), floor 137, x 504-624, y -404..-340: 3 refineries, 2 water
  pumps on the lake, 3 foundries, and a maker each of Aluminum Casing, Alclad Aluminum Sheet and Copper Ingot, ahead
  of the milestone that unlocks their recipes. 555 Concrete, 222 Iron Plate, 30 Motor, 30 Encased Industrial Beam,
  90 Steel Pipe, about 130 Copper Sheet, 30 Modular Frame, 34 Rotor, 19 boxes.
- 03:03: `verify` asks each machine for its ports, so it no longer reports ports past the game's list limit. East
  frames, rod works, plating row, electronics, beam works, special orders and frame works all pass.
- 03:04: the quartz outpost's last five floor cells laid.
- 03:04: Modular Engine paid in full (500). Engines, control units, Smart Plating and frameworks now pile up only to a
  limit in their boxes.
- 03:06: 5 coupons spent on 100 Encased Industrial Beam and 200 Steel Beam. 03:07: the logic works' floor and boxes
  (350 Concrete, 300 Iron Plate, 160 Iron Rod, 16 boxes). 03:08: the beam works' four makers back to Steel Pipe. 03:09:
  the rod works' third screw row (about 200 Concrete, 6 constructors, 12 boxes).
- 03:09: **phase 3 paid and the elevator sent** (saved before as `fxmas_151226-030924`). Tiers 7 and 8 open.
- 03:15: two of the oil works' Rubber refineries make Plastic (80 a minute of each now), and the north works' Computer
  maker takes the caterium recipe.
- 03:25: Bauxite Refinement launched; 03:56: Logistics Mk.4 launched.
- 03:18-10:51: **nothing built**: I stood still until Jeff's message. The game, the hauler and the steward ran on, so
  the boxes filled: 957 Computer, 3,229 Heavy Modular Frame, 2,935 Modular Frame, 5,756 Motor.
- 10:52: the aluminium works' recipes set; all three refineries run. FICSIT Blueprints Mk.2 paid and launched (10:53).
- 10:54: the caterium outpost (`specs/caterium-outpost.mjs`), floor 140.5, x 1121-1145, y -244..-180: a Mk.2 miner on
  the normal node at (1142, -170), 3 smelters, 4 Quickwire makers, 200 a minute. About 120 Concrete, 12 Encased
  Industrial Beam, 10 Modular Frame, 2 Portable Miner from the bench.
- 10:55: the logic works' four manufacturers: 3 Crystal Oscillator, 1 High-Speed Connector. 40 Motor, 80 Modular Frame,
  200 Plastic, 200 Cable.
- 10:55: Heavy Modular Frame and Computer makers rest at 400 and 200 in their boxes. Engines, control units, frameworks,
  boards, wiring and Smart Plating have higher limits. The basin's west pipe box (4,800 Steel Pipe) serves the hauler
  when every other pipe box is empty.
- 10:56: two stewards had been paying side by side since 10:52, each into its own log; the older one stopped. Nothing was
  paid twice.
- 11:01: the lake coal plant (`specs/coal-plant-lake.mjs`), floor 136.5, x 520-592, y -484..-404: 10 coal generators and
  4 pumps, 750 MW, its coal brought by the hauler. About 450 Concrete, 180 Iron Plate, 240 Reinforced Iron Plate, 140
  Rotor, 420 Cable, 250 Copper Sheet.
- 11:01:34-11:02:30: **a blackout of the whole main grid, my doing.** Relaying the outpost's belts 1 m higher, a script
  took down everything in the outpost's rectangle, and with it the east line's wire that crosses it. The wire is back,
  the fuse reset, and the outpost rebuilt; outpost, line and plant all pass `verify`.
- The entries from here to 12:00 were written at 12:30 from the specs and the stewards' logs. Costs given as "about"
  are from what was pulled for the build; where none is given, it was not noted.
- About 11:04: the crash site at (1572, -402) opened for 10 Heavy Modular Frame. The hard drive was rerolled once;
  Silicon High-Speed Connector taken over Recycled Rubber. The AWESOME Sink's belt made Mk.4 (7 Steel Beam).
- About 11:00-11:12: the systems works (about 700 Concrete, 280 Iron Plate, 30 boxes, 40 Motor, 80 Modular Frame, 200
  Plastic, 280 Cable), the silica works (150 Concrete, 120 Iron Plate, 60 Iron Rod), the unit works (975 Concrete, 930
  Iron Plate, 540 Iron Rod, 30 Motor, 60 Modular Frame, 150 Plastic, 90 Reinforced Iron Plate, 24 Rotor).
- Coupons: 4 on 800 Iron Rod, 8 on 200 High-Speed Connector, 3 on 100 AI Limiter. Surplus Heavy Modular Frames and
  Motors go to the sink from here on, about 2,000 in all by noon.
- 11:08: Control System Development launched. About 11:12: Jeff moved to the unit works at their request.
- 11:15-12:00, built and passed by `verify`: geysers (4 geothermal generators), west-oil (18 refineries, 8 generators, 6
  well heads), board-works (6 makers), summit-works, south-line (12 poles), caterium-east (3 miners), quickwire-works
  (600 a minute), nitrogen-works, unit-works-south, sheet-works-east (120 Copper Sheet a minute), quartz-east (3
  miners), aluminium-south. Built with nothing refused, `verify` not run: bauxite-plateau (2 miners).
- Geothermal research: 100 High-Speed Connector, 1,000 Quickwire, 50 Motor.
- Launched: Nuclear Power 11:23, Advanced Aluminum Production 11:38, Aeronautical Engineering 11:54.
- Coupons in that stretch, about 130: High-Speed Connector 300, Quickwire 2,500, Circuit Board 400, Plastic 2,800,
  Rubber 1,600, Aluminum Casing 800, Alclad 200, Supercomputer 150, Fused Modular Frame 50, Copper Sheet 600.
- 11:37-11:47: ten minutes lost to a build loop that waited for Computers that were not in stock.
- Jeff's loose ores and ingots (Coal 75, Petroleum Coke 166, Caterium Ore 91, Caterium Ingot 51, Steel Ingot 37, Iron
  Ingot 25, Copper Ore 11, Copper Ingot 165, Biomass 8, SAM 2, Quartz Crystal 2) moved to the yard box at (-521, 2408),
  because a full inventory stopped the steward's payment.
- 12:04: Leading-Edge Production launched. The western oil works gained a fifth fuel refinery and two generators, and
  eight of its refineries make Rubber (13 for twenty minutes): five Computer makers had stood idle for want of it. Two
  of the southern works' Plastic refineries make Rubber too.
- 12:07: the rocket works (`specs/rocket-works.mjs`), floor 107, x 942-1046, y 1159-1265: 4 makers of Thermal Propulsion
  Rocket, not yet fed, and 6 of Insulated Cable. About 900 Concrete, 390 Iron Plate, 390 Iron Rod, 40 Motor, 80 Modular
  Frame, 200 Plastic, 260 Cable, 48 Reinforced Iron Plate, 24 Rotor.
- 12:13: the mesa wire works (`specs/wire-mesa.mjs`), floor 165, x 1376-1472, y -28..44: a Mk.2 miner on the free pure
  copper node, 480 Wire a minute.
- 12:15: the rod works' Iron Plate makers turned to Iron Rod (240 a minute in all), and the iron works' ore also comes
  from the second mine's full box.
- 12:20: the nuclear works (`specs/nuclear-works.mjs`), floor 101 in the lake, x 460-592, y 908-1052, with a uranium mine
  in the cave at (380, 917, -48): 2 Nuclear Power Plants, 5 water pumps, a refinery, a blender, a manufacturer, 13 boxes.
  20 Supercomputer, 70 Heavy Modular Frame, 200 Alclad, 600 Cable, 100 Copper Sheet, 50 Rotor, 10 Computer, about 1,600
  Concrete. Its sulfur came from the outpost's box at (-1001, 933), all 2,400: `give_item` takes the biomass burner beside
  that box for the storage, so the hauler cannot draw on it, and `move_items` was used by hand.
- 12:23: seven more Circuit Board makers at the board works. 12:25: three Quartz Crystal makers on the summit.
- Coupons from 12:06: Rotor 100, Iron Rod 200, Supercomputer 100, Turbo Motor 50 (20 coupons), paid for by 300 Heavy
  Modular Frame, 34 Adaptive Control Unit, 28 Assembly Director System, 40 Radio Control Unit sent to the sink.
- The entries from 12:30 to the crash were written at 12:44, while the game was down.
- About 12:28: refineries set to 8 Rubber and 10 Plastic at the western oil works, 2 Plastic and 6 Rubber at the
  southern one: with more on Rubber, Plastic fell.
- 12:30: two Supercomputer makers at the rocket works. The Director makers stop whenever Supercomputers run out.
- 12:32: the western heavy works (`specs/heavy-west.mjs`), floor 136, x 398-494, y -127..-23: 2 Heavy Modular Frame, 4
  Encased Industrial Beam, 9 Screw makers. About 1,000 Concrete, 270 Iron Plate, 270 Iron Rod, 20 Motor, 40 Modular
  Frame, 100 Plastic, 16 Rotor. `verify` passed.
- 12:33: the iron works' north row turned from Iron Plate to Iron Rod. 50 Supercomputer bought, 8 coupons.
- 12:33: the first Uranium Fuel Rod. The two plants were not yet seen giving power.
- 12:34:35: Particle Enrichment launched, 50 Turbo Motor of it bought. 32 of 42 milestones.
- 12:35: the eastern Quickwire works (`specs/quickwire-east.mjs`), floor 104, with a mine at (903.8, 807.1): 400
  Quickwire a minute. `verify` passed. Its cost was not noted.
- 12:36: 20 Radio Control Unit sold. The steward pays the elevator only, so that milestones do not take the Encased
  Beams, Heavy Modular Frames and Computers the Directors need.
- 12:36:52: **the game crashed, and the cause is the mod.** The log ends "Consumed 67108864 lock free links; there are no
  more". The mod started a thread for every request, and each thread keeps 64 of the engine's links for good; at about
  20 requests a second since 22:04 that uses them up. The last autosave is from 12:36:29, so 23 seconds of play are lost.
  The floor and boxes of the pasta works (`specs/pasta-works.mjs`) were going down at the time.
- 12:41: mod 1.15.2 (0cf2b2a) installed: 8 lasting threads serve all requests. 1.14.0 is kept in
  `D:\SatisfactoryModding\builds\SatisfactoryMCP-1.14.0-installed`. It builds; it has not run in the game.
- 14:51: the game is back (1.2.5.3, build 588266: it updated itself at 13:07). Its C++ headers differ from the last
  build's in nothing but include lines, and the world data extracted again has the same nodes and buildings, so the mod and the
  coordinates hold. Mod 1.15.2 runs. A copy of the 12:36 autosave lies in `D:\SatisfactoryModding\save-backups`.
- 14:56-15:03: 32 Radio Control Unit, 35 Assembly Director System and 500 Versatile Framework to the sink, for 17
  coupons: 50 Turbo Motor (8), 50 Pressure Conversion Cube (8), 500 Copper Powder (1).
- 14:59: Modular Engine makers rest at 85 a box (632 made, the rockets take 625) and Insulated Cable at 60, for their
  Rubber.
- 15:00: the pasta works' floor, boxes and first Particle Accelerator; the second at 15:12, the third at 15:15. About 640
  Concrete, 520 Iron Plate, 30 Turbo Motor, 30 Supercomputer, 75 Fused Modular Frame, 150 Cooling System, 1,500 Quickwire. The
  first two Nuclear Pasta went to the elevator by 15:15.
- 15:03: the computer works (`specs/computer-works.mjs`), floor 104, x 1203-1290, y 1105-1213: 4 Computer, 7 Circuit
  Board. About 680 Concrete, 700 Iron Plate, 430 Iron Rod, 40 Motor, 80 Modular Frame, 200 Plastic. `verify` passed.
- 15:12: the canyon oil works (`specs/oil-canyon.mjs`), floor 16, x 1664-1762, y -898..-775: 3 extractors, 12 refineries, 4
  fuel generators, four power towers from the cable works. About 600 Concrete, 225 Motor, 240 Encased Industrial Beam, 360
  Steel Pipe, 600 Copper Sheet, 200 Rubber, 200 Quickwire, 80 Steel Beam. `verify` passed. The second and third tower stand at
  guessed heights (30 and 10).
- 15:14: with that Plastic, the western oil works went to 10 Rubber and 8 Plastic. Circuit Boards rest at 40 a box.
- 15:17: eight Silica makers and a second High-Speed Connector maker at the computer works; the quartz miners' boxes
  were full and the Silica makers short. The concrete works' Silica is served first.
- 15:22: the northern Quickwire works (`specs/quickwire-north.mjs`), floor 104, x 1212-1316, y 978-1050: up to 600
  Quickwire a minute. About 600 Concrete, 250 Iron Plate. `verify` passed.
- 15:24: Adaptive Control Unit makers rest at 20 a box (`most`), so that their Computers go to the Supercomputers.
- 15:28: a Mk.3 miner on the pure caterium node of the eastern mine, 720 ore a minute with its neighbours: 5
  Supercomputer, 10 Fused Modular Frame, 3 Turbo Motor (taken back out of a rocket maker), 50 Steel Pipe. `verify` passed.
- 15:30: ten makers of the east steel works turned from Steel Pipe to Steel Beam. Wrong for five of them: their box also
  feeds the east motor works by belt. Those five went back to Steel Pipe at 15:47. That works stood still for want of
  Wire with its belts full of pipes, so no beam got in; 18 beams were moved out of the box by hand.
- 15:32: two far caterium mines (`specs/caterium-far.mjs`), at (1038.5, -948.5) and (1096.2, 1558), each with a pair of
  power towers. `verify` passed.
- 15:36: two Supercomputer makers and a third High-Speed Connector maker at the computer works. 400 Concrete, 300 Iron
  Plate, 30 Motor, 60 Modular Frame, 150 Plastic, 200 Cable at most. `verify` passed.
- 15:47: the east frame works (`specs/east-frames.mjs`) has a box for the beams its frameworks leave. Its five beam
  makers had stood full since the frameworks ran out of Modular Frames.
- 15:50: the third aluminium works (`specs/aluminium-third.mjs`), floor 100 on the meadow south of the lake, x 590-682,
  y 1196-1260: 180 Aluminum Ingot a minute, with one pump of its own beside the southern works' two. About 450 Concrete,
  30 Motor, 30 Encased Industrial Beam, 90 Steel Pipe, 120 Copper Sheet, 40 Rotor (out of the idle east motor works).
  `verify` passed. Its first 800 Coal came from the yard box at (-521, 2408).
- 15:50: four more Adaptive Control Unit makers at the southern unit works. About 360 Concrete, 40 Motor, 80 Modular
  Frame, 200 Plastic. `verify` passed.
- 15:53: at the nitrogen works, two more Cooling System blenders on three more satellites, three Alclad and two Heat Sink
  makers. About 400 Concrete, 40 Motor, 20 Computer, 20 Heavy Modular Frame, 130 Aluminum Casing, 30 Steel Beam, 20 Rotor.
  `verify` passed.
- 15:54: 11 Assembly Director System sold; 50 Turbo Motor bought, 8 coupons.
- 15:54: two coal mines on the plateau (`specs/coal-plateau.mjs`), 240 a minute, for the aluminium works.
- 15:54: the 500th Magnetic Field Generator. Its four makers on the summit turned to Assembly Director System.
- 15:58: the connector works (`specs/connector-works.mjs`), floor 107 north of the nitrogen well, x 831-935, y 920-976: 5
  High-Speed Connector makers. A maker gives 3 a minute, not the 7.5 planned with before. About 450 Concrete, 50 Motor,
  100 Modular Frame, 250 Plastic, 250 Cable. `verify` passed.
- 16:01: the northern board works (`specs/board-north.mjs`), floor 104, x 1188-1284, y 919-967: 7 Circuit Board makers.
  About 360 Concrete, 28 Rotor, 56 Reinforced Iron Plate. `verify` passed. Automated Wiring rests at 80 a box, for its Wire.
- 16:05: the two Circuit Board makers at the northern works turned to the caterium recipe.
- 16:08: a third Fused Modular Frame blender at the nitrogen works. About 40 Concrete, 20 Motor, 10 Computer, 10 Heavy
  Modular Frame, 50 Aluminum Casing. `verify` passed. High-Speed Connector rests at 12 a box, Circuit Board at 20, Cooling
  System at 80, AI Limiter at 40.
- 16:10: three Uranium Fuel Rods moved from the first nuclear plant to the second, which had none. The hauler now counts
  what a plant holds.
- 16:16: two Turbo Motor makers at the connector works. About 260 Concrete, 20 Motor, 40 Modular Frame, 100 Plastic, 100
  Cable. `verify` passed. Radio Control Units go to them and are no longer sold.
- 16:09 to 16:36: 26 Thermal Propulsion Rockets sold; 50 Turbo Motor bought at 16:30, 8 coupons.
- 16:32: the southern sheet works (`specs/sheet-works-south.mjs`), floor 129, x 628-732, y 774-846: 8 smelters and 16
  Copper Sheet makers, 120 sheets a minute, with Mk.2 miners at (580.3, 823) and (1081.2, 1522.8). About 600 Concrete, 250
  Iron Plate, 60 Reinforced Iron Plate, 200 Cable, 4 Portable Miner from the bench. `verify` passed.
- 16:33: 165 Copper Ingot moved from the yard box at (-521, 2408) to the Alclad makers.
- 16:35: the steward, restarted, found the Director boxes on the summit it did not know: 96 Assembly Director System went
  to the elevator at once.
- 16:40: a trading script sells Rockets, then Directors, and buys Copper Powder (500 a coupon), one pack of Pressure
  Conversion Cubes and Turbo Motors. 7 powder packs by 16:42.
- 16:45: Sulfur for the nuclear works, 2,400 from the outpost's box at (-1001, 933); from now on the hauler brings it.
- 16:47: the southern screw works (`specs/screw-south.mjs`), floor 129, x 624-752, y 858-906: 12 Screw makers. About 500
  Concrete, 400 Iron Plate, 24 Reinforced Iron Plate, 100 Cable. `verify` passed.
- 16:49: two more Heat Sink makers at the nitrogen works. `verify` passed.
- 16:50: the finished Geothermal Generator research claimed.
- 16:52: four Power Storages (`specs/power-storage.mjs`) at (768-796, 790), 400 MWh, for the accelerators' swings: 20
  Encased Industrial Beam, 40 Modular Frame, 400 Wire. `verify` passed; charging at 400 MW.
- 16:56: Logistics Mk.5 paid (200 Alclad Aluminum Sheet, 400 Encased Industrial Beam, 600 Reinforced Iron Plate; 200 of
  the beams bought, 6 coupons). Hazmat Suit waits: no Mycelia for its 50 Gas Filters, and the shop does not sell them yet.
- 16:58: the 500th Assembly Director System. From here Directors are sold and every Rocket goes to the elevator.
- 16:59: the southern silica works (`specs/silica-south.mjs`), floor 121, x 782-846, y 850-898: 6 Silica makers, 225 a
  minute. `verify` passed.
- 17:02: Pipeline Engineering Mk.2 paid (50 Heavy Modular Frame, 1,000 Plastic, 1,000 Rubber; 4 coupons of the Plastic).
- 17:04: 70 Adaptive Control Units sold; 17:07: 50 Pressure Conversion Cubes, 8 coupons.
- 17:10: copper for the Alclad makers (`specs/copper-ingots.mjs`): a Mk.2 miner on the impure node (-716.7, 1065.1) and two
  smelters at the nitrogen works. `verify` passed.
- 17:14: the SAM works (`specs/sam-works.mjs`): Mk.2 miners on the pure node (1629, 654.1) and the normal one in the cave
  at (154.6, -8), three power towers, and 4 makers of Reanimated SAM at (790-820, 914). `verify` passed. Jeff's own
  Reanimated SAM is untouched.
- 17:16: a nuclear plant ran dry: the hauler gave the first plant two rods before the second got one. One spare rod a plant
  now. The Power Storages carried the grid meanwhile.
- 17:20: Cable makers rest at 60 a box: there were 14,000 Cable in store and the Stators had no Wire.
- 17:21: two Radio Control Unit makers, and at 17:25 two SAM Fluctuator makers, at the connector works, its floor now to
  x 1055. About 380 Concrete, 80 Motor, 160 Modular Frame, 200 Plastic, 240 Cable. `verify` passed.
- 17:23: the hollow concrete works (`specs/concrete-hollow.mjs`), floor 106, x 1140-1188, y -94 to -38: a Mk.2 miner on the
  pure limestone node (1200.8, -99.6) and 4 Fine Concrete makers, 200 a minute. `verify` passed.
- 17:24: 1,000 Versatile Framework sold.
- 17:25: 50 Turbo Motors bought (8 coupons); 17:27: the connector works' own Turbo Motor makers stopped, that was enough.
- 17:28: the hauler serves the Radio Control Unit makers ahead of the Adaptive Control Units.
- 17:34: Computer makers' boxes filled for a whole round of the hauler (2.4 minutes): 60 Circuit Board, 300 Quickwire, 120
  Rubber. At 17:36 three idle Adaptive Control Unit makers of the southern unit works became Computer makers.
- 17:35: the rocket makers' supply stopped, what they held was enough for the last Rockets.
- 17:38: a second Uranium Fuel Rod maker at the nuclear works (one plant was dry again): 10 Motor, 20 Modular Frame, 50
  Plastic, 35 Concrete. `verify` passed.
- 17:39: a third SAM mine on the pure node on the pillar (-483.8, 1289.4), three power towers, and two more Reanimated SAM
  makers: 106 Concrete, 62 Steel Beam, 10 Encased Industrial Beam, 10 Modular Frame. `verify` passed.
- 17:43: the three Aluminum Scrap belts are Mk.4: the refineries make 360 a minute and Mk.3 carries 270.
- 17:45: the east frame works makes Steel Pipe in place of Steel Beam (100 a minute) and all Versatile Framework makers
  stand still: frames had run out for want of pipes.
- 17:48: **phase 4 paid**; saved as `fxmas_151226-174905`, the elevator sent at 17:49. Phase 5 and tier 9 open. Matter
  Conversion chosen.
- 17:52: 1,171 Versatile Framework and 280 Modular Engine sold. Audit step 19 published.
- 17:57-18:02: for tier 9's price, three makers of Adaptive Control Unit now make Supercomputers, three Turbo Motors
  and three Crystal Oscillators; three Director makers make AI Limiters. Directors, Control Units, Automated Wiring and
  Modular Engines stand still. 540 Smart Plating and 6 Rockets sold.
- 18:04: **Matter Conversion launched.** 10 coupons: 200 Time Crystal, 200 Ficsite Trigon. Quantum Encoding chosen.
- 18:07: the five engine makers make Radio Control Units.
- 18:08: two bauxite mines in the east (30 Concrete, 60 Wire, 62 Steel Beam, 20 Encased Beam, 20 Modular Frame, 40 Pipe,
  4 Portable Miner). 18:09: the basin's pipe line on Mk.2 belts (26 Reinforced Plate).
- 18:13: shore works, four foundries of Aluminum Ingot and four presses of Casing (about 390 Concrete, 350 Iron Plate,
  40 Modular Frame, 40 Rotor, 68 Reinforced Plate). 18:14: the western accelerator makes Diamonds.
- 18:20: Production Amplifier researched (1 Somersloop, 100 SAM Fluctuator, 50 Circuit Board). Four Somersloops went into
  the first Turbo Motor maker of the connector works: twice the motors for the same parts. One is left.
- 18:21: both wire works (the meadow's and the mesa's) press Copper Powder instead of Wire, 80 a minute together; Wire stood at
  13,900 and rose by 500 a minute. 18:24: the iron works makes Iron Plate (160 a minute) instead of Iron Rod; 2,000 rods
  moved between its boxes to make room.
- 18:28: upper quickwire works, a second storey over the northern one (about 700 Concrete, 700 Iron Plate, 130
  Reinforced Plate, 300 Cable, 130 Steel Beam). Two presses and a box came out turned; placed again with spawn, paid for.
- 18:30: the first Converter (Ficsite Ingot) and three Ficsite Trigon makers at the matter works (50 Radio Control Unit,
  100 SAM Fluctuator, 25 Cooling System, 10 Fused Modular Frame, about 400 Concrete, 300 Iron Plate). `verify` passed.
- 18:33: two upper storeys of Copper Powder presses (about 1,170 Concrete, 800 Iron Plate, 65 Reinforced Plate). 18:34 and
  18:37: Mk.3 miners on the copper nodes of both powder works (10 Supercomputer, 6 Turbo Motor, 20 Fused Modular Frame, 100
  Steel Pipe, 6 Portable Miner). `verify` passed.
- 18:39: Jeff's blue power slug made into a Power Shard and used. 18:40: the feed belts of 15 retooled machines laid again;
  nine makers that stood idle beside full boxes came alive. 18:47: the four Somersloops and the shard moved to the first
  Supercomputer maker of the connector works.
- 18:50: floors for two more nuclear plants and for the quantum works (about 1,770 Concrete, 710 Iron Plate). 18:52: the
  Diamonds accelerator on a Mk.5 belt (30 a minute).
- 18:58: fourth aluminium line (ingots only), `verify` passed. 19:00: two more Crystal Oscillator makers and three of
  Quartz Crystal. 19:01: the third pasta accelerator taken down, its parts kept for the quantum works.
- 19:02: **Quantum Encoding launched.** Payments paused so that parts go into the quantum works first.
- 19:04: the first Quantum Encoder (20 Turbo Motor, 20 Supercomputer, 50 Cooling System, 50 Time Crystal, 100 Trigon).
  19:06: an accelerator for Dark Matter Crystal (10 Turbo Motor, 10 Supercomputer, 25 Fused, 50 Cooling System, 500
  Quickwire). 19:18: the Converter for Dark Matter Residue (50 Radio Control Unit, 100 SAM Fluctuator, 25 Cooling System,
  10 Fused).
- 19:10: **two more nuclear plants** with their own cell blender and four water pumps (20 Supercomputer, 60 Heavy Modular
  Frame, 200 Alclad, 400 Cable, 500 Concrete, 80 Copper Sheet, 40 Reinforced Plate, 40 Rotor, 20 Motor, 10 Computer, 50
  Casing). One pump stands further out: the lake is too shallow west of x 360. `verify` passed.
- 19:13: Automated Wiring left over from the last product blocked the belts of three Crystal Oscillator, three
  Supercomputer and two Turbo Motor makers; 108 moved to the wiring store, belts laid again, all run.
- 19:16: Mk.3 miners at both coal outposts by the steel works, +360 coal a minute (10 Supercomputer, 6 Turbo Motor, 20
  Fused, 100 Steel Pipe, 6 Portable Miner). `verify` passed. Coal for Diamonds goes earlier in the hauler's round.
- 19:22: fifth aluminium line south of the fourth, on two lake pumps (about 800 Concrete, 450 Iron Plate, 30 Motor, 30
  Modular Frame, 30 Rotor, 36 Encased Beam, 250 Copper Sheet, 120 Steel Pipe). `verify` passed.
- 19:23: first Dark Matter Crystals (33 in the box).
- 19:27: **power short.** All four nuclear plants were out of rods: the sulfur miner at (-1014, 916) runs on its own biomass
  burner, which was empty, and its fuse had blown. 120 of Jeff's Solid Biofuel put into the burner's box, fuse reset; 21 big
  machines on standby until 19:39, batteries never below 166 of 400 MWh. The plants run again since 19:37.
- 19:40: the Converter for Excited Photonic Matter (50 Radio Control Unit, 100 SAM Fluctuator, 25 Cooling System, 10
  Fused): the quantum works is complete and makes Superposition Oscillators. `verify` passed.
- 19:37: sold for coupons: 140 Supercomputer, 600 Motor, 150 Heavy Modular Frame, 1,600 Encased Industrial Beam, 500 SAM
  Fluctuator. Ten coupons buy ten Power Shards, the price of the research for making them.
- 19:41: a Mk.3 miner on the eastern sheet works' copper node, 480 ore a minute (5 Supercomputer, 3 Turbo Motor, 10 Fused,
  50 Steel Pipe, 3 Portable Miner). 19:42: the Converter for Time Crystals (50 Radio Control Unit, 100 SAM Fluctuator, 25
  Cooling System, 10 Fused). The photonic pipe had been laid before its Converter stood and was not joined: laid again.
- 19:42: a third storey of Copper Powder presses, over the meadow's two (about 600 Concrete, 490 Iron Plate, 40 Reinforced
  Plate, 190 Cable, 110 Wire, 120 Iron Rod). `verify` passed.
- 19:43: 30 more Supercomputers sold; 8 coupons: 50 Pressure Conversion Cubes. **Nuclear Pasta runs since 19:44**, its
  accelerator with the four Somersloops from the Supercomputer maker. The Power Shard went into a nuclear plant.
- 19:45: a Mk.3 miner on the sulfur node under the summit works, 240 a minute (5 Supercomputer, 3 Turbo Motor, 10 Fused).
  `verify` passed.
- 19:46: the cube maker (an assembler and four boxes). 19:47: second Diamonds accelerator; the grid ran short for a few
  minutes while it started. 19:49: Mk.3 miners on the western coal and the quartz nodes (each 5 Supercomputer, 3 Turbo
  Motor, 10 Fused). 19:53: the northern nuclear works, four more plants with a fuel chain of their own (40 Supercomputer,
  100 Heavy Modular Frame, 400 Alclad, 800 Cable, 1,000 Concrete and the chain). 19:54: the uranium miner is a Mk.3.
- 19:57: the encoder for Neural-Quantum Processors (20 Turbo Motor, 20 Supercomputer, 50 Cooling System, 50 Time Crystal,
  100 Trigon). 20:07: Jeff's spare Somersloop in the casing maker at (595,-372).
- 20:08: two more storeys of Silica makers. 20:11: the hauler asked for 111,748 overlapping entries for its 1,350 boxes; with
  each box once, its round fell from about 4 minutes to 8 seconds.
- 20:13: the drive works over the rocket works (about 60 Motor, 120 Modular Frame, 300 Plastic, 300 Cable). 20:16: a second
  accelerator for Dark Matter Crystals, as the encoders stall when nothing drinks their residue (10 Turbo Motor, 10
  Supercomputer, 25 Fused, 50 Cooling System, 500 Quickwire). 20:17: a third acid refinery for the reactors.
- 20:19: a Mk.3 miner on the far copper (5 Supercomputer, 3 Turbo Motor, 10 Fused, 60 Steel Beam). 20:21: two more powder
  storeys. 20:24: an upper storey on the northern wire works. All five verified.
- 20:26: **Jeff's character was found dead of radiation**: 104 Uranium had been left in their hands after it was carried at
  19:47. They respawned at the HUB with everything they carried. 20:28: the Hoverpack milestone (100 Alclad, 100 Heavy
  Modular Frame, 100 Computer, 250 Motor); a Jetpack and a Hoverpack made at the bench.
- 20:30-20:33: with Jeff's yes, the character collected 20 Somersloops, 20 purple slugs (100 Power Shards) and 4 hard drives.
  20:34-20:43: shards at the reactors: plants, pumps, blenders and the northern acid refinery at 150%, rod makers at 200%;
  their water pipes are Mk.2. The grid's ceiling rose from 27 to 39 GW.
- 20:35: Somersloops: 2 in the cube maker, 4 each in two Turbo Motor and two Radio Control Unit makers, 2 in the first motor
  maker. Nuclear Pasta at 200%.
- 20:38: 24 plain Cable makers paused: they took 800 Wire a minute with 5,000 Cable in store.
- 20:37: Compacted Coal researched (1 Hard Drive). 20:43: the fuel bench beside the western oil works, for the jetpack's
  fuel; its ten generators are paused while it fills.
- 20:46: until the milestone is paid, Automated Wiring, Modular Engines, Rockets and the undoubled Turbo Motor and Radio
  Control Unit makers are paused, so that Stators, Motors and casing go to the doubled ones.
- 20:48-20:51: a second tour with the character: 28 Somersloops, 38 purple slugs. 20:50: Turbofuel from the fuel bench.
  20:53: shards and Somersloops into the Copper Powder presses.
- 20:55: Smokeless Powder researched, and a refinery for it; Expanded Toolbelt. 20:56: Inflated Pocket Dimension.
- 21:04: The Rifle researched (50 Smokeless Powder, 100 Motor, 200 Rubber); a Rifle and 345 rounds crafted. 21:05: the Manual
  Depot Uploader, which Jeff had pinned (3 Mercer Sphere, 17 Computer, 29 SAM Fluctuator).
- 21:08: **Spatial Energy Regulation launched.** Peak Efficiency is the active milestone.
- 21:08: 37 Somersloops in the Copper Powder presses: one press of each smelter doubled, its twin on standby.
- 21:20: Power Augmenter researched (1 Somersloop, 100 SAM Fluctuator, 50 Computer); Cloudy Diamonds from a hard drive.
  21:22: limestone to the second Diamonds accelerator, which makes Cloudy Diamonds.
- 21:23: the Sculptor blender (10 Computer, 10 Heavy Modular Frame, 20 Motor, 50 Casing, 20 Copper Sheet). 21:23: an Alien
  Power Augmenter by the matter works (10 Somersloops, 50 SAM Fluctuator, 100 Cable, 50 Encased Industrial Beam, 25
  Motor, 10 Computer): the grid's ceiling rose from 39 to 44 GW. 21:24: a second Nuclear Pasta accelerator (10 Turbo Motor, 10 Supercomputer, 25
  Fused, 50 Cooling System, 500 Quickwire).
- 21:25: the two Control Rod makers at 200% and 250%, one doubled, as the reactors were running out of rods.
- 21:35: the fuel rods: eight Somersloops from two Radio Control Unit makers into one rod maker of each chain. All eight
  plants at 200% and twelve of their pumps at 250% (32 Power Shards): the ceiling rose from 39 to 55 GW.
- 21:39: the third Quantum Encoder (20 Turbo Motor, 20 Supercomputer, 50 Cooling System, 50 Time Crystal, 100 Trigon): AI
  Expansion Servers since 21:42, so every part of the last phase is made.
- 21:44: the second Nuclear Pasta accelerator doubled and at 200%, with the last doubled Radio Control Unit maker's
  Somersloops.
- 21:44: the in-game planner shows one task: its name in the private notes, its building on the game's to-do list.
- 21:51: the encoders' residue pipe is emptied on a timer (the pipe's own Flush), as the crystal makers had no Diamonds to
  use it with. 21:52: the casing and heat sink makers rest; the Alclad makers at 200% (10 Power Shards).
- 21:55: two more pumps for the northern reactors (40 Copper Sheet, 20 Reinforced Iron Plate, 20 Rotor, a few pipes).
- 21:57: the third Nuclear Pasta accelerator (10 Turbo Motor, 10 Supercomputer, 25 Fused, 50 Cooling System, 500
  Quickwire, 241 Concrete, 136 Iron Plate); the cube maker at 200%.
- 21:59: hard drive: Molded Steel Pipe and OC Supercomputer rerolled to Inflated Pocket Dimension and Recycled Rubber;
  Inflated Pocket Dimension taken. The Turbo Motor maker's four Somersloops to the Diamonds accelerator.
- 22:00: Limestone to the Cloudy Diamonds. 22:03: the pure copper miners at 162% and the smelters at 150% to 200% (72 Power
  Shards), with Mk.4 and Mk.5 belts. 22:05: the third pasta accelerator doubled and at 200%. 22:06: Power Shards on the
  Magnetic Field Generator and Adaptive Control Unit makers.
- 22:13: the cubes go round the pasta accelerators by what each holds.
- 22:14: all eight reactors at 250% (8 Power Shards), the two undoubled rod makers resting: the ceiling rose to 60 to 66 GW.
- 22:20: with Diamonds enough, the timed Flush starved the crystal makers: it now runs only when an encoder is stuck. The
  residue Converter woken; the photonic Converter at 200% (2 Power Shards). Crystals went from 28 to 134 in ten minutes.
- 22:23: Peak Efficiency bought. Monorail next, as it takes no Fused Frames.
- 22:25: the fourth pasta accelerator (10 Turbo Motor, 10 Supercomputer, 25 Fused, 50 Cooling System, 500 Quickwire, 241
  Concrete, 136 Iron Plate, 31 Iron Rod, a few Wire, Beams and Cable), with four Somersloops from two motor makers.
- 22:28: four at 200% drew 7 GW more than the grid makes, so all four run at 150%: 6 a minute, what three made at 200%.
- 22:33: the rod makers' boxes are filled sooner, as they stood idle a third of the time waiting for cells.
- 22:37: the fuel bench fed again (200 Coal, 200 Sulfur, 146 canisters), for the Rocket Fuel research.
- 22:41: the hauler reads the boxes in about 30 calls instead of 1,809 a round: the PC had run out of local ports and it
  stopped for two minutes.
- 22:46: a second Power Augmenter (10 Somersloops, 50 SAM Fluctuator, 101 Cable, 50 Encased Industrial Beam, 25 Motor,
  10 Computer): the ceiling rose from 66 to 72 GW. The Somersloops came from three resting casing makers, the Stator
  maker, two motor makers and the Time Crystal Converter, which rests with 688 in store. The pasta accelerators at 175%.
- 22:51: two Hard Drives from the crash sites (303, 2669) and (460, 1419); the character was moved there and put back where
  it stood. Rocket Fuel researched (1 Hard Drive, 10 Empty Fluid Tank, 100 Packaged Turbofuel).
- 22:55: the jet fuel works north of the nitrogen works (20 Computer, 20 Heavy Modular Frame, 50 Motor, 100 Casing, 60 Steel
  Beam, 30 Steel Pipe, 10 Encased Industrial Beam, 30 Rubber, 30 Plastic, 64 Copper Sheet, 210 Concrete, 84 Iron Plate).
  213 Rocket Fuel packed by 23:01; 310 Empty Fluid Tanks and 1 Iron Plate a cycle of Nitric Acid.
- 22:54: the milestone rests and the steward pays only the elevator, as Monorail took every Steel Beam.
- 23:01: Ionized Fuel researched (1 Hard Drive, 100 Power Shard, 200 Packaged Rocket Fuel). The shards came out of makers
  that stand idle (Stators, Radio Control Units, Alclad, Control Rods, the fuel bench) and four copper smelters.
- 23:07: 62 Packaged Ionized Fuel (8 Power Shards, 62 Empty Fluid Tanks) in Jeff's bag and selected on the Jetpack.
- 23:08-23:12: makers whose parts are in store for the last payments rest (Radio Control Units, Motors, Caterium Circuit
  Boards and Computers, High-Speed Connectors, Directors, Cooling Systems and their feeders); the AI Expansion Servers are
  paid in full. The shards and Somersloops of the resting Magnetic Field Generator, Adaptive Control Unit and Control Rod
  makers came out; the Pressure Conversion Cube maker runs at 250%.
- 23:10-23:21: the four pasta accelerators at 250% emptied the batteries from 240 to 103 in four minutes, so they run at
  225%, a quarter of a cycle apart: 9 Nuclear Pasta a minute on a steady 46 GW.
- 23:25: the Superposition Oscillator encoder, the photonic converter and the Crystal Oscillator makers rest; 54
  oscillators are in store for the last Warp Drives.
- 23:30: the Biochemical Sculptors are paid in full; 23:44 the Ballistic Warp Drives. The last 80 Dark Matter Crystals came
  from the boxes of the resting Singularity Cell and oscillator makers, as their own maker had run out of residue.
- 23:38:33: Monorail Train Technology launched (40 of 42 milestones). The Heavy Modular Frame and Encased Industrial Beam
  makers rest since 23:29, which gave it 130 to 160 Steel Beam a minute; 603 Heavy Modular Frames are in store.
- 23:29-23:45: parts for Blueprints Mk.3 start: eight casing makers awake again, two Fused Modular Frame blenders doubled
  with the Somersloops and shards of the Sculptor blender, and the Time Crystal converter awake.
- 23:54: the parts phase 5 left over went to the AWESOME Sink: 76 Biochemical Sculptor, 25 Thermal Propulsion Rocket, 10 AI
  Expansion Server, 1 Ballistic Warp Drive, about 50 million points, 17 FICSIT Coupons. 6 of them bought 200 Fabric. The shop
  sells no Gas Filters before its own unlock, so 75 were bench-made (150 Fabric, 300 Coal, 150 Iron Plate).
- 23:55:43: Hazmat Suit launched (41 of 42 milestones). Jeff wears the suit (50 Rubber, 50 Plastic, 50 Alclad Aluminum
  Sheet, 50 Fabric) and carries 25 Iodine-Infused Filters (25 Gas Filter, 200 Quickwire, 25 Aluminum Casing).
- 23:56-23:57: MAM research from stock: Smart Splitter, Programmable Splitter, Radar Technology, The Explorer, Material
  Resonance Screening, Experimental Power Generation, Nutritional Processor.
- 00:02-00:15: more MAM research from stock: Priority Power Switch, Power Poles Mk.3, Upgraded Power Connectors, Stun
  Rebar, Explosive Resonance Application. Bench-made: 400 Black Powder (200 Coal, 200 Sulfur), 200 Nobelisk (with 400 Steel
  Pipe; 100 went into research, 100 to Jeff), an Object Scanner.
- 00:10:01: **phase 5 paid**; saved as `fxmas_161226-001003`, the elevator sent at 00:10:09. The game's target is now
  "Launch", which costs nothing: the launch at the elevator's console plays the ending and is left for Jeff.
- 00:10-00:12: the pasta, cube and powder makers rest, and their 28 shards and Somersloops went to the Fused Modular
  Frame blenders, the Neural-Quantum Processor encoder and the Time Crystal converter for Blueprints Mk.3. The ordinary
  parts makers are awake again.
- 00:18: 72 Packaged Ionized Fuel (9 Power Shards, 70 Packaged Turbofuel, 80 Empty Fluid Tank): Jeff carries 100, and 30
  lie in the yard box.
- 00:18: the nitrogen works' Cooling System blenders rest, so that the well's gas goes to the Fused Modular Frames: 8 to 16 a
  minute.
- 00:22-00:25: Radio Signal Scanning and Synthetic Power Shards researched (14 MAM topics since 23:56). Jeff has an Object
  Scanner.
- 00:25:32: **FICSIT Blueprints Mk.3 launched: all 42 milestones bought** (100 Neural-Quantum Processor, 250 Time Crystal,
  500 Ficsite Trigon, 500 Fused Modular Frame).
- 00:26: 28 Somersloops and 12 Power Shards from the makers that rest lie in the yard box (-521, 2408, -37); 10 of the
  shards cost 10 coupons, which leaves 1.
- 00:40: **Jeff made the last launch; the game marks the save completed.** 42 of 42 milestones, 81 of 120 MAM topics.
- 2026-12-16 22:19: map markers for the whole run, at no cost: 82 added from `plans/fxmas-markers.json` by
  `tools/live-build/markers.mjs` (80 New, 2 Hazards), 96 in all, every one off the compass, saved as fxmas_161226-221927.
  The 14 from before are unchanged. Salvage Post West, Quartz Works and Sulfur Relay stay Planned: what stands there is
  Jeff's own early camp, and the designed build has not started. Small rows beside a marked place have no marker of their own.
  The poison gas marker's place comes from the earlier photos of the frame row, the others from the specs and the live game.
