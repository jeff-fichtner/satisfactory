import { copyFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const fixturesDir = join(import.meta.dirname, '..', '..', 'fixtures');

/**
 * A complete set of server settings over the fixtures: an install folder holding the sample
 * game data, the fixture saves and blueprints, and empty repo-library and world-data folders.
 */
export function fixtureEnv(): { env: Record<string, string>; cleanup: () => void } {
  const root = mkdtempSync(join(tmpdir(), 'sf-env-'));
  const docs = join(root, 'install', 'CommunityResources', 'Docs');
  mkdirSync(docs, { recursive: true });
  copyFileSync(join(fixturesDir, 'docs-sample.json'), join(docs, 'en-US.json'));
  mkdirSync(join(root, 'repo-blueprints'));
  mkdirSync(join(root, 'world'));
  return {
    env: {
      SATISFACTORY_INSTALL: join(root, 'install'),
      SATISFACTORY_SAVE_DIRS: fixturesDir,
      SATISFACTORY_BLUEPRINT_DIR: join(fixturesDir, 'blueprints'),
      SATISFACTORY_REPO_BLUEPRINTS: join(root, 'repo-blueprints'),
      SATISFACTORY_WORLD_DATA: join(root, 'world'),
    },
    cleanup: () => {
      rmSync(root, { recursive: true, force: true });
    },
  };
}

/**
 * Server settings like fixtureEnv's, but with a save folder of its own holding copies of the
 * named fixture saves (under the file names given), so the builder can write copies into it.
 */
export function buildEnv(saves: Record<string, string>): {
  env: Record<string, string>;
  saveDir: string;
  worldDir: string;
  cleanup: () => void;
} {
  const fixture = fixtureEnv();
  const root = mkdtempSync(join(tmpdir(), 'sf-build-'));
  const saveDir = join(root, 'saves');
  mkdirSync(saveDir);
  for (const [fixtureName, fileName] of Object.entries(saves)) {
    copyFileSync(join(fixturesDir, fixtureName), join(saveDir, fileName));
  }
  const env: Record<string, string> = { ...fixture.env, SATISFACTORY_SAVE_DIRS: saveDir };
  const worldDir = env.SATISFACTORY_WORLD_DATA;
  if (worldDir === undefined) throw new Error('fixtureEnv has no world folder');
  return {
    env,
    saveDir,
    worldDir,
    cleanup: () => {
      fixture.cleanup();
      rmSync(root, { recursive: true, force: true });
    },
  };
}
