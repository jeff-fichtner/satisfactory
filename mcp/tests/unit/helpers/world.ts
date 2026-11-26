import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { World, type WorldFile } from '../../../src/world/world.js';
import { fixturesDir } from './env.js';

/** The build the world sample was cut from (manifest.json `world.build`). */
export const sampleBuild = 520140;

/** The world sample as plain JSON, for tests that edit it. */
export function worldSampleJson(): Record<string, unknown> {
  return JSON.parse(readFileSync(join(fixturesDir, 'world-sample.json'), 'utf8')) as Record<string, unknown>;
}

/**
 * Writes the world sample into `folder` as the world file for `build`, with its build set to
 * match. Tests use it to give saves from other builds the sample's nodes, which their
 * extractors sit on.
 */
export function writeWorld(folder: string, build: number = sampleBuild): string {
  const path = join(folder, `world-${String(build)}.json`);
  writeFileSync(path, JSON.stringify({ ...worldSampleJson(), build }));
  return path;
}

let world: World | undefined;

/** The world sample as the server loads it, once per test file. */
export function sampleWorld(): World {
  world ??= new World(worldSampleJson() as unknown as WorldFile);
  return world;
}
