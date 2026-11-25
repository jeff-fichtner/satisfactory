# Quickstart: validating the Advisor

How to prove the feature works on this machine, end to end. Tool names and shapes are in
[contracts/mcp-tools.md](contracts/mcp-tools.md); entities in [data-model.md](data-model.md).

## Prerequisites

- Node.js 26.13.1 (`node --version`).
- Satisfactory installed; its saves and blueprints on disk.
- For Stories 2 and 3: a world file for the current game build, written by
  `tools/world-data` (needs the .NET 10 SDK).

## Setup

```powershell
cd mcp
npm ci
Copy-Item .env.example .env
```

Fill `.env` with this machine's locations:

- `SATISFACTORY_INSTALL`: `D:\SteamLibrary\steamapps\common\Satisfactory`
- `SATISFACTORY_SAVE_DIRS`: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\<SteamId>` (more
  folders separated by `;`)
- `SATISFACTORY_BLUEPRINT_DIR`: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints`
- `SATISFACTORY_REPO_BLUEPRINTS`: the repo's `blueprints` folder
- `SATISFACTORY_WORLD_DATA`: the folder the extractor writes to

## Checks

1. **Gate**: `npm run check` passes (format, lint, typecheck, unit tests on fixtures).
2. **Fail loud**: with one variable removed, `npm start` exits at once with an error naming
   that variable.
3. **Real data**: `npm run test:real` passes: every real save reads or is reported
   unreadable with a reason; the largest reads in under 20 s; all blueprints index in under
   60 s; spot values match the game (current phase, coupons, one known belt).
4. **Register with Claude Code** (user scope). The server runs from source, so each new
   session gets the current code with no build step, and it reads the same `mcp/.env` as
   the real-data suite, so the settings live in one place (a missing `.env` stops Node at
   start with an error naming the file):

   ```powershell
   claude mcp add satisfactory --scope user -- node --env-file=C:/dev/games/satisfactory/mcp/.env C:/dev/games/satisfactory/mcp/node_modules/tsx/dist/cli.mjs C:/dev/games/satisfactory/mcp/src/server.ts
   ```

   `claude mcp get satisfactory` then shows it connected.

5. **In a new Claude Code session**, ask and expect:
   - "What saves do I have?" → the list, `grass_1.11` newest.
   - "What's built in my latest save, and what am I short on?" → counts and shortfalls,
     naming the save used.
   - "Where am I in the run?" → phase, delivered and remaining.
   - "Nearest unopened crash sites to my HUB?" → sites with loot and requirements.
   - "Show me the map around my main base, ground floor." → an image.
   - Save in game, ask again → the answer names the new autosave.

## What only the user can confirm

- That the map images read clearly (a visual judgment).
- That answers in a real play session are useful, not just correct.
