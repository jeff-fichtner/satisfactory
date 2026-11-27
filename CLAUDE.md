# Satisfactory

Factory plans, a blueprint library, and an MCP server that lets Claude read the game and,
in later stages, build in it. Standing choices are in [decisions.md](decisions.md); the
folder layout is in [README.md](README.md).

## Where the game lives on this machine
- Install: `D:\SteamLibrary\steamapps\common\Satisfactory` (Steam).
- Recipe and item data: `CommunityResources\Docs\en-US.json` in the install. C++ headers
  for mod work: `CommunityResources\Headers.zip`.
- Saves: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\<SteamId>\`; dedicated-server saves
  in `...\SaveGames\server\`.
- Blueprints: `%LOCALAPPDATA%\FactoryGame\Saved\SaveGames\blueprints\<SessionName>\`.
- Mod manager (SMM) config: `%APPDATA%\ficsit\` (`installations.json`, `profiles.json`).

These paths differ per machine. Code takes them from configuration and fails loudly when
one is missing or wrong; it never guesses a default.

## Working rules
- Saves, blueprints, game files and the mod manager's config may be changed, but only
  non-destructively: write beside the original or back it up first, write atomically,
  never delete what the user made without being asked, and report what changed.
- Saves and blueprints are binary; the parser is `@etothepii/satisfactory-file-parser`.
- The builder writes copies named `<session>_ai_<n>.sav` (`<session> AI <n>` in the load menu)
  beside the save they were built on, checked before they get their `.sav` name. It never
  changes the user's own saves.
- The Unreal/SML mod project lives outside this repo, on D:.
- Published Artifacts live in `artifacts/`.
- The MCP server (`mcp/`): `npm run check` is the gate; `npm run test:real` reads `mcp/.env` and
  the real saves. Its README has the settings and how it is registered with Claude Code.
- World data (`tools/world-data`) is extracted from the installed game for its build; extract
  again after a game update, or the builder refuses saves on the new build.

## Spec Kit
Features are specified with Spec Kit and the speckit engine (local plug, no tracker):
`.specify/`, `specs/`, and the `speckit-*` skills in `.claude/skills/`.

The engine's extensions are installed with `specify extension add --dev`, which writes
their skill files as symlinks into `.specify/extensions/*/.specify-dev/` (gitignored).
After any re-install, replace them with real files:

```
find .claude/skills -type l -exec sh -c 'cp "$1" "$1.tmp" && mv "$1.tmp" "$1"' sh '{}' ';'
```

A re-install is also the only way a `--dev` extension updates; `specify extension update`
skips them.
