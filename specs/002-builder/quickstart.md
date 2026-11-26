# Quickstart: Builder

How to prove the builder works end to end. Settings are the advisor's (`mcp/.env` for the
real-data suite; the Claude Code registration for the live server). No new settings.

## 1. Gate

From `mcp/`: `npm run check`. It runs format, lint, typecheck, the unit tests (including the
builder's, which write copies into temporary folders only) and the extractor's unit tests.

## 2. World and buildables data

Re-extract after a game update, so the world file holds the buildables section:
`dotnet run --project tools/world-data -c Release -- extract` (reads `SATISFACTORY_INSTALL`,
writes `world-<build>.json` into `SATISFACTORY_WORLD_DATA`). Expected: the summary lists the
buildable count beside nodes and crash sites, with no new problems.

## 3. Real-data suite

From `mcp/`: `npm run test:real`. The builder's real tests build copies of the newest real
save into a temporary folder and read them back; the save folder is untouched (its file list,
sizes and times are compared before and after).

## 4. In the game (the user)

Once per new kind of thing (first standalone machine, first floor, first connected line,
first power plant, first stamped blueprint):

1. Save your own game.
2. Ask Claude for the build; review the preview; say "build".
3. Load the copy it names (`<session> AI <n>`) from the session's load menu.
4. Confirm: it loads; things stand where the preview showed; belts carry and machines run;
   floors look right. Then load your own save again.

## Expected results

- Every copy's read-back check passes before it appears in the load menu.
- The advisor's `production_rates` on a copy matches the layout's planned rates.
- The user's own saves are byte-for-byte unchanged.
