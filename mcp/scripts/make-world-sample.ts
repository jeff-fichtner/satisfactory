/**
 * Writes tests/fixtures/world-sample.json: a small subset of one extracted world file, in the
 * same format. It keeps every node the fixture saves' extractors sit on, the objects named in
 * the manifest's `world.keep`, the first collectible of each kind, two pickups, every phase,
 * the buildables named in `world.buildables`, and the problems that name a kept object.
 *
 * Run: npx tsx --env-file=.env scripts/make-world-sample.ts
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { required } from '../src/config.js';
import { loadCatalog } from '../src/gamedata/catalog.js';
import { buildModel } from '../src/save/model.js';
import { readSave } from '../src/save/parse.js';

interface Identified {
  id: string;
}

interface WorldFile {
  build: number;
  buildables: { className: string }[];
  nodes: Identified[];
  crashSites: Identified[];
  collectibles: (Identified & { kind: string })[];
  pickups: Identified[];
  phases: unknown[];
  problems: string[];
}

interface Manifest {
  world: { build: number; to: string; keep: string[]; buildables: string[] };
}

const levelPrefix = 'Persistent_Level:PersistentLevel.';
const fixturesDir = join(import.meta.dirname, '..', 'tests', 'fixtures');
const manifest = JSON.parse(readFileSync(join(fixturesDir, 'manifest.json'), 'utf8')) as Manifest;
const source = join(required('SATISFACTORY_WORLD_DATA'), `world-${String(manifest.world.build)}.json`);
const world = JSON.parse(readFileSync(source, 'utf8')) as WorldFile;

const keep = new Set(manifest.world.keep.map((name) => levelPrefix + name));
const catalog = loadCatalog(join(fixturesDir, 'docs-sample.json'));
for (const file of readdirSync(fixturesDir).filter((f) => f.endsWith('.sav'))) {
  for (const building of buildModel(readSave(join(fixturesDir, file)), catalog).buildings) {
    if (building.extractsFrom !== undefined) keep.add(building.extractsFrom);
  }
}

const kept = <T extends Identified>(list: T[]): T[] => list.filter((o) => keep.has(o.id));
const nodes = kept(world.nodes);
const crashSites = kept(world.crashSites);
const known = new Set([...nodes, ...crashSites].map((o) => o.id));
for (const name of manifest.world.keep) {
  if (!known.has(levelPrefix + name)) throw new Error(`${name} is not a node or crash site in ${source}`);
}

const byId = (a: Identified, b: Identified): number => a.id.localeCompare(b.id);
const collectibles = [...new Set(world.collectibles.map((c) => c.kind))].map((kind) => {
  const first = world.collectibles.filter((c) => c.kind === kind).sort(byId)[0];
  if (first === undefined) throw new Error(`No collectible of kind ${kind}`);
  return first;
});
const pickups = [...world.pickups].sort(byId).slice(0, 2);
const shortNames = [...nodes, ...crashSites].map((o) => o.id.slice(levelPrefix.length));

const buildables = manifest.world.buildables.map((className) => {
  const buildable = world.buildables.find((b) => b.className === className);
  if (buildable === undefined) throw new Error(`${className} is not a buildable in ${source}`);
  return buildable;
});
const keptClasses = new Set(manifest.world.buildables);
const problems = world.problems.filter(
  (p) =>
    shortNames.some((name) => p.startsWith(`${name}:`)) ||
    [...keptClasses].some((className) => p.startsWith(`${className}:`)),
);

const sample = { ...world, nodes, crashSites, collectibles, pickups, problems, buildables };
writeFileSync(join(fixturesDir, manifest.world.to), `${JSON.stringify(sample, null, 2)}\n`);
console.log(
  `${manifest.world.to}: build ${String(world.build)}, ${String(nodes.length)} nodes, ${String(crashSites.length)} crash sites, ${String(collectibles.length)} collectibles, ${String(pickups.length)} pickups, ${String(world.phases.length)} phases, ${String(buildables.length)} buildables, ${String(problems.length)} problems`,
);
