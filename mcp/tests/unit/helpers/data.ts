import { join } from 'node:path';
import { loadCatalog, type Catalog } from '../../../src/gamedata/catalog.js';
import { readSave, type RawSave } from '../../../src/save/parse.js';
import { fixturesDir } from './env.js';

let catalog: Catalog | undefined;
const saves = new Map<string, RawSave>();

export type FixtureSave = 'early' | 'early-later' | 'mid' | 'v12-start' | 'v12-tier1' | 'new-run';

/** The sample game data, loaded once per test file. */
export function sampleCatalog(): Catalog {
  catalog ??= loadCatalog(join(fixturesDir, 'docs-sample.json'));
  return catalog;
}

/** A fixture save, parsed once per test file. */
export function fixtureSave(name: FixtureSave): RawSave {
  let save = saves.get(name);
  if (save === undefined) {
    save = readSave(join(fixturesDir, `${name}.sav`));
    saves.set(name, save);
  }
  return save;
}
