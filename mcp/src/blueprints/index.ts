import { existsSync, readFileSync } from 'node:fs';
import { BlueprintHeader, BlueprintReader, Parser } from '@etothepii/satisfactory-file-parser';
import { listBlueprints } from '../build/blueprints.js';
import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf } from '../save/parse.js';
import { refClass } from '../save/props.js';

/**
 * The blueprint library: every blueprint in the game's blueprint folder (one place per session)
 * and the repo's library, by name, with every place it is found: its description, build cost,
 * the recipes its machines run and what they make (read whole, a few milliseconds each), from its
 * first copy with both files. Copies missing their description file are listed; a blueprint with
 * no copy that has both is incomplete, with its cost from its header alone, and one that cannot be
 * read at all is incomplete and empty. Search is by a word in the name or
 * description, or by an item its machines make.
 */

export interface BlueprintEntry {
  /** Its name, the file name without extension. */
  key: string;
  /** Every place it is: `session/name` or `library/...`, `wip/...`, `imported/...`. */
  locations: string[];
  /** Whether every copy has the same contents. */
  identical: boolean;
  /** Whether a copy with both its files reads whole. */
  complete: boolean;
  /** Copies missing their description file. */
  incomplete: string[];
  description: string;
  recipes: string[];
  /** Items its machines make. */
  produces: string[];
  cost: ItemAmount[];
}

const repoPlaces = new Set(['library', 'wip', 'imported']);

/** Whether a location is in the repo's library rather than a game session folder. */
export function inRepo(location: string): boolean {
  return repoPlaces.has(location.slice(0, location.indexOf('/')));
}

function readEntry(
  path: string,
  catalog: Catalog,
): Omit<BlueprintEntry, 'key' | 'locations' | 'identical' | 'incomplete'> {
  const config = path.replace(/\.sbp$/i, '.sbpcfg');
  const bytes = (p: string): ArrayBuffer => new Uint8Array(readFileSync(p)).buffer;
  try {
    if (!existsSync(config)) {
      const header = BlueprintHeader.Parse(new BlueprintReader(bytes(path)));
      return {
        complete: false,
        description: '',
        recipes: [],
        produces: [],
        cost: header.itemCosts.map(([ref, amount]) => ({ item: classOf(ref.pathName), amount })),
      };
    }
    const blueprint = Parser.ParseBlueprintFiles(path, bytes(path), bytes(config));
    const recipes = [
      ...new Set(
        blueprint.objects
          .map((o) => refClass(o, 'mCurrentRecipe'))
          .filter((r): r is string => r !== undefined && catalog.recipes.has(r)),
      ),
    ];
    return {
      complete: true,
      description: blueprint.config.description,
      recipes,
      produces: [
        ...new Set(recipes.flatMap((r) => catalog.recipes.get(r)?.products.map((p) => p.item) ?? [])),
      ],
      cost: blueprint.header.itemCosts.map(([ref, amount]) => ({ item: classOf(ref.pathName), amount })),
    };
  } catch {
    return { complete: false, description: '', recipes: [], produces: [], cost: [] };
  }
}

export function indexBlueprints(gameDir: string, repoDir: string, catalog: Catalog): BlueprintEntry[] {
  const byName = new Map<string, { key: string; files: { location: string; path: string }[] }>();
  for (const file of listBlueprints(gameDir, repoDir)) {
    const id = file.name.toLowerCase();
    const entry = byName.get(id) ?? { key: file.name, files: [] };
    entry.files.push({ location: file.key, path: file.path });
    byName.set(id, entry);
  }
  return [...byName.values()]
    .map(({ key, files }) => {
      const paired = (f: { path: string }): boolean => existsSync(f.path.replace(/\.sbp$/i, '.sbpcfg'));
      const best = files.find(paired) ?? files[0];
      const read = best === undefined ? readEntry('', catalog) : readEntry(best.path, catalog);
      const contents = best === undefined ? undefined : readFileSync(best.path);
      return {
        key,
        locations: files.map((f) => f.location).sort((a, b) => a.localeCompare(b)),
        identical: files.every((f) => contents !== undefined && readFileSync(f.path).equals(contents)),
        ...read,
        incomplete: files
          .filter((f) => !paired(f))
          .map((f) => f.location)
          .sort((a, b) => a.localeCompare(b)),
      };
    })
    .sort((a, b) => a.key.localeCompare(b.key));
}

/** Blueprints matching a word in the name or description, an item they make, or both. */
export function searchBlueprints(
  entries: BlueprintEntry[],
  query: { text?: string | undefined; produces?: string | undefined },
): BlueprintEntry[] {
  const text = query.text?.toLowerCase();
  return entries.filter(
    (e) =>
      (text === undefined ||
        e.key.toLowerCase().includes(text) ||
        e.description.toLowerCase().includes(text)) &&
      (query.produces === undefined || e.produces.includes(query.produces)),
  );
}
