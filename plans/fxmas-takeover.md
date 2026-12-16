# fxmas: Claude plays the save

Jeff, 2026-12-14: "now that dimensionals are there, i want you to take over for this save. since
you can drive story points, i want you to make a screenshot filled audit of you walking through
all the steps of the game. assume if it exists and is made and lives in a chest you can build
with it or put it somewhere. to one off build stuff just build one off assemblers or what not to
build parts you need finite amount of etc. just play the game. don't work if usage is over 95%
for the 5 hour limit but run as far as you can. i'll restart and check in periodically if
something big is needed or a restart etc".

## How it is played
- Straight: every building, milestone, phase and research is paid from what the factories make
  and what lies in boxes. No cheat rules (`set_game_rules`), no `progress unlock`, no free items.
  A bench craft takes its ingredients (small amounts only; machines make bulk).
- Progression through the live mod's `progress` (milestones, MAM, hard drives, space elevator)
  and `progression` / `schematics` to read it.
- Hard drive picks are made here, with the reason in the audit.
- The player moves one way, to where the work is, when a build needs the ground near him.
- The audit: [fxmas playthrough audit](https://claude.ai/artifact/PhPpv4wnTNT7fgdiQN8sks), files
  in `artifacts/fxmas-playthrough/` (slug b7ccde50-8422-49fb-aaf8-b666adfbeb00). Each step is an
  entry in `entries.json` with pictures in `img/` (PNG from `look`, made JPEG by
  `tools/live-build/to-jpeg.ps1`); republish with `publish_files`, naming only the files changed.
- Builds go through the runner (`tools/live-build/RUNBOOK.md`) and are logged in
  [fxmas-overnight.md](fxmas-overnight.md) with their cost.

## The ladder
1. Power: the coal plant is the limit (225 MW, about 210 drawn).
   - Done: shards on the water pump (150%), coal miner (150%), one generator (200%): +75 MW.
   - Next: a second water extractor at the plant, then the 5 shards left on generators
     (about +150 MW).
2. Smart Plating to the elevator: the stitched-plate assembler's wire box refilled; Smart
   Plating collected from the assembler and paid in by hand until the hidden belt exists.
3. Frame works: box-fed assemblers on the meadow south-west of the HUB (flat, z -38), making
   Reinforced Iron Plate and Modular Frame from the yard's stock.
4. Steel works at the pure coal node (-661, 2969) with the iron nodes east of it: foundries,
   beams, pipes. Needs 20 Modular Frame for two foundries.
5. FICSIT Blueprints (100 Modular Frame, 200 Steel Beam), then the rest of tier 4.
6. Phase 2: 1000 Smart Plating, 1000 Versatile Framework, 100 Automated Wiring.
7. MAM: the six hard drives, then cheap research (Zipline, Nutritional Inhaler).

## Progress
- 2026-12-14, 21:52 (the save the crash left): 12 milestones bought, Advanced Steel Production
  part-paid, 713 MW of coal power, five of six hard drives read and picked, the frame works, frame
  triple, rotor cell, Smart Plating line, plate press and steel works running.
- Next: finish the framework works (third foundry, Mk.2 trunk), Advanced Steel Production, Vehicular
  Transport, more power (the east bank's miner can feed two more generators; water is nearly
  spent), then the rest of tier 4 and Phase 2. Versatile Framework is the slow part: 1000 need
  6000 Steel Beam.
- 2026-12-15, 12:36 (the last autosave before the crash): three elevator phases sent, tiers 1-8 open, 32 of 42
  milestones bought, 11,460 MW. Phase 4 still wants 383 Assembly Director System, 252 Magnetic Field
  Generator, 250 Thermal Propulsion Rocket and 100 Nuclear Pasta.
- Next: 50 Turbo Motor for the first Particle Accelerators, the pasta works, then the rockets. Directors
  pay both the elevator and, through the sink, the coupons for Turbo Motors, Copper Powder and Pressure
  Conversion Cubes. Five milestones of the open tiers wait until Encased Beams, Heavy Modular Frames and
  Computers have slack; tier 9 waits for phase 4.
