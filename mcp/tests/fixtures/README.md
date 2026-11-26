# Test fixtures

Small real saves and blueprints from the user's own games, and a trimmed copy of the
game's data export. They are generated, not edited by hand:

- `npx tsx --env-file=.env scripts/make-fixtures.ts` rebuilds the saves and blueprints listed
  in `manifest.json`. Account identifiers (platform account id, offline id, player name, the
  identity strings in the save header and in map markers) are scrubbed, and each file is read
  back and checked before it is kept.
- `npx tsx --env-file=.env scripts/make-docs-sample.ts` rebuilds `docs-sample.json`.
- `npx tsx --env-file=.env scripts/make-game-objects.ts` rebuilds `game-objects.json`. An object
  that carries any account identifier is refused rather than scrubbed.

## Saves

| Fixture | Source save | What it is |
|---|---|---|
| `early.sav` | `grass_1.11_100326-212854` | Start of the `grass_1.11` run (27 minutes played), save version 52 |
| `early-later.sav` | `grass_1.11_120326-224904` | Same session two days later, for comparing saves |
| `mid.sav` | `grass_1.11_150326-232600` | Same session, mid game |
| `v12-start.sav` | `space elevator next day air 1.2_autosave_0` | Start of a run on game version 1.2, save version 60 |
| `v12-tier1.sav` | `space elevator next day air_120826-225210` | A run on game version 1.2 at 1¾ hours, save version 60: Tier 1 unlocked, with miners, smelters, constructors, belts, power and foundations built |
| `new-run.sav` | `bot_test_251126-210940` | The current run at game build 520140 (the world sample's build), save version 60: nothing built or unlocked yet |

## Blueprints

| Fixture | Source |
|---|---|
| `blueprints/grass_1.11/120 Iron Rod-Plate` | 10 smelters, 14 constructors; 300 iron ore in, 120 rods and 120 plates out |
| `blueprints/grass_1.11/4x4 Reinforced Plates 5pm` | reinforced plate block |
| `blueprints/grass_1.11/4x4 Rotor 5pm` | rotor block |
| `blueprints/grass_1.11/Assembler LTR mk3` | one assembler module |
| `blueprints/grass_1.11/Bus 1` | a belt bus section |
| `blueprints/grass_1.1/120 Iron Rod-Plate` | the same name from another session, for comparing copies |

## Game objects

`game-objects.json` holds real objects copied from `grass_1.11_autosave_0` (save version 60,
build 502094): one each of a straight belt, lift, splitter, merger, power pole, wire, miner,
smelter, constructor, biomass burner and storage container, each with every component it owns,
and the lightweight type entry and first instance of the 8×4, 8×2 and 8×1 foundations, the 8×4
wall and a roof. Tests compare what the builder writes against these.

## Account identifiers

Checked 2026-11-26 when they were made: `new-run.sav` and `v12-tier1.sav` were each scrubbed of 8
identifiers and re-read clean; `game-objects.json` holds no object carrying one.

## Expected values

Each test that pins a value from a fixture states where the value comes from (a hand count
of the fixture's objects, the game data, or the user confirming it in game).
