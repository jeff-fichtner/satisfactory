# fxmas: building the whole map

The build order and spec for every outpost on the map plan
([fxmas-cozy-outposts.md](fxmas-cozy-outposts.md)), built by the AI in one sweep on Jeff's word
of 2026-12-13 (decisions.md, "How the AI builds across the map"). Every site follows
[fxmas-style-guide.md](fxmas-style-guide.md): its principles (cited here as G1-G15), its
building recipes and its sloped-ground table. Specific coordinates are fixed on site from
probes, by the guide's arithmetic.

## How each site is built

0. The start-of-build check (decisions.md, "What every build starts with"): spend coupons on
   the shopping list's next items, and tell Jeff about any hard drive waiting for his pick.
1. Jeff stays where he is: the camera (`view`) does all the looking without moving him, and
   reached a site 700 m away in full detail. He is moved only to put him at a finished build,
   once, and is left there (decisions.md, "When the AI moves Jeff").
2. Probe the ground: every pad corner, the centre, every 8 m along each edge, and the approach.
   Pick the seat from the sloped-ground table, and P from the highest probe (G2).
3. Lay out the outpost plan along the real approach: landmark, path, threshold, power shed,
   apron, door, work, yard (the guide's outpost plan).
4. Clear what is there: real buildings are dismantled (refunded). Lightweight pieces are
   removed, refunded by hand, and stay visible until Jeff reloads.
5. Build in this order: pad, structure (walls, posts), roofs, machines, belts, power (shed,
   outlets, wires), lights, signs.
6. Verify: list every piece, probe every top, check power, and photograph it with `view` from
   where a person would stand (take it twice: the first picture after a build often lags).
7. Log it in [fxmas-overnight.md](fxmas-overnight.md): what stands where, what was charged,
   what is owed.

## Parts the guide needs that may not be unlocked

Test each one with a dry run the first time it is needed. If the game refuses a part as
locked, use the guide's stand-in and add the part to Jeff's shop list:
- Windowed walls: a basic wall in that panel.
- Modern railing: a 1 m wall on the edge.
- Tilted walls: leave them out.
- Gates: a door wall.
- Metal barriers: 1 m walls.
- Vents and ladders: leave them out.

Glass roofs and windows need Silica. Lend it to Jeff from stock if he has none, and record the
loan.

Signs: the mod places a sign but can't write on it. Each sign is placed blank, and its name is
listed under the site for Jeff to type.

## The sites, in order

### 1. North research post (-520, 1704): rebuild to the guide's research post
- Keep the 3 × 3 pad (top 36.0). Everything on it is rebuilt.
- The approach is the ridge from the south. The module (3 × 2 bays, 24 × 16 m, two courses, a
  1 m parapet, a glass roof, 12 posts, 4 viewports) faces it across an apron, with its door
  under a porch on the module's centre line.
- Pad extensions per the outpost plan:
  - a front row for the threshold and the power shed;
  - a back row for the generator yard (burner and fuel box).
- Sign names: RESEARCH POST NORTH (module), POWER (shed).

### 2. East pod station (-100, 2276): rebuild 8 m or more back from the pod
- Crash-pod recipe: the pad's long axis points at the pod, and its near edge stays one bay from
  the wreck.
- A two-burner generator yard with its fuel box at the row head.
- The power shed sits between the yard and the pod. The pod's wire leaves the shed's back
  outlet on a pole beside the walk.
- A raised walk to the pod with guards, a cordon of 1 m walls on the edge facing the wreck, and
  a light at the walk's end.
- Sign names: POD STATION EAST, POWER.

### 3. North stair: guards
- Railings (or 1 m walls) on both sides of every flight and around the landing and summit pads
  (G9).

### 4. South trail and its waystation
- The stair climb (z -38 to -14) and the ramp run (z -37.5 to -51.5): switchbacks along the
  contours, equal flights, a landing every 4 m of rise (8 m at most), legs to footings, guards,
  and gate posts at both ends.
- The roadside workbench becomes the guide's rest stop, with a burner, a light and a fuel box.
- Sign names: WAYSTATION.

### 5. Caterium works (-905, 2824)
- Mining outpost recipe.
- A Miner Mk.1 on the pure node (-923, 2816) as the landmark. A portable miner must be crafted
  first; lend the parts if Jeff has none.
- One straight line: box, smelter, constructor, box, under an open portal shed at P+12.
- The research post's compact module for the MAM and workbench.
- A power shed at the entry, and a generator yard.
- The way down becomes foundation stairs with landings and guards.
- Sign names: CATERIUM WORKS, POWER.

- **Site, surveyed 2026-12-13:** a ledge at -46 to -47 (x -940..-878, y 2806..2856) with
  drops on the north, west and south. The plateau the Caterium Stair climbs to (-37) ends at a
  9 m cliff at x -874 beside the ledge's east edge (y 2832-2844). Jeff's setup there: MAM
  (-909, 2811), workbench (-906, 2832), smelter (-906, 2824), constructor (-896, 2830), an ore
  box (-903, 2820) and a quickwire box (-898, 2837, 745 Quickwire), a burner (-915, 2829), a
  pole, belts, and catwalk ramps and foundations to the small mesa north (-885, 2784). No miner.
- **Layout** (8 m cells; columns x -932, -924, -916, -908, -900, -892, -884; rows y 2812,
  2820, 2828, 2836, 2844, 2852). Pad top P = -45 on 2 m foundations (ground -45 to -47).
  - Way in from the east along row 2836: a head pad on the plateau (-868, 2836, top -37), a
    Foundation Stair (-876) down to a landing (-884, top -41), a second stair (-892) down to
    the pad at x -896. Two flights of 4 m (H = 8). Gate posts at both ends, guards.
  - Miner Mk.1 on the pure node (-923, 2816), turned so its output faces east: the landmark,
    with a street light at its foot.
  - Line east from the miner along y 2816: smelter, constructor, output box at the row end on
    the lane side, under a portal shed (posts at y 2808 and 2824, roof at P+12) over x
    -916..-892. The lane is the 8 m south of the line.
  - Research module (compact, 2 x 2 bays) at x -920..-904, y 2840..2856, door on its north
    face onto the approach row; MAM and workbench inside.
  - Power shed at the stair foot (-900, 2844); the generator yard (one burner, fuel box) at
    x -896..-880, y 2840..2856, bunded on its drop edges.
  - Jeff's machines are taken down (refunded, box contents to him) and rebuilt in this layout.

### 6. West salvage post (-1142, 1698)
- Crash-pod recipe beside the looted pod (-1220, 1669).
- The walkway becomes a raised inspection walk with legs and guards, ending 4 m short of the
  wreck.
- The two burners stay as the post's generator yard, and their pole's wire to the pod comes
  down.
- A compact module for the MAM and workbench, beside the walk.
- Sign names: SALVAGE POST WEST, POWER.

### 7. Quartz works (-910, 670)
- Mining outpost recipe on the existing miner. The crystal and silica constructors go in one
  line under a portal shed.
- The research post module for the MAM, workshop and workbench.
- A power shed at the top of the stair, and the stair rebuilt as a switchback with landings
  and guards.
- Sign names: QUARTZ WORKS, POWER.

### 8. Sulfur relay station (-1015, 935)
- Relay tower recipe: a lookout tower on a 2 × 2 bay pad, set back 8 m from the plateau edge,
  inside a compound of 1 m walls with a gate.
- The research post module, a power shed doubling as the equipment hut, and a generator yard.
- A stair up if the climb is a scramble.
- Sign names: SULFUR RELAY, POWER.

### Later
- The SAM mine's headframe and hoist house, after the hub.
- The hub's platform.
