/**
 * Writes tests/fixtures/docs-sample.json: a small subset of the install's game data
 * (CommunityResources/Docs/en-US.json) in the same format (UTF-16 LE with BOM, same
 * native-class grouping). It keeps a handful of recipes, buildings and schematics and
 * every item and building they reference, so the sample is internally consistent.
 *
 * Run: npx tsx --env-file=.env scripts/make-docs-sample.ts
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { required } from '../src/config.js';

interface NativeGroup {
  NativeClass: string;
  Classes: Record<string, unknown>[];
}

const recipes = [
  'Recipe_IngotIron_C',
  'Recipe_IronPlate_C',
  'Recipe_IronRod_C',
  'Recipe_Screw_C',
  'Recipe_Alternate_Screw_C',
  'Recipe_SmelterBasicMk1_C',
  'Recipe_ConstructorMk1_C',
  'Recipe_MinerMk1_C',
  'Recipe_ConveyorBeltMk1_C',
  'Recipe_ConveyorBeltMk2_C',
  'Recipe_GeneratorCoal_C',
];
const buildings = [
  'Build_SmelterMk1_C',
  'Build_ConstructorMk1_C',
  'Build_MinerMk1_C',
  'Build_GeneratorCoal_C',
  'Build_ConveyorBeltMk1_C',
  'Build_ConveyorBeltMk2_C',
];
const schematics = ['Schematic_Sanctum2_C', 'Research_Quartz_1_2_C'];

const docsPath = join(required('SATISFACTORY_INSTALL'), 'CommunityResources', 'Docs', 'en-US.json');
const docs = JSON.parse(
  readFileSync(docsPath)
    .toString('utf16le')
    .replace(/^\uFEFF/, ''),
) as NativeGroup[];

const all = docs.flatMap((g) => g.Classes.map((c) => ({ group: g.NativeClass, cls: c })));
const byName = new Map(all.map((e) => [String(e.cls.ClassName), e]));

const classNamesIn = (text: string): string[] =>
  [...text.matchAll(/\.([A-Za-z0-9_-]+_C)['"]/g)].map((m) => m[1] ?? '').filter((n) => n !== '');

// A milestone and an alternate that unlock recipes in the sample.
const schematicGroup = docs.find((g) => g.NativeClass.includes('FGSchematic'));
if (schematicGroup === undefined) throw new Error('No schematics in game data');
for (const type of ['EST_Milestone', 'EST_Alternate']) {
  const match = schematicGroup.Classes.find(
    (s) => s.mType === type && classNamesIn(JSON.stringify(s.mUnlocks)).some((r) => recipes.includes(r)),
  );
  if (match === undefined) throw new Error(`No ${type} unlocks a sample recipe`);
  schematics.push(String(match.ClassName));
}

const keep = new Set<string>([...recipes, ...buildings, ...schematics]);
// Pull in every item referenced by kept recipes and schematic costs, and every building
// a kept recipe is produced in.
for (const name of [...keep]) {
  const entry = byName.get(name);
  if (entry === undefined) throw new Error(`${name} not in game data`);
  const { cls } = entry;
  for (const field of ['mIngredients', 'mProduct', 'mCost', 'mProducedIn']) {
    const value = cls[field];
    for (const ref of classNamesIn(typeof value === 'string' ? value : '')) {
      if (byName.has(ref)) keep.add(ref);
    }
  }
  if (Array.isArray(cls.mFuel)) {
    for (const fuel of cls.mFuel as Record<string, string>[]) {
      for (const ref of [fuel.mFuelClass, fuel.mSupplementalResourceClass, fuel.mByproduct]) {
        if (ref !== undefined && byName.has(ref)) keep.add(ref);
      }
    }
  }
}

const sample: NativeGroup[] = docs
  .map((g) => ({
    NativeClass: g.NativeClass,
    Classes: g.Classes.filter((c) => keep.has(String(c.ClassName))),
  }))
  .filter((g) => g.Classes.length > 0);

const target = join(import.meta.dirname, '..', 'tests', 'fixtures', 'docs-sample.json');
writeFileSync(
  target,
  Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(JSON.stringify(sample, null, 1), 'utf16le')]),
);
console.log(
  `docs-sample.json: ${sample.reduce((n, g) => n + g.Classes.length, 0)} classes in ${sample.length} groups`,
);
