import { statSync } from 'node:fs';

/** A required setting is missing, blank, or names a location that is not an existing folder. */
export class ConfigError extends Error {
  override name = 'ConfigError';
}

export interface Config {
  /** The game install folder (holds CommunityResources and FactoryGame). */
  install: string;
  /** One or more folders holding save files. */
  saveDirs: string[];
  /** The game's blueprint folder, one subfolder per session. */
  blueprintDir: string;
  /** This repo's blueprints folder (library, wip, imported). */
  repoBlueprints: string;
  /** Where extracted world-data files live. */
  worldData: string;
}

type Env = Record<string, string | undefined>;

/** Returns the trimmed value of `name`, or throws a ConfigError naming it when missing or blank. */
export function required(name: string, env: Env = process.env): string {
  const value = env[name]?.trim();
  if (value === undefined || value === '') {
    throw new ConfigError(`Required setting ${name} is not set.`);
  }
  return value;
}

function assertFolder(name: string, path: string): void {
  let isFolder: boolean;
  try {
    isFolder = statSync(path).isDirectory();
  } catch {
    throw new ConfigError(`Setting ${name} names a folder that does not exist: ${path}`);
  }
  if (!isFolder) {
    throw new ConfigError(`Setting ${name} names a file, not a folder: ${path}`);
  }
}

function requiredFolder(name: string, env: Env): string {
  const path = required(name, env);
  assertFolder(name, path);
  return path;
}

function requiredFolders(name: string, env: Env): string[] {
  const paths = required(name, env)
    .split(';')
    .map((p) => p.trim());
  if (paths.some((p) => p === '')) {
    throw new ConfigError(`Setting ${name} has a blank entry; separate folders with a single ';'.`);
  }
  for (const path of paths) {
    assertFolder(name, path);
  }
  return paths;
}

/** Reads every location the server needs. Throws a ConfigError naming the first bad setting. */
export function loadConfig(env: Env = process.env): Config {
  return {
    install: requiredFolder('SATISFACTORY_INSTALL', env),
    saveDirs: requiredFolders('SATISFACTORY_SAVE_DIRS', env),
    blueprintDir: requiredFolder('SATISFACTORY_BLUEPRINT_DIR', env),
    repoBlueprints: requiredFolder('SATISFACTORY_REPO_BLUEPRINTS', env),
    worldData: requiredFolder('SATISFACTORY_WORLD_DATA', env),
  };
}
