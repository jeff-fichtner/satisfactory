/**
 * Writes tests/fixtures/game-objects.json: real objects the game wrote, copied from one of the
 * user's saves, so that tests can pin the exact shape of everything the builder writes (each
 * property's type tree, each component's class and flags, each lightweight instance's fields).
 *
 * For each class in the manifest's `gameObjects.classes` it copies the first object (by name)
 * that matches what the class needs to show, with every component that object owns. For each
 * class in `gameObjects.lightweight` it copies the type entry and its first instance from the
 * lightweight buildable subsystem. An object that carries any account identifier is refused.
 * The save is only read.
 *
 * Run: npx tsx --env-file=.env scripts/make-game-objects.ts
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import { loadConfig } from '../src/config.js';
import { classOf } from '../src/save/parse.js';
import { identifiersOf } from './identifiers.js';

interface Manifest {
  gameObjects: { from: string; to: string; classes: string[]; lightweight: string[] };
}

interface Property {
  value?: { pathName?: string };
  values?: unknown[];
}

interface LightweightGroup {
  typeReference: { pathName: string };
  instances: unknown[];
}

const fixturesDir = join(import.meta.dirname, '..', 'tests', 'fixtures');
const manifest = JSON.parse(readFileSync(join(fixturesDir, 'manifest.json'), 'utf8')) as Manifest;
const { from, to, classes, lightweight } = manifest.gameObjects;
const config = loadConfig();

const sourcePath = config.saveDirs.map((dir) => join(dir, from)).find((path) => existsSync(path));
if (sourcePath === undefined)
  throw new Error(`Save ${from} not found in any folder of SATISFACTORY_SAVE_DIRS`);
const save = Parser.ParseSave(from, new Uint8Array(readFileSync(sourcePath)).buffer);
const identifiers = identifiersOf(save);

const objects: SaveObject[] = [];
for (const level of Object.values(save.levels)) {
  for (const object of level.objects) objects.push(object);
}
const componentsOf = new Map<string, SaveObject[]>();
for (const object of objects) {
  const parent = (object as { parentEntityName?: string }).parentEntityName;
  if (object.instanceName.startsWith(`${parent ?? ''}.`) && parent !== undefined) {
    const list = componentsOf.get(parent) ?? [];
    list.push(object);
    componentsOf.set(parent, list);
  }
}

const prop = (object: SaveObject, name: string): Property | undefined =>
  (object.properties as Record<string, Property | undefined>)[name];
const isSet = (object: SaveObject, name: string): boolean =>
  (prop(object, name)?.value?.pathName ?? '') !== '';
const ownComponents = (object: SaveObject): SaveObject[] => componentsOf.get(object.instanceName) ?? [];

/** What the copied object of a class must show, beyond being of that class. */
const wanted: Record<string, (object: SaveObject) => boolean> = {
  // A straight belt joined at both ends.
  Build_ConveyorBeltMk1_C: (o) =>
    prop(o, 'mSplineData')?.values?.length === 2 &&
    ownComponents(o).filter((c) => isSet(c, 'mConnectedComponent')).length === 2,
  Build_PowerPoleMk1_C: (o) => ownComponents(o).some((c) => (prop(c, 'mWires')?.values?.length ?? 0) > 0),
  Build_MinerMk1_C: (o) => isSet(o, 'mExtractableResource'),
  Build_SmelterMk1_C: (o) => isSet(o, 'mCurrentRecipe'),
  Build_ConstructorMk1_C: (o) => isSet(o, 'mCurrentRecipe'),
  Build_GeneratorBiomass_Automated_C: (o) =>
    ownComponents(o).some((c) => (prop(c, 'mInventoryStacks')?.values?.length ?? 0) > 0),
};

function assertClean(label: string, value: unknown): void {
  const text = Parser.JSONStringifyModified(value).toLowerCase();
  const leaked = identifiers.filter((id) => text.includes(id.value.toLowerCase()));
  if (leaked.length > 0) {
    throw new Error(
      `${label} carries account identifier(s) (${leaked.map((id) => id.kind).join(', ')}); refusing it.`,
    );
  }
}

const byName = (a: SaveObject, b: SaveObject): number => a.instanceName.localeCompare(b.instanceName);
const copied: Record<string, { entity: SaveObject; components: SaveObject[] }> = {};
for (const className of classes) {
  const accept = wanted[className] ?? ((): boolean => true);
  const entity = objects
    .filter((o) => classOf(o.typePath) === className)
    .sort(byName)
    .find(accept);
  if (entity === undefined) throw new Error(`${from} has no ${className} that shows what the fixture needs`);
  const components = [...ownComponents(entity)].sort(byName);
  assertClean(entity.instanceName, { entity, components });
  copied[className] = { entity, components };
}

const subsystem = objects.find((o) => classOf(o.typePath) === 'FGLightweightBuildableSubsystem');
const groups =
  (subsystem?.specialProperties as { buildables?: LightweightGroup[] } | undefined)?.buildables ?? [];
const instances: Record<string, LightweightGroup> = {};
for (const className of lightweight) {
  const group = groups.find((g) => classOf(g.typeReference.pathName) === className);
  const first = group?.instances[0];
  if (group === undefined || first === undefined) throw new Error(`${from} has no lightweight ${className}`);
  const entry = { ...group, instances: [first] };
  assertClean(`lightweight ${className}`, entry);
  instances[className] = entry;
}

const fixture = {
  source: { save: from, saveVersion: save.header.saveVersion, buildVersion: save.header.buildVersion },
  objects: copied,
  lightweight: instances,
};
writeFileSync(join(fixturesDir, to), `${Parser.JSONStringifyModified(fixture, 1)}\n`);
console.log(
  `${to}: ${Object.keys(copied).length} objects with ${Object.values(copied).reduce((n, o) => n + o.components.length, 0)} components and ${Object.keys(instances).length} lightweight types from ${from} (save version ${save.header.saveVersion}, build ${save.header.buildVersion}); no account identifiers`,
);
