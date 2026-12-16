# Build research: how experienced players construct in Satisfactory 1.0/1.1

Research for the live builder, gathered 2026-12-13. Each line is one technique with the source's
numbers. Tags: **(inferred)** = my reasoning from what I read, not stated by a source;
**(search summary)** = seen only in a search-result summary, page not opened; **(pre-1.0)** = source
predates 1.0, check before relying on it.

Coverage limits:
- **Reddit could not be read.** reddit.com refuses the fetch tool's user agent, and the redlib/libreddit
  mirrors were unreachable. Steam discussion threads stand in for the community voice.
- **YouTube gave titles only.** Video pages return no description to the fetch tool.
- **No source gives a "pillar every N foundations" rule.** The pillar rhythm below is inferred from a
  shared facade blueprint.

## 1. Design patterns in admired builds

### Framing and facades
- Break up flat walls with pillars, protruding foundations or inset windows, and give those pieces an accent colour (4netplayers).
- Two-layer walls: put plain interior walls tight around the machines, then build a separate exterior skin and decorate its outer face (4netplayers).
- Thinking only in flat planes is named as the biggest pitfall. Treat pillars, roofs and railings the same way as walls, with layered depth (4netplayers).
- A shared facade kit ("Building facade 1", Update 7) gives the parts mix of an admired facade:
  - 86 basic 4 m walls and 46 basic 1 m walls.
  - 80 small concrete pillars and 36 big concrete pillars.
  - 68 painted beams.
  - 56 2 m foundations, plus 1 m foundations in polished concrete (34), concrete (12) and asphalt (10), and 24 1 m half foundations.
  - Windows: 24 full-frame and 12 single.
  - Corners: Up Corner Ramps and Ramp Walls.
  - Finishing: 2 street lights, signs and a billboard.
  - Cost: almost all concrete (1,902 of 2,258 items).
- What that mix suggests **(inferred)**:
  - About one small pillar per 4 m wall panel, which is a vertical rhythm of one pillar per panel.
  - Big pillars at the corners or every few bays.
  - Painted beams as horizontal bands.
  - 1 m walls and 1 m foundations as sills, ledges and parapets that stick out from the wall plane.
- Windows or deliberate wall gaps let light in and frame views. Walls go on last, after the floor layout is settled (aphyr, pre-1.0).
- Players cite these looks:
  - Angled shapes with indented windows.
  - Corrugated-iron boxes with metal beams ("Australian shed").
  - Frames around refineries.
  - Pipes and beams used as decoration.

  (Steam: "good-looking yet functional factories", Steam: "inspiration".)
- Hide the logistics:
  - Run belts under a false floor or in a dedicated logistics section.
  - Show pipes under a glass foundation grid.
  - Make the logistics floors into horizontal bands on the outside of the building.

  (Steam threads.)
- Building with concrete foundations instead of walls alone keeps builds from looking "too flat". Spacing buildings out beats packing them in (Steam).
- Roof pieces come as FICSIT Roofs (flat, 1 m, 2 m and 4 m pitch, 6 coupons) and Roof Corners (inner and outer, 4 coupons). Tar, metal and glass roof materials come after (AWESOME Shop page). A TotalXclipse Steam guide on wall and roof design is referenced, but I did not read it.

### Making a base read as one design
- Use 1-3 main colours, with coloured pieces as accents (4netplayers).
- Keep one consistent theme across all builds. Builders named for this: Scalti, Kylo (Steam).
- Take the colour scheme from what is on the belts and pipes, and from the surroundings (Steam). Colour-code belts per item, for example blue for rods and green for wire (ludo.guide).
- Using the same material throughout reads as more cohesive (Choost blog, search summary).
- Machines in straight lines, with one flow direction for the whole base ("just about everything flows North") (Steam).
- Prefer odd foundation counts for a building's footprint (9, 11, 15), so the centre line runs through the middle of a tile. That gives a symmetric facade and entrance (aphyr, pre-1.0).
- Orient the building's flat edges toward the direction it will expand, and align them to shores or cliff edges (aphyr).
- Blueprints speed building up but make everything look uniform. Players vary the copies (Steam).

### Entrances
- Mark an entrance with a change in at least one of: level, surface, direction, light or view (aphyr).
- Parts:
  - Door Walls (centre door and side door): 2 coupons.
  - Gate Hole Wall and Automated Gate: 3 coupons.
  - All are 8 × 4 m wall panels. Door lights show red for locked and green for open or proximity (wiki Walls).
- Put ground-floor train stations at track level, with bridges where the track is raised (aphyr).
- Small "life" details, such as a truck stop beside the road, make an area feel lived-in (Steam).

### Stairs, walkways, catwalks, elevated paths
- Walkway and catwalk pieces:
  - Each piece is 4 m wide, 4 m long and 2 m high.
  - Pieces: straight, turn, T, cross and ramp; catwalks also have stairs.
  - They attach only to a foundation edge or wall edge, or to another walkway. Each foundation edge has 3 snap points.
  - Foundations can snap to walkways, which gives 2 m offsets.
  - Zoop places 10 at a time.

  (wiki Walkways.)
- Walkways snap onto the tops of Constructors (from the input side), Foundries, Refineries, Blenders, coal and fuel generators, train stations and others. Catwalks over machine rows let people watch the belts (wiki Walkways; video comment, search summary).
- A shared stackable stair tower ("Stackable Catwalk Staircase", 1.x):
  - One unit is 4 foundations long, 1 wide and 4 walls (16 m) tall.
  - It holds 8 catwalk stairs, 3 crossings, 2 corners, 1 T-junction and 2 Mk.1 wall outlets.
  - Units stack by overlapping the wall outlets.
- Building core (aphyr, pre-1.0):
  - One foundation tile holds a stairwell plus up to 9 lifts, hypertubes or pipes.
  - Cores are 1-2 tiles deep, or 2-3 tiles for a central core that serves two or more sides.
  - Emergency stairs go in the core, with a door on every floor.
- Ramps rise in steps of 1, 2 or 4 m per 8 m foundation, and double ramps 2, 4 or 8 m. A 3 m or 6 m floor gap gives a flat-looking or two-slope ramp; players fall back to ladders for those (Steam: "3m/6m ramps"; wiki).
- Elevated paths:
  - Away from the factory, raise belts and hypertubes to maximum height (aphyr).
  - Raise track at likely crossings (aphyr).
  - Shared highway kits come as separate "Straight" and "Pillar_Main" pieces (satisfactory-calculator library).

### Power poles and cable routing
- Pole limits (wiki Power Pole):
  - Mk.1: 4 connections, 7 m tall, Tier 0.
  - Mk.2: 7 connections, 8 m tall, MAM Caterium research.
  - Mk.3: 10 connections, 9 m tall, MAM Caterium research.
  - Lines reach up to 100 m. Leave one spare connection on each pole.
- Aiming a pole at a wall, or at the side or underside of a foundation, turns it into a Wall Outlet (wiki Power Pole). Wall Outlets Mk.1 cost 3 coupons (AWESOME Shop page).
- Community routing patterns (Steam "power wiring" thread):
  - Snap a wall outlet to the side of the foundation the machine stands on, so the wire runs inside the floor.
  - Put a ceiling outlet above each machine, linking the outlets along the ceiling to a wall outlet.
  - Run a steel beam across a machine row, with outlets facing down above each machine's connector.
  - Build a second floor under the main one to hide the outlets.
  - Between factories, run power under bridge sections, between the pillars.
  - Bake a wall outlet into machine blueprints so copies daisy-chain.
  - Give each machine its own pole.
- Put a pole beside each machine and daisy-chain, using 2 slots per pole for the chain (cheat sheet).
- Use one power path per logical unit, not a mesh. Put poles on the core's edge, or along the expansion axis between production rows (aphyr).

### Lighting
- Street Light: 10 m tall, 1 MW, 1 coupon. It needs Quickwire (MAM Caterium research), so it is not tier 0-4 milestone-only (wiki Street Light).
- Ceiling Light: 12 × 12 m piece, 2 MW, 3 coupons. Needs Tier 3 plus Quickwire. Controlled only through a Light Control Panel (2 coupons).
- Wall Mounted Flood Light: tilts 30-90° in 5° steps, 6 MW. Flood Light Tower: 34 m tall. Both need Tier 4 plus Quickwire, 5 coupons.
- Neon trick: strip a sign's text and background, turn on emission, and nudge it behind a wall edge (4netplayers). Signs need Quartz research first.
- Daylight: window bands; choose the window shape and consider the direction of the sun (4netplayers).

## 2. Grid and measurement habits

### Module sizes
- Foundation: 8 × 8 m, 1, 2 or 4 m thick.
- Walls: 8 m wide, 4 m (or 1 m) tall; the wiki lists 1 m in the thickness column.
- Big pillar: 4 × 4 × 4 m. Small pillar: 2 × 2 × 4 m.
- Catwalk: 4 × 4 × 2 m.
- Beam: 1 × 1 m section (Metal Beam 0.8 × 1 m), 1-40 m long.

(wiki.)

### World grid
- The world grid snaps to 800 cm horizontally and 100 cm vertically. Hold Ctrl when not aiming at another foundation (wiki Foundations / World grid).
- There is one grid, with a fixed origin, in cardinal orientation only. World-grid snapping rotates in 90° steps.
- Resource nodes are not on the grid. Extractors centre on the node.
- 1 m foundations:
  - Before 1.0 they sat 0.5 m off the grid; 1.0 fixed the vertical offset (wiki).
  - The habit that remains: anchor every new area with a 2 m or 4 m foundation, then attach 1 m pieces to it. Ramps and stairs that "almost reach" a platform are the symptom of a mismatch (wiki; Steam).
- Ctrl when placing a building snaps it in line with the adjacent building. Use it for straight belt lines (cheat sheet).

### Snap and nudge steps
- On foundations, structures snap in 1 m steps.
- Nudge: press H to lock the hologram, arrow keys move it 1 m, PgUp/PgDn move it vertically 1 m, and Ctrl halves the step to 0.5 m. It works in build mode and blueprint mode (wiki Build Gun).
- Rotation:
  - 45° steps by default.
  - Fine rotation of a foundation on a foundation: 5° steps per the Foundations page, 10° per the Build Gun page (the wiki contradicts itself).
  - Free-standing foundations rotate in 5° steps (cheat sheet).
- Zoop: up to 10 pieces, one dimension at a time. Pieces: foundations, ramps (diagonally too), walls, roofs, railings, walkways, pillars, beams, stackable poles and supports. Not machines or blueprints.

### Floor heights (aphyr, pre-1.0)
- Constructor and assembler floors: 3 walls (12 m).
- Manufacturer floors: 4 walls (16 m).
- Refinery floors: 8 walls (32 m).
- He suggests 4 walls minimum, so constructors can later be swapped for assemblers.
- Use thin foundations between floors.

### Machine sizes (W × L × H, wiki)
| Machine | Size |
|---|---|
| Smelter | 5 × 10 × 8.5 m |
| Constructor | 8 × 10 × 8.5 m |
| Assembler | 9 × 16 × 11 m |
| Foundry | 10 × 10 × 9 m |
| Manufacturer | 18 × 20 × 12 m |
| Refinery | 10 × 22 × 30 m (complex clearance; walkways and pipes may pass through its open space) |

What follows from those sizes **(inferred)**:
- A 2-wall (8 m) storey is too low even for smelters and constructors (8.5 m).
- 12 m clears assemblers with 1 m spare.
- A constructor overhangs one foundation lengthwise (10 m > 8 m), so it needs 1 × 2 tiles.

### Spacing
- Leave a 1-, 2- or even 3-foundation gap between machines for belts, lifts and power (cheat sheet).
- Leave at least 1 tile between zones and along walls; 2 is better (aphyr).
- Leave one empty foundation lane between production bays, which are 4×8 or 8×8 foundations each. Inputs enter on one short side, outputs leave from the opposite side (xgamingserver, hosting-company blog).
- A factory site should be at least about 11×11 tiles. A train station manifold needs at least 10 tiles on one axis (aphyr).
- Pillar spacing: **no source states one.** Use the facade-kit rhythm above (inferred): one small pillar per 8 m wall panel, big pillars at corners and bay lines.

### Belts
- A 90° belt turn needs 2 snap positions in each direction, about 2 × 2 m (cheat sheet: "2 click turn radius").
- Conveyor Pole height: 1, 3, 5 or 7 m. Stackable poles: 3 m at the ground, +2 m per pole stacked above (wiki).
- Stack belts vertically, one level per material. Put splitters or mergers at the corners (aphyr).
- Keep lifts in 1-2 riser columns (xgamingserver). Lift chase: 3 holes per wall, in the same position on every floor (aphyr).

### Uneven terrain
- Placing the foundations:
  - Only the first foundation goes on the ground; the rest attach to it.
  - Foundations placed low, or on slopes, show terrain and grass clipping through. Fix it by building higher.
  - There is no physics, so pillars underneath are purely visual and removing supports leaves things floating.

  (wiki Foundations.)
- Ramps zoop diagonally with no flat piece between them (wiki). Up Corner Ramps have no clearance box, so they can cover gaps around lifts and pipes.
- Large factories go on a raised platform and small ones can sit on the ground (Steam, search summary).
- Use thicker foundations where the ground is very uneven, for example under power towers (Steam, search summary).
- To place a blueprint over terrain: build a foundation in the air first, stamp the blueprint onto it, then add pillars down to the ground (Steam, search summary).

## 3. Early-game-friendly techniques (tier 0-4)

### What milestones give (wiki Milestones)
- Tier 0: Power Pole, Conveyor Pole, belts, Storage Container.
- Tier 1:
  - Foundations 8 m × 1, 2 and 4 m, and ramps 1, 2 and 4 m.
  - Basic Wall 4 m and Basic Wall 1 m.
  - Lookout Tower.
  - Splitter, merger and lift.
- Tier 2: Stackable Conveyor Pole.
- Tier 3: Pipeline Support.
- Tier 4:
  - Stackable Pipeline Support.
  - Power Tower and Power Tower Platform.
  - Hypertube supports.
  - Industrial Storage Container.
  - Blueprint Designer Mk.1.

Nothing else structural comes from milestones: pillars, walkways, windows, doors, roofs, beams, lights and railings all come from the **AWESOME Shop**.

### The AWESOME Shop is reachable early
- The AWESOME Sink unlocks at Tier 2. The first 3 coupons cost 500 points each (wiki AWESOME Sink).
- Cheap packs whose parts cost only concrete or iron (coupon prices from the wiki AWESOME Shop page; that the parts cost only concrete or iron is **inferred** from the wiki cost tables):
  - Metal Pillar Set and Concrete Pillar Set: 2 coupons each.
  - Door Walls: 2.
  - Foundation Stairs Set: 2.
  - Inverted Ramp Set: 2.
  - Industrial Railing and Modern Railing: 1 each.
  - Road Barrier: 1.
  - Conveyor Wall Mount, Ceiling Mount, Wall Hole and Floor Hole: 1 each.
  - Concrete Foundation Material and Concrete Wall Material: 3 each.
  - Factory Ladder: 3.
  - Half Foundation Set: 4.
  - Ramp Wall Bundle: 4.
  - Industrial Walkways and Modern Catwalks: 5 each.
- Round Concrete Beam: costs 1 Concrete per metre, so it is the one beam with no steel (wiki Beams; it comes in the Beam Expansion Pack, 4 coupons).

### Looks from milestone parts alone (all inferred)
- **Plinth and podium.** Stack 4 m foundations under the factory floor and enter it by ramp. This also stops terrain clipping.
- **Wall rhythm with basic walls only.**
  - Run 4 m walls with a 1 m wall course on top as a parapet or band.
  - Leave deliberate one-panel gaps as "windows", repeated at a fixed interval.
  - Set some panels back by 1 m with nudge, for depth.
- **Ledges and eaves.** Put 1 m foundations at each floor line, sticking out 1-2 m past the wall plane with nudge.
- **Rhythm from logistics.** Use evenly spaced conveyor poles and stackable poles along a wall line, at a fixed interval such as one per 8 m panel.
- **Landmark.** A Lookout Tower at an entrance or corner.

### Looks that need later unlocks or coupons
| Look | What it needs |
|---|---|
| Windows (all windowed and steel-framed walls) | Silica, so Quartz research (inferred); 6 coupons per pack |
| Signs and glowing-sign neon | Quartz research |
| Street lights | Quickwire, from Caterium research; 1 coupon |
| Ceiling lights | Tier 3 plus Quickwire |
| Flood lights | Tier 4 plus Quickwire |
| Steel and painted beams, H, shelf and cross beams | Steel Beam, so Tier 3 |
| Frame foundations, frame walls, glass frame foundation, Frame Pillar Set | Structural Frame Set, 10 coupons; frame pillars also need steel |
| Grip Metal and Steel Wall materials | Steel |
| Coated Concrete | Plastic (inferred: oil tier) |
| Glass roofs | 5 coupons, after FICSIT Roofs |
| Billboards | Advanced Steel Production |
| Mk.2 and Mk.3 power poles and outlets | Caterium research |
| Quarter pipes, corner ramps, tilted walls | Coupons only (quarter pipes 6-7, corner ramps 5, tilted walls 5); parts cost concrete plus iron plate |

## 4. Blueprints

### Designer sizes
| Mark | Unlock | Build volume | Foundations |
|---|---|---|---|
| Mk.1 | Tier 4 | 32 × 32 × 32 m | 4 × 4 |
| Mk.2 | Tier 6 | 40 × 40 × 40 m | 5 × 5 |
| Mk.3 | Tier 9 | 48 × 48 × 48 m | 6 × 6 |

- Sources for the build volumes:
  - The wiki intro, and its Patch 1.0 notes ("5x5 or 40m3", "6x6 or 48m3").
  - satisfactory-calculator (Mk.1: 32 m cube; overall 42 m).
  - xgamingserver.
- The wiki infobox instead lists 40/48/56 m wide and 34/42/50 m high. These are probably the outer frame, not the build volume **(inferred)**.
- Everything must sit fully inside the boundary frame. Pillars may partly cross the edge.
- Cannot go into any designer:
  - HUB and Space Elevator.
  - Miners, water and oil extractors, resource well pressurizers, geothermal generators.
- Mark-restricted buildings:
  - Mk.2 and up: train station, freight platforms, particle accelerator, alien power augmenter.
  - Mk.3 only: quantum encoder, nuclear plant.

### What the community shares (satisfactory-calculator library)
- The library's categories:
  - Architecture
  - Power lines
  - Complete factory
  - Exterior decorations
  - Interior decorations
  - Pipes system
  - Tracks system
  - World Grid Aligned
  - Modded
- Most downloaded:
  - Compact production modules, with the rate in the name ("Early game Modular Frame Factory 9.5 per minute", "Iron Rod Factory - 240/min Mk1").
  - Vertical splitters and mergers, one per belt mark (Mk.1-Mk.6).
  - Power plants ("Coal power plant 2700MW").
  - Furniture.
- Architecture kits:
  - Facade kits with corner and extension pieces.
  - Stackable stair towers.
  - Miner covers and shells.
  - Tunnels and tunnel entrances.
  - Train beam bridges (L, R and MID pieces).
  - Highway kits (Straight plus Pillar_Main).
  - Rail interchanges.
- Naming convention: product, rate, belt mark, and variant pieces (L, R, MID, Straight, Pillar, Corner).

### Conventions for making blueprints snap together
- A blueprint's snap point is its centre, aligned to the grid. The designer floor is a 1 m grid, like a foundation.
- Blueprints snap to foundation sides (hold Snap-To-Guidelines to override) and to walls (wiki, patches 0.7).
- Blueprints that contain foundations do not world-grid-snap. The usual fix: place one foundation with Ctrl on the world grid, snap the blueprint to it, then delete that foundation (Steam, 2023).
- Belts, pipes and rails do not join across blueprints:
  - Build them with a gap at the edges and connect by hand after placing (Steam, 2024).
  - The wiki describes an Auto-Connect mode for belts, pipes and rails in blueprints (search summary).
- Height adjustment (Steam, 2024): aim the blueprint at a pillar, or use 4 m foundations. The vertical nudge on PgUp/PgDn now covers this (wiki Build Gun).
- Bake a hidden snap point into decorative blueprints. Example: a conveyor pole at its lowest height, centred inside a decorative floor hole, so belts snap to the blueprint ("Conveyor Floor Hole-in-the-wall").
- Bake power in: a wall outlet in each machine blueprint, so copies daisy-chain (Steam). In the stair tower, overlapping outlets act as the stacking key.
- The designer can make curved foundation sections, which reduces z-fighting (wiki).

## 5. Common mistakes that make builds look bad
- **Flat box.** Walls in one plane, with no pillars, protrusions or inset windows (4netplayers). Video titles aim at "escaping boring box factories" (search summary).
- **Cramming.** Too little space between machines, which leads to spaghetti belts and nowhere to walk. Leave 1-3 foundation gaps (cheat sheet; Steam; Primagames, search summary).
- **Spaghetti and crossing belts.** Belts at odd angles, with inputs and outputs on the same edge (xgamingserver; aphyr).
- **Z-fighting.** Coplanar overlapping pieces flicker. Players remove it as a finishing step: offset one piece by a step, use concrete (said to flicker less), or use designer-made curves (Steam; wiki; search summary).
- **Grid mismatch.** Mixing 1 m-anchored and 2/4 m-anchored areas, so stairs and ramps stop short. Ramps forced into 3 m or 6 m gaps (wiki; Steam).
- **Terrain clipping.** Foundations laid low on slopes, with grass poking through (wiki).
- **Cable mess.** Power lines crisscrossing the room, when they could run through floors, ceilings, beams or outlets (Steam).
- **Too many colours or materials.** Keep 1-3 main colours, with accents on trim (4netplayers).
- **Walls too early.** Cladding before the layout is settled (aphyr).
- **Copy-paste sameness.** Identical blueprints repeated without variation (Steam).

## Sources (pages actually read)
Official wiki (satisfactory.wiki.gg):
- [Blueprint Designer](https://satisfactory.wiki.gg/wiki/Blueprint_Designer)
- [World grid](https://satisfactory.wiki.gg/wiki/World_grid) (this redirects into Foundations)
- [Foundations](https://satisfactory.wiki.gg/wiki/Foundations)
- [Ramp](https://satisfactory.wiki.gg/wiki/Ramp) (this also redirects into Foundations)
- [Walls](https://satisfactory.wiki.gg/wiki/Walls)
- [Pillars](https://satisfactory.wiki.gg/wiki/Pillars)
- [Walkways](https://satisfactory.wiki.gg/wiki/Walkways)
- [Catwalk Stairs](https://satisfactory.wiki.gg/wiki/Catwalk_Stairs) (this redirects into Walkways)
- [Beams](https://satisfactory.wiki.gg/wiki/Beams)
- [Conveyor Pole](https://satisfactory.wiki.gg/wiki/Conveyor_Pole)
- [Power Pole](https://satisfactory.wiki.gg/wiki/Power_Pole)
- [Street Light](https://satisfactory.wiki.gg/wiki/Street_Light)
- [Build Gun](https://satisfactory.wiki.gg/wiki/Build_Gun)
- [Build clearance](https://satisfactory.wiki.gg/wiki/Build_clearance)
- [AWESOME Shop](https://satisfactory.wiki.gg/wiki/AWESOME_Shop)
- [AWESOME Sink](https://satisfactory.wiki.gg/wiki/AWESOME_Sink)
- [Milestones](https://satisfactory.wiki.gg/wiki/Milestones) (first 100k characters)
- Machine pages:
  - [Smelter](https://satisfactory.wiki.gg/wiki/Smelter)
  - [Constructor](https://satisfactory.wiki.gg/wiki/Constructor)
  - [Assembler](https://satisfactory.wiki.gg/wiki/Assembler)
  - [Foundry](https://satisfactory.wiki.gg/wiki/Foundry)
  - [Manufacturer](https://satisfactory.wiki.gg/wiki/Manufacturer)
  - [Refinery](https://satisfactory.wiki.gg/wiki/Refinery)

satisfactory-calculator.com:
- [Blueprint Designer Mk.1](https://satisfactory-calculator.com/en/buildings/detail/id/Build_BlueprintDesigner_C/name/Blueprint+Designer)
- Blueprint library views:
  - [Index](https://satisfactory-calculator.com/en/blueprints)
  - [Most downloaded](https://satisfactory-calculator.com/en/blueprints/index/index/sortBy/nbDownload)
  - [Architecture](https://satisfactory-calculator.com/en/blueprints/index/index/idC/1/category/Architecture)
  - [World Grid Aligned](https://satisfactory-calculator.com/en/blueprints/index/index/idC/800/category/World+Grid+Aligned)
- Blueprints:
  - [Building facade 1](https://satisfactory-calculator.com/en/blueprints/index/details/id/3150/name/Building+facade+1)
  - [Stackable Catwalk Staircase](https://satisfactory-calculator.com/en/blueprints/index/details/id/2638/name/Stackable+Catwalk+Staircase)
  - [Conveyor Floor Hole-in-the-wall](https://satisfactory-calculator.com/en/blueprints/index/details/id/4041/name/Conveyor+Floor+Hole-in-the-wall)

Steam community discussions (Satisfactory):
- [Good-looking yet functional factories](https://steamcommunity.com/app/526870/discussions/0/595138831417677744)
- [Where do you get design inspiration](https://steamcommunity.com/app/526870/discussions/0/4511003232656549314)
- [Power wiring / hiding cables](https://steamcommunity.com/app/526870/discussions/0/3821910883984082189)
- [3 m and 6 m ramps](https://steamcommunity.com/app/526870/discussions/0/4031348273664779151)
- [Blueprints not snapping together](https://steamcommunity.com/app/526870/discussions/0/4845399912172049094)
- [Blueprint foundations vs world grid](https://steamcommunity.com/app/526870/discussions/0/3729575905274882214)

Guides and blogs:
- [aphyr: A Satisfactory Way of Building](https://aphyr.com/posts/351-a-satisfactory-way-of-building) (2020, updated 2022; pre-1.0)
- [4netplayers: Satisfactory factory decor, light and building methods](https://www.4netplayers.com/en/blog/satisfactory/satisfactory-factory-decor-light-building-methods)
- [xgamingserver: Satisfactory factory layout tips](https://xgamingserver.com/blog/satisfactory-factory-layout-tips/) (hosting-company blog; one internal inconsistency)
- [Satisfactory Cheat Sheet (michaelangel007)](https://michaelangel007.github.io/satisfactory_cheat_sheet) (targets 1.0)
- [ludo.guide: factory aesthetics and organization](https://www.ludo.guide/guide/satisfactory/side-quests-activities/factory-aesthetics-organization) (general only)

YouTube, titles only (the descriptions could not be fetched):
- [Satisfactory Building Tips: Make Your Factories Beautiful!](https://www.youtube.com/watch?v=zQJC52f8WMI)
- [30 NEED To Know Build Tips In Satisfactory](https://www.youtube.com/watch?v=H2IgXCzHkwo)
- [7 Pro Design Tips I Learned From Touring Factories](https://www.youtube.com/watch?v=FeroE_hbawc)
- [Beginner Factory Design Tips - Satisfactory 1.2](https://www.youtube.com/watch?v=svd3xkX8cuU)
- [12 Awesome tips to Cleaner, Beautiful Factories](https://www.youtube.com/watch?v=EOiW7T8-XTA)
- [EASY TIPS to Improve Factory EXTERIOR](https://www.youtube.com/watch?v=yHxiGWj8aN8)
- [How to build a Modular Factory - Tips & tricks](https://www.youtube.com/watch?v=fbz2KVlbIe0)
- [4 MUST HAVE basic build techniques (Satisfactory 1.0)](https://www.youtube.com/watch?v=rWZG_40R9mU)

Could not be read: Reddit r/SatisfactoryGame (fetch blocked, mirrors down) and the PC Gamer articles (bodies truncated).
