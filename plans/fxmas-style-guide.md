# fxmas: building style guide

Rules for the live builder, so that outposts, stations and climbs read as engineered places
people built and use: worn "used future" frontier stations (Star Wars outposts, Antarctic
bases, mining camps, remote research posts), not windowless boxes. Builds on
[fxmas-build-research.md](fxmas-build-research.md) (community techniques) and
[fxmas-cozy-outposts.md](fxmas-cozy-outposts.md) (the run's outposts and Jeff's look rules).
Written 2026-12-13.

## How to read this

- **P** is a pad's top surface (z, metres). Every height below is given from P.
- A **bay** is one 8 m foundation. A **course** is one 4 m wall high.
- Each rule cites its real-world source in brackets, keys listed under Sources. The game
  translation beside a real number (which part, which size) is my mapping, not a source's.
  A rule with no source key is marked **(inferred)**. The building recipes are my designs,
  built from these rules; only their cited numbers come from sources.
- Unlock tags, from the outposts plan's "unlocked now" list and the wiki's coupon prices:
  - **[now]**: unlocked in fxmas.
  - **[buy N]**: on the outposts plan's shopping list, N coupons.
  - **[shop N]**: an AWESOME Shop item not on that list yet, N coupons.
  - **[later]**: needs a material or tier the run does not have yet (Steel Beam, Tier 4).

### What the mod can and cannot do (from its tool description and the run's notes)
- It places a piece by part name, x, y, z and yaw, with optional world-grid snap (`grid: 8`)
  and `flat_z`. There is no pitch, roll or colour: every slope comes from choosing a sloped
  part, and every colour is the part's default until Jeff paints it by hand.
- A Small Metal Pillar's position is its centre: it spans centre ±2 m. Stacked pillars
  overlapped well at 3.5 m centres.
- Walls, roofs and wall outlets are untested through the mod; the first power shed tests them.
  Before laying a course, dry-run one wall and one roof and read back where their origin sits
  (bottom, centre or top) and whether a roof snapped to a wall already overhangs it.
- Foundations and catwalks are lightweight pieces: check them with `lightweight_list`, not
  `find_buildables`.

## Planning, replacing and stand-ins

Jeff's rules for how builds are planned (2026-12-13).

**Replacing (case by case).** Expect one replace phase, then none.
- The early builds that sit straight on the ground (no foundations, too little output or
  capacity) get replaced once, by builds on foundations with proper logistics. They come down
  (refunded), along with Jeff's own get-by pieces, and the plan isn't bent around them.
- From then on, every build is intentional and lines up with blueprints, and a hub stays as it
  was built. If more is needed, a new hub goes up rather than an old one being rebuilt. The
  hubs' final products go to a Dimensional Depot.

**Plan in passes before placing anything.** A build's spec is written in passes, each one
finished before the next:
1. what the build delivers and where that ends up;
2. what it needs in, at what rate;
3. where every machine goes;
4. design and walkability.

This is the starting set. Transport in and out (belts between sites, trains, drones) gets
added as its own pass when a build has it.

**Missing pieces.** When part of a workflow can't be built yet, the nearest workable stand-in
goes in, and the full space for the real piece is kept clear. The game's limits stand in for
real building limits, so a site shows what a real crew would do: the temporary way sits beside
the real one. The stand-in stays once the real piece works and runs dry; it isn't torn out.
Caterium Works is the example: the hand-fed ORE box keeps running next to the miner's space,
and runs dry once the miner is built.

## Principles

1. **One grid: 8 m bay, 4 m course, 1 m step.** Every plan size is whole bays and every height
   whole metres from P. Pads snap to the world grid (`grid: 8`). Real steel sheds space their
   frames 6-8 m apart, so one foundation is one real bay [PF].
2. **A pad first, level, in the hub's concrete.** P sits 0.5-1 m above the highest ground under
   the pad, so no terrain shows through. The pad runs at least one bay (8 m) past every door.
   [OP] **(inferred: the 0.5-1 m)**
3. **Base, middle, top on every building.**
   - Base: an exposed pad face of 1-4 m (the plinth).
   - Middle: 4 m wall courses.
   - Top: a 1 m wall course as a parapet, or a roof with a 1 m eave overhang.
   - No wall runs from bare ground straight to a flat roof edge. [ZC]
4. **Show the structure on the outside.**
   - Put a post (Small Metal Pillar [now], 2 × 2 m) against the outer wall face at every corner
     and every 8 m bay line of the entrance face.
   - Stack the posts to the full wall height.
   - The South Pole station carries its columns outside its walls [SP]; facades read in bays
     [BAY]; the shared facade kit uses about one post per wall panel [BR].
5. **More solid than glass, and solid corners.**
   - On any face, windows, doors and gates take less than half the panels.
   - One window type per building.
   - Viewports go in the lower course, at eye level, with solid wall above.
   - On concrete-looking (blockhouse) buildings, keep openings out of the corner bays. A framed
     module may open any bay, but its corners still carry a post. [ESX]
6. **One door per building, on the face seen from the approach.** Mark it with at least two of
   these:
   - a porch roof at P+4,
   - a 1 m step up,
   - a light,
   - a sign,
   - two gate posts.

   An entrance should be seen as soon as the building is, and the way in marked by a change of
   level, surface, light or direction. [APL]
7. **Low, industrial roofs.**
   - Real sheds pitch 5-10°, most often 6° [PF].
   - The game's 1 m roof rises 1 m in 8 m (7.1°): use it on sheds and shelters.
   - Flat roof inside a 1 m parapet on blockhouses and modules.
   - 2 m roof (14°) only on a module's porch or a lean-to.
   - No 4 m roofs (27°) at outposts.
8. **Nothing floats; every leg lands on a footing.**
   - Legs at most 8 m apart under foundations and 4 m apart under catwalks, with every outer
     corner carried.
   - Each leg ends on a pad or a footing (a 1 m foundation or a pillar support set at the
     ground), never in raw terrain. [OP] **(inferred: the spacings)**
9. **Every drop of 1 m or more gets a 1 m guard.**
   - Real guardrails stand 1.07 m (39-45 in) above the floor [OS29], required at drops of 1.2 m
     (4 ft) (OSHA 1910.28, not read).
   - Game guard: Modern Railing [now] (4 m long, 1 m tall).
   - Before railings are bought, a 1 m wall on the edge is the guard: a solid parapet.
   - Rails go on both sides of raised walks and stairs, broken only at an opening.
10. **Stairs rise evenly, with a landing every 4 m of rise.**
    - Real flights rise at most 3.66 m (12 ft) between landings [IBC], and every riser in a
      flight is equal [OS25].
    - Game: a landing every 4 m of rise, never more than 8 m (the outposts plan's figure).
    - Every flight in one climb rises the same.
    - A landing is at least as wide as the stair and one stair-width deep [OS25].
11. **Four materials per outpost, three per building; one accent.**
    - Concrete pads, one wall material, glass, metal.
    - The Juan Carlos I base uses one red panel for every building so they read as one
      [DZ]; Halley VI keeps its modules blue and its one social module red [HAL].
12. **The working parts show.**
    - Power lands on the shed's front wall at P+3. Wires run along walls and under floors.
    - Every outpost carries at least three service add-ons: a light, a sign, a fuel box, a vent,
      a ladder, a mast.
    - The used future reads from visible, repaired, practical equipment, not ornament [UF].
13. **Symmetric frame, practical add-ons.**
    - A building is symmetric about its door: odd bay counts (1 or 3) on the entrance face [BR].
    - Add-ons (fuel box, lean-to, mast, ladder) sit off-centre, where their job puts them.
      **(inferred)**
14. **The same kit everywhere; one character element per outpost.** A mast, a walk to the
    wreck, a headframe, a porch: one thing per outpost that no other outpost has. [OP]
15. **Keep the ground clear.**
    - Walk lanes are 4 m or wider [DEC].
    - The 8 m in front of every door stays empty.
    - One bay between separate buildings. Nothing stands in a doorway or a lane.

## Parts kit (sizes and unlocks the recipes use)

| Part | Size (m) | Tag | Used for |
|---|---|---|---|
| Foundation, concrete | 8 × 8, 1/2/4 thick | [now] | pads, plinths, footings, terrace steps |
| Half Foundation | 8 × 4, 1/2/4 thick | [shop 4] | narrow landings and aprons |
| Ramp | 8 × 8, rise 1/2/4 | [now] | approaches: 1 m rise is 1:8 |
| Foundation Stairs | 8 × 8, rise 1/2/4 | [now] | thresholds (1 m), terrace stairs (4 m, 27°) |
| Basic Wall | 8 × 1 × 4 | [now] | wall courses |
| Basic Wall 1 m | 8 × 1 × 1 | [now] | parapets, bands, bunds, kerbs, guards |
| Center / Side Door Wall | 8 × 1 × 4 | [now] | the one door |
| Windowed Walls (Single, Frame, Panel, Reinforced) | 8 × 1 × 4; 2 Silica each | [now] | viewports |
| Tilted Walls | 8 × 8, 4 or 8 high | [now] | bunker skirts, sloped plinths |
| Gate Hole Wall + Automated Gate | 8 × 1 × 4 | [now] | blast doors, yard gates |
| Ramp Walls | 8 × 1, 1/2/4/8 high | [shop 4] | gable infill |
| Roofs: flat, 1 m, 2 m, 4 m, with inner and outer corners | 8 × 8, rise 0.51/1/2/4 | [now] in glass and FICSIT | roofs, porches |
| Small Metal Pillar | 2 × 2 × 4 | [now] | posts, legs, gate posts |
| Big Pillar, metal or concrete | 4 × 4 × 4 | [now] | corner piers, heavy legs |
| Pillar Supports, big and small | not on the wiki | [now] | footings and caps **(inferred use)** |
| Catwalk pieces (straight, turn, T, cross, ramp, stairs) | 4 × 4, 2 high | [now] | raised walks, landings, flights |
| Modern Railing / Industrial Railing | 4 / 8 long, 1 high | [now] / [shop 1] | guards |
| Metal Barriers, low and high | not read | [now] | pad edges, compounds |
| Lookout Tower | 9 × 9, 24 high, deck at 18 | [now] | relay mast, landmark |
| Street Light | 10 high | [now] | entries, doors, yards |
| Label Sign | 2, 3 or 4 wide × 0.5 | [now] | names |
| Ventilation Bundle (Large Fan, Large Vent) | not read | [shop 2] | vents on walls |
| Factory Ladder | not read | [shop 3] | roof and mast access |
| Structural Beam Pack (Metal, Painted beams) | 1 × 1 section, 1-40 long | [shop 4] + [later: Steel Beam] | masts, gantries, fascias |
| Round Beam (Beam Expansion Pack) | not read | [shop 4]; costs Concrete only [BR] | a mast or rail without steel |
| Flood Lights | not read | [later: Tier 4 + Quickwire], [shop 5] | yard lighting |
| Personnel Elevator | not read | [shop 2] (the plan says 10) | the SAM shaft |

Machine footprints the recipes use (W × L × H):
- MAM: 5 × 9 × 6 m [W-MAM].
- Miner Mk.1: 6 × 14 × 18 m [W-Miner].
- Constructor: 8 × 10 × 8.5 m; Smelter: 5 × 10 × 8.5 m [BR].
- Biomass Burner: 8 × 8 m plus clearance (run notes).
- Craft Bench and Storage Container: not read; measure them before placing.

Cost notes:
- The game's shop prices Gates at 5 coupons and the Personnel Elevator at 10, as the outposts
  plan says; the wiki's 3 and 2 are wrong.
- A glass roof costs 3 Concrete + 2 Silica on the wiki; the plan says 3 Concrete.

### Standard heights above the pad top P
| Height | What sits there |
|---|---|
| P+1 | kerb, bund wall, guard parapet |
| P+3 | the incoming line's wall outlet (shed front) and its partner on the back wall |
| P+4 | top of the lower course; porch and canopy roofs |
| P+5 | sign centre over a door; parapet top on one-course buildings |
| P+8 | top of the upper course; module roof |
| P+9 | parapet top on two-course modules |
| P+10 | street light top |
| P+12 | processing-shed roof (3 courses of posts) |
| P+18 / P+24 | lookout deck / lookout top |

## Building types

### The outpost plan
Every outpost follows the same order along its approach: **landmark, path, threshold, power
shed, apron, door, work, yard.** Cells are 8 m bays; the approach comes from the bottom of the
plan here, and the plan turns to face whatever direction the real approach comes from.

```text
  .  Y  Y  .       Y  generator yard (outpost side of the shed)
  M  M  M  .       M  module or main building
  M  M  M  .
  A  P  A  L       A  apron, P porch over the door, L light
  .  T  S  .       T  threshold (1 m step or ramp), S power shed
     ^ approach
```

- **Landmark:** a light, mast or tower tall enough to see from the path before the buildings
  are. **(inferred)**
- **Path:** the last 8-16 m is straight and aimed at the threshold. **(inferred)**
- **Threshold:** where the path meets the pad, marked by a 1 m Foundation Stair or a 1 m Ramp
  [now], and two gate posts (Small Metal Pillars) flanking the opening. Both ends of a climb use
  the same post height; the north stair uses 6 m. [APL] [DEC]

### Research post (MAM + workbench)
A modular station building, about the size of one Halley VI module (10 × 20 m) [HAL].

- **Pad:** 3 × 3 bays (24 × 24 m), concrete.
  - The module takes the back 3 × 2 bays (24 m wide, 16 m deep).
  - The front row is the 24 × 8 m apron.
- **Walls:** two courses (P to P+8), then a 1 m parapet (P+8 to P+9). The MAM is 6 m tall, so
  one course is not enough.
  - Lower course, front: Windowed Wall, Center Door Wall, Windowed Wall.
  - Lower course, sides: a Windowed Wall in the front bay, Basic Wall in the back bay.
  - Lower course, back: three Basic Walls; the MAM stands against them.
  - Upper course: all Basic Walls.
  - That is 4 windows and 1 door in 20 panels: solid beats void [ESX].
- **Roof:** six flat glass roofs at P+8, hidden behind the parapet. The plan asks for a glass
  roof [OP]; from inside it is the skylight.
- **Posts:** Small Metal Pillars against the outer face, two high (centres P+2 and P+6), at the
  4 corners and the 2 bay lines of the front. That is 12 pillars.
- **Porch:** one flat FICSIT roof over the middle apron bay, top at P+4.
  - Its back edge rests on the module wall.
  - Its front corners stand on 2 Small Metal Pillars (centres P+2).
- **Inside:**
  - The MAM is centred on the back wall, long side along it.
  - The Craft Bench stands in the front-left bay, under a viewport; the personal box goes front
    right.
  - An 8 m clear strip runs from the door to the MAM.
- **Light and sign:**
  - A Street Light on the apron, 2 m outside the porch post on the side away from the shed.
  - A 4 m Label Sign centred over the door at P+5.
- **Add-ons:** a Large Vent [shop 2] high on one side wall (upper course). A Tilted Wall
  [now] skirt along the back wall's lower course, leaning out, reads like the sloped lower
  wall of the South Pole station [SP].
- **Compact variant** for tight sites: a 2 × 2 bay module (16 × 16 m).
  - Front: a Side Door Wall with its door toward the middle, plus a Windowed Wall.
  - Sides: one window each, in the front bay.
  - Corner posts only.
- **Parts (full size):**
  - 9 foundations.
  - Walls: 10 lower (1 door, 4 windowed, 5 basic), 10 upper basic, and 10 of 1 m.
  - Roofs: 6 flat glass, 1 flat FICSIT.
  - 14 Small Metal Pillars.
  - 1 Street Light, 1 4 m Label Sign.
- **Reads as real because:**
  - Viewports sit at eye level under a heavy solid band.
  - The door sits under a porch on the centre line.
  - Posts show the frame.
  - The parapet hides the roof, like a station block.
  - There is one light and one sign at the door, and a vent.

### Power shed (one-room gatehouse for a power-in point)
A utility blockhouse at the entry, for power only, laid out as the standing decision says [DEC].
A substation keeps its control house as a small closed building with warning signs [SUB].

- **Floor:** 1 bay (8 × 8 m) at the threshold, top at P. Use 2 bays (8 × 16 m) only where a
  bigger switch is planned.
- **Walls:** one course (P to P+4), then a 1 m parapet on all four sides (P+4 to P+5).
  - Front, facing the approach: one Basic Wall. The incoming line ends on a double wall outlet
    at its centre, P+3: the "service face", nothing else on it.
  - Back: one Basic Wall, with the partner outlet directly opposite at P+3. One wire crosses
    the room; the floor under it stays clear for the switch.
  - The side facing the path: a Side Door Wall. A Gate Hole Wall with an Automated
    Gate [now] replaces it as the blast door.
  - The side facing into the outpost: a Windowed Wall, so the shed watches the yard and is not
    a blind box.
- **Roof:** a flat FICSIT roof at P+4, inside the parapet.
- **Sign:** a 3 m Label Sign ("POWER") on the parapet over the door, centre P+4.5.
- **Light:** the outpost's entry Street Light stands 2 m off the door's outer side.
- **Add-ons:**
  - A Large Vent [shop 2] on the back wall beside the outlet.
  - A Factory Ladder [shop 3] up the back wall to the roof.
- **Parts:** 1 foundation; walls: 2 basic, 1 door, 1 windowed and 4 of 1 m; 1 flat roof;
  2 wall outlets; 1 sign.
- **Reads as real because:**
  - The line visibly lands on the building and goes through it.
  - It is solid, with one door, one window and a parapet.
  - It is labelled and lit.

### Generator yard (1-4 biomass burners with a fuel box)
An open, bunded compound like a substation or plant yard: equipment on a pad, a vehicle path
kept clear, a fence and warning signs [SUB]. It sits on the outpost side of the shed [OP].

- **1-2 burners: one row.**
  - Pad: (burners + 1) bays long × 2 bays deep.
  - Front row: burners at 8 m centres (Jeff's own bank spacing), plus one bay at the row head
    for the fuel box.
  - Back row: an 8 m service lane.
- **3-4 burners: two rows facing a shared 8 m lane.** Pad: 3 bays deep × (rows' length + 1) long,
  with the fuel box at the lane head.
- **Burners:** turned so every fuel input faces the lane. A yaw-90 burner takes fuel 3 m west of
  centre (run notes).
- **Fuel box:** a Storage Container at the row head.
  - Its belt runs straight along the inputs, with one splitter per burner.
  - A single burner is fed directly.
- **Bund:** 1 m Basic Walls along the yard's outer edges (the burner rows' backs and ends),
  open to the lane.
- **Fence (later):** High Metal Barriers [now] on top of the bund line. Real yards fence at
  2 m or more [SUB].
- **Gate:** two gate posts at the lane's open end. An Automated Gate [now] makes it a vehicle
  gate.
- **Light and sign:**
  - A Street Light at the lane's far end.
  - A 3 m Label Sign ("GEN") on the bund facing the lane.
- **Wiring:** burner to a wall outlet on the nearest building wall at P+1-2, run along the bund,
  never across the lane.
- **No roof.** The burners' stacks stay in the open. **(inferred)**
- **Reads as real because:**
  - It is a fenced, bunded compound with a clear service lane.
  - The fuel store sits at the head and feeds a straight line.
  - The machines face the lane.

### Crash-pod salvage post / pod station
Works built beside a landmark that stays untouched [OP].

- **Pad:**
  - Its long axis points at the pod, so the approach line runs on to the wreck.
  - The pad's near edge stays at least 8 m (one bay) from the wreck. **(inferred)**
- **The walk:** the strongest line of the post.
  - A raised walk from the pad toward the pod's hatch: catwalk straights [now], or 1 m
    foundations at P.
  - Legs at 4 m wherever the ground falls away.
  - Railings on both sides.
  - It ends on a landing 4 m short of the wreck, with a guard across its end.
- **Power:** a generator yard of 2 burners (the pod needs 40-60 MW; a burner gives 30 MW), and
  the power shed between the burners and the pod, as the plan says.
  - The pod's wire leaves the shed's back outlet on a pole beside the walk, never across it.
  - It comes down once the pod is open [OP].
- **Cordon:** Low Metal Barriers [now] along the pad edge that faces the wreck, broken only
  where the walk leaves. Before barriers are bought, use 1 m walls.
- **Salvage store:** boxes under a lean-to: one 1 m FICSIT roof (7°) falling away from the
  shed or module wall, its outer edge on 2 Small Metal Pillars at P+4.
- **Light:** a Street Light at the walk's end, lighting the wreck at night.
- **Sign:** a 4 m Label Sign at the threshold.
- **Module:** where there is a MAM (the west salvage post), use the research post's compact
  module, set beside the walk, not across it.
- **Reads as real because:**
  - The wreck is the centre and is left alone.
  - The works keep a deliberate distance and face it.
  - The walk reads as an inspection gantry.
  - The cable is tidy.

### Stair or climb with landings
A designed path with a framed start and end [OP], built like external plant stairs.

- **Arithmetic first.**
  - H = head pad top − foot pad top.
  - Flights k = H ÷ 4, rounded up.
  - Choose the two pad tops so that H is a whole multiple of the stair piece's rise and every
    flight rises the same [OS25] [DEC].
- **Rise per flight:** 4 m preferred (real limit 3.66 m [IBC]); 8 m at most (the plan's
  figure).
- **Pieces:**
  - Wide climb, 8 m: Foundation Stairs [now], rise 4 m over 8 m (27°), with an 8 × 8
    foundation landing between flights.
  - Narrow climb, 4 m: Catwalk Stairs [now], with 8 × 4 m landings of two catwalk straights at
    each turn. The rise of one catwalk stair piece is not on the wiki: measure it on a dry run.
  - Real stairs run at 30-50° [OS25], so a 27° foundation stair reads as a gentle outdoor
    stair.
- **Switchback layout:**
  - Flights run side by side, 4 m apart (catwalk) or 8 m apart (foundation).
  - On a hillside they run along the contours, zigzagging, never straight up the fall line.
    **(inferred)**
  - Keep 1-2 m clear of rock faces so nothing clips. **(inferred)**
- **Headroom:** no structure within 4 m above any tread. Real minimum: 2.03 m [OS25].
- **Legs:** Small Metal Pillars under every landing's outer corners.
  - Stacked at 3.5-4 m centres down to a footing (a 1 m foundation at the ground, or a pillar
    support on one).
  - Under a catwalk flight longer than 8 m, add a pair of legs mid-flight.
- **Guards:** Modern Railings [now] on both sides of every flight and around every open landing
  edge, broken only at the flight openings.
- **Both ends:**
  - An 8 × 8 m pad at least, the stair centred on one edge.
  - Two gate posts flanking the opening, the same height at both ends.
  - A light at the head when there is power.
  - Railings returning along the pad's drop edges.
- **Reads as real because:**
  - Flights are equal and landings regular.
  - It is guarded everywhere, standing on visible legs and footings.
  - It begins and ends on built ground with a marked gate.

### Mining outpost (miner + constructors + storage)
A pit head: the shaft structure is the landmark, the processing sits beside it in one line, the
office and store sit at the entry [PIT].

- **Miner:** Miner Mk.1 (6 × 14 × 18 m) on its node, standing on the terrain.
  - The pad stops 1 m short of the miner's footprint, on its output side.
  - At 18 m the miner is the outpost's headframe and landmark. Put a Street Light at its foot.
- **Line:**
  - Order: miner, buffer box, machines, output box, in one straight run along one axis.
  - Constructors take 1 × 2 bays each (10 m long).
  - Flow runs one way, the walk lane is 8 m on the working side, and no belt crosses the lane
    [DEC].
- **Processing shed:** an open-sided portal shelter over the machine row. Real portal sheds
  run 8-18 m clear at 6-8 m frame spacing [PF].
  - Posts: Small Metal Pillars stacked three high (to P+12), at every 8 m bay line on both long
    sides of the row.
  - Roof: flat or 1 m FICSIT roofs at P+12. It clears 8.5 m machines and belts above them.
  - Back (weather) side: one solid 4 m course, with belts on Conveyor Wall Mounts [now] along
    it.
  - The working side stays open, so the machines show.
- **Office:** a 1 × 2 bay building (8 × 16 m) at the pad's entry for the Craft Bench and the
  personal box.
  - One course, a 1 m parapet, a Side Door Wall and one Windowed Wall.
  - Where there is a MAM (the quartz works), use the research post module instead.
- **Stockpile:** output boxes at the row end, on the lane side, under a 1 m lean-to.
- **SAM mine headframe:** the shaft above the cave is an 8 × 8 m tower of 4 m courses
  (headframes run 20-60 m [PIT]; concrete ones are enclosed [PIT]).
  - A 1 m band course every third course.
  - One Windowed Wall per three courses on the approach face, to light the stair.
  - A flat roof with a 1 m parapet.
  - The hoist house is the module beside it.
- **Reads as real because:**
  - A tall extractor marks the site.
  - Processing runs in one straight line under a frame with its machines visible.
  - The office is at the gate.
  - Stock is stored under cover.

### Relay or lookout tower
A communications compound: mast, equipment hut at its foot, fence, gate [SUB].

- **Tower:** Lookout Tower [now] (9 × 9 m, 24 m tall, deck at 18 m), centred on a 2 × 2 bay pad
  (16 × 16 m), which leaves 3.5 m around it.
- **Siting:** at least 8 m back from a plateau or cliff edge, with a guard along the edge
  [OS29].
- **Hut:** the power shed stands at the compound gate and doubles as the equipment hut. Its
  cable runs to the tower foot along the pad edge, low.
- **Compound edge:** Low Metal Barriers [now], or 1 m walls, around the pad. A gate with posts
  faces the approach.
- **Light and sign:** a Street Light at the gate and a 4 m Label Sign on the hut.
- **Beacon:** a 0.5 m Square Sign [now, Label Sign Bundle] at the top of the tower, blank, set
  to red with emission 3. A sign's background and emission are set by hand, so this is Jeff's
  step [W-Signs].
- **Later:**
  - A beam mast (Structural Beam Pack [shop 4], Steel Beam [later]) beside the tower, with a
    Factory Ladder [shop 3].
  - Or a Round Beam mast [shop 4], concrete only.
- **Reads as real because:**
  - The mast is set back from the edge in a fenced compound.
  - The hut sits at its foot with the cable visible but tidy.
  - There is a warning light on top.

### Rest stop
A roadside shelter beside the trail, not on it [OP].

- **Pad:** 2 × 1 bays (16 × 8 m), its long side along the trail, P 0-1 m above the trail with a
  1 m step where the trail meets it.
- **Shelter:** over one bay.
  - A flat FICSIT roof at P+4 on 4 Small Metal Pillars.
  - One Basic Wall on the side away from the trail as a windbreak.
  - Open toward the trail.
  - Under it: the Craft Bench and the fuel box.
- **Second bay:** the burner, turned so its input faces the box.
- **Light and sign:**
  - A Street Light at the trail edge of the pad.
  - A 2-3 m Label Sign on the windbreak wall, facing the trail.
- **Reads as real because:** it is a covered stop with fuel, a light and a name, pulled off the
  path.

## Sloped ground

Probe before placing:
- Read the ground (`get_ground_z`) at every pad corner, the centre, and every 8 m along each
  edge.
- Δ = highest − lowest under the pad. Choose by Δ.

| Δ under the pad | Seat it like this |
|---|---|
| up to 1 m | One level pad of 1 or 2 m foundations, P 0.5-1 m above the highest probe. Plinth face 0.5-2 m. |
| 1-4 m | A plinth: 4 m foundations, stacked down on the low side until each stack's base is 0.5 m or more below the ground there. An exposed face of up to 4 m reads as a building's base. |
| 4-12 m | Terraces. Split the outpost into levels 4 m apart, each a whole number of bays deep, joined by a 4 m Foundation Stair. |
| over 12 m, or a ridge | Legs, not fill. Build the pad as a platform on posts with footings. Princess Elisabeth station stands on stilts on its ridge, with its garage underneath [PE]; Bharati raises part of itself 6 m on columns [DZ]. |

**Terraces in detail:**
- The lower level's retaining face is the foundation stack's own face, capped by a 1 m wall
  as a parapet. Add a railing where the drop exceeds 1 m.
- The upper terrace sits back at least twice the height of the step below it: 8 m (one bay)
  behind a 4 m step [AB]. A terrace is at least one bay deep.
- Real unengineered retaining tiers stay at 1.2-1.8 m [AB]. At game scale a 4 m step reads as an
  engineered concrete wall. For a gentler look, step 2 m at a time.
- Put the power shed and threshold on the lowest level, where the path arrives. The module or
  main building goes on the level with the best view.

**Stepping with the terrain:**
- Along a long, gently sloping pad, step it down 1 m (or 2 m) per bay rather than raising
  one long high plinth.
- Join the levels with 1 m Foundation Stairs, which also mark the bays. **(inferred)**

**Long side along the contours:** orient a building's long side along the slope, so the
plinth stays even along its length. **(inferred)**

**Platforms on posts:**
- Posts sit at every foundation corner (8 m grid) and stand on footings.
- A footing is a 1 m foundation whose top is 0-0.5 m above the ground at that spot, or a pillar
  support placed on one.
- Stack pillars at 3.5-4 m centres [run notes]. Put a guard on every open edge.

**Approach on a slope:**
- The way in is a built stair or a ramp at 1:8 (1 m Ramp) or 1:4 (2 m Ramp).
- A 4 m Ramp (1:2) reads as a slope, not a path: use stairs there.
- Never lay ramps up the hillside as the way in [OP].

**The uphill side:** terrain may rise against a solid back wall beyond the pad, bunker-fashion,
like a sunken homestead [SD]. It never comes through the floor, a window or a doorway: check
every probe inside the walls is below P.

## Palette

### Materials (at most 4 per outpost, 3 per building)
| Role | Material | Where |
|---|---|---|
| Ground | Concrete foundation, the hub's own [OP] | every pad, plinth, footing, terrace |
| Walls | One wall material for every outpost: FICSIT basic walls [now], or Concrete Wall Material [shop 3] if bought, then used everywhere | all wall courses, parapets, bunds |
| Glass | Windowed Walls [now], glass roofs [now] | modules only, viewports and skylights |
| Metal | Metal pillars, catwalks, railings, barriers, ladders, lights | structure that shows, guards, add-ons |

- Out at outposts:
  - Tar roofs.
  - Construction Fences: tarp, which the plan rules out.
  - Grip Metal, which needs steel.
  - Coated Concrete, which needs plastic.
  - Asphalt, unless bought for paths: then only on approaches and aprons, as the "change of
    surface" at a threshold, and it counts as one of the four.
- **Wear by addition, not damage.** At most one panel per building in a different wall
  material, as a replaced panel. Put it in a plausible spot: the weather side, beside the door.
  There are no missing panels, broken pieces or tarps: the used future is old and repaired,
  not ruined [UF]. **(inferred: the one-panel rule)**

### Colours (only by Jeff's hand; the mod places default colours)
- **At most 3 colours per outpost, plus safety yellow.**
  - **Body:** one neutral, the default concrete or FICSIT grey.
  - **Trim:** one darker neutral, on posts, parapets, rails and barriers.
  - **Accent:** one saturated colour (red or orange, Halley VI and Juan Carlos I style
    [HAL] [DZ]), the same in every outpost. It goes only on doors, porch soffits, sign
    backgrounds and the module's front.
- **Safety colours follow real code** [OS144]:
  - Yellow marks physical hazards only: drop edges, barriers, bund tops, the first and last
    stair.
  - Red marks danger and power only: the power shed's sign, the tower beacon.
- **Signs:** one style everywhere.
  - Sizes: a 4 m Label Sign on main buildings, 3 m on the shed and yard, 2 m on small
    things.
  - Upper-case names, the accent colour as background, emission 1 so they read at night.
    **(inferred)**
- **Lights:** street lights only, until flood lights unlock. One at the threshold, one at
  the main door, one at the yard or walk end.

## Map markers

The map is the run's index; the compass is a search tool, not a display. Jeff's rules: new and
permanent things are marked, old things come off, every marker follows one system, and nothing
shows on the compass unless he is looking for it. The system below is my design
**(inferred)**; the game facts are from its headers: a marker has a name, a category (the
map's filter group), an icon, a colour, a scale and a compass distance (off, near, mid, far,
always), and the map holds at most 250.

- **One marker per place**, never one per machine. A place is what has a sign or a name: an
  outpost, a tower, a climb, a crash site. Expect well under 100 in all.
- **Category says what stage or kind it is; colour follows the category**, one colour each:

  | Category | What goes in it | Colour | Scale | Comes off when |
  |---|---|---|---|---|
  | Outposts | finished named places: posts, stations, mines, works, towers, rest stops | orange `#FA9549` (the signs' accent) | 1.0 | it is dismantled |
  | Ways | how places join: stair towers, climbs, bridges, tunnel mouths, a path's two ends | white `#FFFFFF` | 0.8 | it is dismantled |
  | New | built or changed since Jeff last looked | cyan `#3FD0E0` | 1.2 | Jeff has seen it: then it moves to Outposts or Ways |
  | Planned | a site on the map plan not built yet | grey `#8A8A8A` | 0.8 | building starts: then it becomes New |
  | Finds | things to take once: crash sites not yet looted, hard drives, Somersloops, Mercer Spheres, a node scouted for later | purple `#B266FF` | 0.8 | it is taken or used |
  | Hazards | gas, radiation, nests beside a route | red `#E03C31` (red marks danger, as in the palette) | 1.0 | the hazard is gone |

- **Icon says what the thing is**: a mine or works carries its ore's icon; any other place,
  the building icon of its main machine (the MAM for a research post, Catwalk Stairs for a
  climb, the Lookout Tower for a relay, the Crash stamp for a pod station); a find, the item's
  icon; a hazard, the Warning stamp. A place keeps its icon from Planned to New to its last
  category; only the category, colour and scale change.
  - Icon IDs in fxmas: Iron Ore 193, Copper Ore 198, Caterium Ore 200, Sulfur 203, Raw
    Quartz 206, SAM 280, MAM 48, Crafting Bench 2, Biomass Burner 13, Catwalk Stairs 404,
    Lookout Tower 38, Crash stamp 652, Warning stamp 661.
- **Name is the sign's words** in title case ("Research Post North"); a find is named for what
  it is ("Hard Drive"). No prefixes: the category already says "new" or "planned".
- **Compass off for every marker.** When Jeff asks where something is, or is sent to look at
  a build, that one marker goes to "always" and is highlighted; once he is there or moves on,
  it goes back to off. At most the markers he is looking for are on the compass at once.
- **Upkeep is part of every build**:
  - A build starts by moving its Planned marker to New, or adding a New one.
  - A finished report moves the build's New marker to Outposts or Ways once Jeff has seen it.
  - A dismantle removes the marker in the same step.
  - Stale markers come off when found: a find already taken, a place that no longer exists.
- **Jeff's own markers** are brought into the system too: each is recategorised and recoloured
  to match, or removed if stale, and every change is reported. Stamps are his quick notes and
  stay as he left them.
- Tools (mod 1.6.0): `list_markers`, `marker_icons`, `set_marker`, `remove_markers`.

## Mistakes to avoid

| Mistake | Fix |
|---|---|
| **The windowless box** (data centre): walls straight up from the pad to a flat edge, no windows, no marked door | Viewports in the lower course, a parapet or eave, a porch and a sign at the door. |
| **The glass box**: windows in every panel, glass corners | Less than half of each face open; corners solid and posted. |
| **Floating pieces**: a foundation, catwalk or landing with air under it, or legs stuck into raw terrain | Legs to footings, every outer corner carried. |
| **Terrain through the floor**: a pad laid low on a slope | Probe; P 0.5-1 m above the highest probe; plinth or terraces. |
| **The forced way in**: a ramp up the hillside, a stair ending in mid-air or on raw ground | Built stairs, both ends on pads, with gate posts. |
| **Uneven flights**: different rises in one climb, a 3 m or 6 m gap a ramp cannot fill | Set the pad tops so H divides evenly. |
| **Open drops**: no guard, a rail that stops short of a corner, gaps beside stairs | A 1 m guard on every drop of 1 m or more, continuous. |
| **The hidden door**: a door facing away from the approach, or at a pad corner with no apron | The door on the approach face, with an 8 m apron. |
| **Too many materials or colours**: a random accent per building | Four materials, three colours, one accent, the same everywhere. |
| **Copy-paste outposts**: every outpost the same stamp | Same kit, one character element each. |
| **Cable mess**: wires across the apron or a lane at head height, poles in the middle of the pad | Wires along walls, bunds and under floors; poles at pad edges. |
| **Clutter in the way**: a box, burner or pole in a doorway, lane or apron | Add-ons go against walls, off-centre, out of the lanes. |
| **Fake ruin**: missing panels, broken bits, tarps | Old and maintained: add-ons, one replaced panel, ladders, vents. |
| **Ornament that does nothing**: posts mid-panel, pillars carrying nothing, signs with no name | Every post on a bay line or under a load; every sign names something. |
| **Wrong scale**: 1 m walls used as rooms, 4 m roofs on sheds, a lookout tower in a hollow | 4 m courses, 1 m roofs, towers on high ground. |
| **Building on the wreck** | The pod stays as found; works keep 8 m away. |
| **Mixed grid anchors**: 1 m pieces placed before the 2/4 m pad they belong to | Anchor every area with a 2 m or 4 m foundation first [BR]. |

## Sources

Keys used above. All pages read 2026-12-13 unless marked.

Real architecture and engineering:
- [PF] [Portal frames - SteelConstruction.info](https://steelconstruction.info/Portal_frames):
  span 15-50 m, clear height 8-18 m, pitch 5-10° (6° common), frame spacing 6-8 m.
- [OS25] [OSHA 1910.25 Stairways](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.25):
  stairs 30-50°, landing at least stair width and 0.76 m deep, headroom 2.03 m, uniform risers.
- [OS29] [OSHA 1910.29 Fall protection systems, criteria and practices](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.29):
  guardrail top 1.07 m ±0.08 m, stair rail 1.07 m.
- [OS144] [OSHA 1910.144 Safety color code for marking physical hazards](https://www.osha.gov/laws-regs/regulations/standardnumber/1910/1910.144):
  red for danger and emergency stops, yellow for physical hazards.
- [IBC] IBC 1011.8, maximum 12 ft (3.66 m) rise per flight: **search summary only** (several
  building-department and code-guide results agreed; no page opened).
- The 4 ft (1.2 m) guardrail trigger is OSHA 1910.28: **not read**, from memory.
- [ESX] [Solid and Void - Essex Design Guide](https://www.essexdesignguide.co.uk/design-details/architectural-details/solid-and-void):
  openings less than solid wall, wide piers, openings away from corners, framed buildings follow
  the frame module.
- [BAY] [Bay (architecture) - Wikipedia](https://en.wikipedia.org/wiki/Bay_(architecture)).
- [ZC] Base, middle and top as a facade division: **search summaries only** (Bellevue, Los
  Angeles, Burlington, Pickerington and Milwaukee design codes). Pickerington and Milwaukee
  refused the fetch.
- [APL] Alexander, *A Pattern Language*:
  - [the pattern list on patternlanguage.com](https://www.patternlanguage.com/apl/aplsummary.htm)
    gave the names and numbers only.
  - The wording of Main Entrance (110) and Entrance Transition (112) is from a **search
    summary**.
- [AB] [Terraced retaining walls - Allan Block](https://allanblock.com/resources/articles/terraced-retaining-walls):
  zone of influence twice the wall height, tiers up to 1.8 m in its example, a 1.5 m bench.
  The 2H setback rule and the 1.2 m permit-free tier come from **search summaries** (CMHA,
  Murata white paper, Abbotsford).
- Roof overhang depths of 0.48-0.64 m for a 2 m window height (New Zealand sun factors
  0.24-0.32): **search summary only**. The 1 m game eave is **inferred**.

Remote and industrial sites:
- [HAL]:
  - [Halley VI - Hugh Broughton Architects](https://hbarchitects.co.uk/halley-vi-british-antarctic-research-station/):
    10 × 20 m modules, a red central module twice the size, hydraulic legs on skis, GRP
    cladding.
  - [Halley Research Station - Wikipedia](https://en.wikipedia.org/wiki/Halley_Research_Station):
    eight modules, a colour psychologist.
  - Module sizes 19 × 9.5 m and 28 × 11.5 m: **search summary**, which conflicts with the
    architect's 10 × 20 m.
- [SP] [Amundsen-Scott South Pole Station - Wikipedia](https://en.wikipedia.org/wiki/Amundsen%E2%80%93Scott_South_Pole_Station)
  (first half read): columns outside the walls, a sloped lower wall, jacking a full floor.
- [PE] [Princess Elisabeth Antarctica - Wikipedia](https://en.wikipedia.org/wiki/Princess_Elisabeth_Antarctica):
  on a ridge, garage on the lower deck.
- [DZ] [Antarctic architecture highlights - Dezeen](https://www.dezeen.com/2026/02/05/antarctic-architecture-highlights/):
  - Bharati: part raised 6 m on V columns, 134 containers.
  - Juan Carlos I: red panels for unity.
  - Comandante Ferraz: glazed end walls.
  - Princess Elisabeth: stilts.
- [PIT] [Pit head - Wikipedia](https://en.wikipedia.org/wiki/Pit_head): headframe over the
  shaft, hoist house beside it; concrete headframes enclosed, steel ones need cladding.
  Headframe heights of 20-60 m are a **search summary**.
- [SUB]:
  - [Electrical substation - Wikipedia](https://en.wikipedia.org/wiki/Electrical_substation):
    a fence of 2 m or more, warning signs, a control building, bunded transformers with fire
    walls, a clear vehicle path.
  - [Substation design and layout planning, part 1 - EEPower](https://eepower.com/technical-articles/substation-design-and-layout-planningpart-1-early-stage-decisions/):
    control house out of fire zones; little visual detail.

Used future and Star Wars:
- [UF] [The used future aesthetic explained - Game Rant](https://gamerant.com/science-fiction-used-future-aesthetic-explained/):
  advanced technology in old, worn, scavenged, repaired forms. Lucas's coinage and the
  distressed surfaces come from a **search summary** of Kevin Kelly's essay, whose page
  failed to load.
- [SD] [Hotel Sidi Driss - Wikipedia](https://en.wikipedia.org/wiki/Hotel_Sidi_Driss):
  the Lars homestead, a pit dwelling with rooms dug around a sunken court.

Satisfactory (official wiki, satisfactory.wiki.gg):
- [W-Roofs] [Roofs](https://satisfactory.wiki.gg/wiki/Roofs).
- [W-Walls] [Walls](https://satisfactory.wiki.gg/wiki/Walls). The railing sizes (Modern
  4 m, Industrial 8 m, both 1 m tall) are from a **search summary** of this page.
- [W-Found] [Foundations](https://satisfactory.wiki.gg/wiki/Foundations).
- [W-Lookout] [Lookout Tower](https://satisfactory.wiki.gg/wiki/Lookout_Tower).
- [W-Shop] [AWESOME Shop](https://satisfactory.wiki.gg/wiki/AWESOME_Shop).
- [W-Walkways] [Walkways](https://satisfactory.wiki.gg/wiki/Walkways).
- [W-Signs] [Signs](https://satisfactory.wiki.gg/wiki/Signs).
- [W-MAM] [Molecular Analysis Machine](https://satisfactory.wiki.gg/wiki/Molecular_Analysis_Machine)
  (first part read).
- [W-Miner] [Miner](https://satisfactory.wiki.gg/wiki/Miner).

This repo:
- [BR] [fxmas-build-research.md](fxmas-build-research.md): pillar and beam sizes, street
  light, facade kit, machine sizes.
- [OP] [fxmas-cozy-outposts.md](fxmas-cozy-outposts.md): the look rules, the unlock list, the
  sites.
- [DEC] [decisions.md](../decisions.md): walk lanes, the power-in gatehouse, sizes from
  measurement.
- Run notes: [fxmas-handoff.md](fxmas-handoff.md) and the live mod's tested quirks (pillar
  centres, burner input offset, lightweight pieces).

Could not be read:
- Domus, "The architecture of Star Wars" (403).
- Milwaukee and Pickerington design codes (403).
- The wiki's Railings page (404).
- Kevin Kelly's Technium essay (502).
- Hyperallergic's Antarctic architecture review (paywall).
- Wookieepedia (402).
- Fairfax County's urban design guide (too large).
