import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, relative } from 'node:path';
import { Parser, type Blueprint } from '@etothepii/satisfactory-file-parser';

/**
 * The user's blueprints: the game's blueprint folder (one subfolder per session) and the repo's
 * library (library, wip and imported, with subfolders). A blueprint is a pair of files, `Name.sbp`
 * and `Name.sbpcfg`. Its key is its name, or `place/name` to pick one place: a session folder, or
 * `library`, `wip` or `imported`. A name found in several places with different contents is
 * refused, listing the places to choose from; the same contents in several places is one
 * blueprint.
 */

export interface BlueprintFile {
  /** `session/name` for the game's folder, `library/...`, `wip/...` or `imported/...` for the repo's. */
  key: string;
  name: string;
  /** The .sbp file. */
  path: string;
}

export class BlueprintError extends Error {
  override name = 'BlueprintError';
}

function walk(folder: string, deep: boolean): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((entry) => {
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) return deep ? walk(path, true) : [];
    return entry.toLowerCase().endsWith('.sbp') ? [path] : [];
  });
}

/** Every blueprint in the game's folder and the repo's library. */
export function listBlueprints(gameDir: string, repoDir: string): BlueprintFile[] {
  const files: BlueprintFile[] = [];
  for (const session of existsSync(gameDir) ? readdirSync(gameDir) : []) {
    const folder = join(gameDir, session);
    if (!statSync(folder).isDirectory()) continue;
    for (const path of walk(folder, false)) {
      const name = basename(path, '.sbp');
      files.push({ key: `${session}/${name}`, name, path });
    }
  }
  for (const path of walk(repoDir, true)) {
    const name = basename(path, '.sbp');
    const place = relative(repoDir, path).split(/[\\/]/)[0] ?? '';
    files.push({ key: `${place}/${name}`, name, path });
  }
  return files;
}

/** The one blueprint a key names. */
export function findBlueprint(gameDir: string, repoDir: string, key: string): BlueprintFile {
  const wanted = key.toLowerCase().replace(/\.sbp$/, '');
  const all = listBlueprints(gameDir, repoDir);
  const matches = all.filter((b) => b.key.toLowerCase() === wanted || b.name.toLowerCase() === wanted);
  const first = matches[0];
  if (first === undefined)
    throw new BlueprintError(
      `No blueprint named "${key}" in the game's blueprint folder or the repo's library.`,
    );
  const contents = readFileSync(first.path);
  const differ = matches.filter((b) => !readFileSync(b.path).equals(contents));
  if (differ.length > 0)
    throw new BlueprintError(
      `"${key}" is in several places with different contents: ${matches.map((b) => b.key).join(', ')}. Name one as place/name.`,
    );
  return first;
}

/** Reads a blueprint's pair of files. */
export function readBlueprint(file: BlueprintFile): Blueprint {
  const config = file.path.replace(/\.sbp$/i, '.sbpcfg');
  if (!existsSync(config)) throw new BlueprintError(`Blueprint "${file.key}" has no .sbpcfg file beside it.`);
  return Parser.ParseBlueprintFiles(
    file.name,
    new Uint8Array(readFileSync(file.path)).buffer,
    new Uint8Array(readFileSync(config)).buffer,
  );
}
