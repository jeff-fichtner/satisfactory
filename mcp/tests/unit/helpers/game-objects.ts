import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fixturesDir } from './env.js';

/** A save object as the fixture holds it (the parser's own shape, written as JSON). */
export interface GameObject {
  typePath: string;
  instanceName: string;
  flags?: number;
  properties: Record<string, unknown>;
  specialProperties: Record<string, unknown>;
  [key: string]: unknown;
}

export interface GameObjects {
  source: { save: string; saveVersion: number; buildVersion: number };
  objects: Record<string, { entity: GameObject; components: GameObject[] }>;
  lightweight: Record<
    string,
    { typeReference: { levelName: string; pathName: string }; instances: Record<string, unknown>[] }
  >;
}

let cached: GameObjects | undefined;

/** Real objects the game wrote (tests/fixtures/game-objects.json), loaded once per test file. */
export function gameObjects(): GameObjects {
  cached ??= JSON.parse(readFileSync(join(fixturesDir, 'game-objects.json'), 'utf8')) as GameObjects;
  return cached;
}

/** The game's own entity of a class, and its component with the given name. */
export function gameEntity(className: string): GameObject {
  const entry = gameObjects().objects[className];
  if (entry === undefined) throw new Error(`game-objects.json has no ${className}`);
  return entry.entity;
}

export function gameComponent(className: string, name: string): GameObject {
  const component = gameObjects().objects[className]?.components.find((c) =>
    c.instanceName.endsWith(`.${name}`),
  );
  if (component === undefined) throw new Error(`game-objects.json has no ${className}.${name}`);
  return component;
}

const kept = new Set(['type', 'name', 'propertyTagType', 'flags', 'index']);

/**
 * A property's shape: everything but its values. Type names, tag trees, flags and indexes are
 * kept as they are; numbers and strings become their kind (the fixture writes negative zero as
 * "-0"); an array of values is represented by its first element.
 */
export function shapeOf(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(shapeOf);
  if (typeof value === 'object' && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => {
        if (kept.has(k)) return [k, v];
        if (k === 'values' && Array.isArray(v)) return [k, v.slice(0, 1).map(shapeOf)];
        return [k, shapeOf(v)];
      }),
    );
  }
  if (typeof value === 'number' || value === '-0') return 'number';
  if (typeof value === 'string') return 'string';
  return value;
}
