import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ConfigError, loadConfig, required } from '../../src/config.js';

let root: string;
let env: Record<string, string>;

beforeAll(() => {
  root = mkdtempSync(join(tmpdir(), 'sf-config-'));
  for (const d of ['install', 'saves-a', 'saves-b', 'bp', 'repo-bp', 'world']) {
    mkdirSync(join(root, d));
  }
  writeFileSync(join(root, 'a-file.txt'), 'not a folder');
  env = {
    SATISFACTORY_INSTALL: join(root, 'install'),
    SATISFACTORY_SAVE_DIRS: `${join(root, 'saves-a')};${join(root, 'saves-b')}`,
    SATISFACTORY_BLUEPRINT_DIR: join(root, 'bp'),
    SATISFACTORY_REPO_BLUEPRINTS: join(root, 'repo-bp'),
    SATISFACTORY_WORLD_DATA: join(root, 'world'),
  };
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('required', () => {
  it('returns a set value', () => {
    expect(required('X', { X: 'value' })).toBe('value');
  });

  it('throws naming the variable when it is missing', () => {
    expect(() => required('SATISFACTORY_INSTALL', {})).toThrow(ConfigError);
    expect(() => required('SATISFACTORY_INSTALL', {})).toThrow(/SATISFACTORY_INSTALL/);
  });

  it('throws naming the variable when it is blank', () => {
    expect(() => required('SATISFACTORY_INSTALL', { SATISFACTORY_INSTALL: '   ' })).toThrow(
      /SATISFACTORY_INSTALL/,
    );
  });
});

describe('loadConfig', () => {
  it('reads every location', () => {
    const config = loadConfig(env);
    expect(config.install).toBe(join(root, 'install'));
    expect(config.saveDirs).toEqual([join(root, 'saves-a'), join(root, 'saves-b')]);
    expect(config.blueprintDir).toBe(join(root, 'bp'));
    expect(config.repoBlueprints).toBe(join(root, 'repo-bp'));
    expect(config.worldData).toBe(join(root, 'world'));
  });

  it.each([
    'SATISFACTORY_INSTALL',
    'SATISFACTORY_SAVE_DIRS',
    'SATISFACTORY_BLUEPRINT_DIR',
    'SATISFACTORY_REPO_BLUEPRINTS',
    'SATISFACTORY_WORLD_DATA',
  ])('throws naming %s when it is missing', (name) => {
    const partial = Object.fromEntries(Object.entries(env).filter(([key]) => key !== name));
    expect(() => loadConfig(partial)).toThrow(new RegExp(name));
  });

  it('throws naming the variable when a path does not exist', () => {
    expect(() => loadConfig({ ...env, SATISFACTORY_WORLD_DATA: join(root, 'nope') })).toThrow(
      /SATISFACTORY_WORLD_DATA.*nope/s,
    );
  });

  it('throws naming the variable when a path is a file, not a folder', () => {
    expect(() => loadConfig({ ...env, SATISFACTORY_INSTALL: join(root, 'a-file.txt') })).toThrow(
      /SATISFACTORY_INSTALL/,
    );
  });

  it('throws naming SATISFACTORY_SAVE_DIRS when one of its folders is blank or missing', () => {
    expect(() => loadConfig({ ...env, SATISFACTORY_SAVE_DIRS: `${join(root, 'saves-a')};;` })).toThrow(
      /SATISFACTORY_SAVE_DIRS/,
    );
    expect(() =>
      loadConfig({ ...env, SATISFACTORY_SAVE_DIRS: `${join(root, 'saves-a')};${join(root, 'gone')}` }),
    ).toThrow(/SATISFACTORY_SAVE_DIRS.*gone/s);
  });
});
