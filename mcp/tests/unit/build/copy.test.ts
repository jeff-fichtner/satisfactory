import { createHash } from 'node:crypto';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import type { SatisfactorySave, SaveComponent, SaveEntity } from '@etothepii/satisfactory-file-parser';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CopyCheckError, writeCopy, type Additions, type CopyRequest } from '../../../src/build/copy.js';
import { readSave } from '../../../src/save/parse.js';
import { fixturesDir } from '../helpers/env.js';
import { gameObjects } from '../helpers/game-objects.js';

// new-run.sav is session bot_test (build 520140, nothing built).
const baseFile = 'bot_test_251126-210940.sav';
const level = 'Persistent_Level:PersistentLevel.';
const foundationPath =
  '/Game/FactoryGame/Buildable/Building/Foundation/Build_Foundation_8x4_01.Build_Foundation_8x4_01_C';
const transform = (x: number, y: number, z: number) => ({
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  translation: { x, y, z },
  scale3d: { x: 1, y: 1, z: 1 },
});

let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sf-copy-'));
  copyFileSync(join(fixturesDir, 'new-run.sav'), join(folder, baseFile));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

/** A storage container (with its components) cloned from the game's own, renamed, at a spot. */
function container(n: number): (SaveEntity | SaveComponent)[] {
  const game = gameObjects().objects.Build_StorageContainerMk1_C;
  if (game === undefined) throw new Error('game-objects.json has no container');
  const { entity, components } = structuredClone(game);
  const oldName = entity.instanceName;
  const newName = `${level}Build_StorageContainerMk1_C_${String(n)}`;
  const rename = <T>(value: T): T => JSON.parse(JSON.stringify(value).split(oldName).join(newName)) as T;
  const placed = {
    ...rename(entity),
    properties: {},
    transform: transform(1000 * n, 0, 0),
  } as unknown as SaveEntity;
  return [placed, ...components.map((c) => ({ ...rename(c), properties: {} }) as unknown as SaveComponent)];
}

function addFoundations(save: SatisfactorySave, count: number): Additions['lightweight'] {
  const subsystem = save.levels.Persistent_Level?.objects.find((o) =>
    o.typePath.endsWith('FGLightweightBuildableSubsystem'),
  );
  const special = subsystem?.specialProperties as {
    buildables: { typeReference: { pathName: string }; instances: unknown[] }[];
  };
  let group = special.buildables.find((g) => g.typeReference.pathName === foundationPath);
  const template = gameObjects().lightweight.Build_Foundation_8x4_01_C;
  if (template === undefined) throw new Error('no foundation');
  if (group === undefined) {
    group = { ...structuredClone(template), instances: [] };
    special.buildables.push(group);
  }
  const transforms = Array.from({ length: count }, (_, i) => transform(800 * i, 0, -200));
  for (const t of transforms)
    group.instances.push({ ...structuredClone(template.instances[0]), transform: t });
  return [{ typePath: foundationPath, transforms }];
}

function request(overrides: Partial<CopyRequest> = {}): CopyRequest {
  return {
    baseBytes: new Uint8Array(readFileSync(join(folder, baseFile))).buffer,
    folder,
    session: 'bot_test',
    baseSaveName: 'bot_test_251126-210940',
    baseSaveTime: new Date('2026-11-26T05:09:40.720Z'),
    saveNamesInFolder: ['bot_test_251126-210940'],
    apply: (save) => {
      const objects = container(1);
      save.levels.Persistent_Level?.objects.push(...objects);
      return { objects, lightweight: addFoundations(save, 3) };
    },
    ...overrides,
  };
}

function hashes(): Record<string, string> {
  return Object.fromEntries(
    readdirSync(folder).map((f) => [
      f,
      createHash('sha256')
        .update(readFileSync(join(folder, f)))
        .digest('hex'),
    ]),
  );
}

describe('writeCopy', () => {
  it('writes the copy beside the base save under the next copy name, and reports what it added', () => {
    const copy = writeCopy(request());
    expect(copy.fileName).toBe('bot_test_ai_1.sav');
    expect(copy.saveName).toBe('bot_test AI 1');
    expect(copy.base).toEqual({
      saveName: 'bot_test_251126-210940',
      saveTime: new Date('2026-11-26T05:09:40.720Z'),
    });
    expect(copy.objects).toEqual([
      {
        className: 'Build_StorageContainerMk1_C',
        name: `${level}Build_StorageContainerMk1_C_1`,
        position: { x: 1000, y: 0, z: 0 },
      },
    ]);
    expect(copy.lightweight).toEqual([{ className: 'Build_Foundation_8x4_01_C', count: 3 }]);

    const written = readSave(join(folder, 'bot_test_ai_1.sav'));
    expect(written.header.saveName).toBe('bot_test AI 1');
    expect(written.header.session).toBe('bot_test');
    expect(written.header.saveTime).toEqual(new Date('2026-11-26T05:09:40.720Z'));
    expect(written.byInstance(`${level}Build_StorageContainerMk1_C_1`)).toBeDefined();
    expect(written.byInstance(`${level}Build_StorageContainerMk1_C_1.StorageInventory`)).toBeDefined();
    expect(written.lightweight.filter((l) => l.className === 'Build_Foundation_8x4_01_C')).toHaveLength(3);
    expect(readdirSync(folder).sort()).toEqual(['bot_test_251126-210940.sav', 'bot_test_ai_1.sav']);
  });

  it('leaves the base save and every other file byte for byte unchanged', () => {
    writeFileSync(join(folder, 'notes.txt'), 'kept');
    const before = hashes();
    writeCopy(request());
    const after = hashes();
    delete after['bot_test_ai_1.sav'];
    expect(after).toEqual(before);
  });

  it('takes the number after every copy number in use, by file name or by save name', () => {
    copyFileSync(join(folder, baseFile), join(folder, 'bot_test_ai_1.sav'));
    const before = hashes();
    const copy = writeCopy(
      request({ saveNamesInFolder: ['bot_test_251126-210940', 'bot_test AI 1', 'bot_test AI 4'] }),
    );
    expect(copy.fileName).toBe('bot_test_ai_5.sav');
    expect(copy.saveName).toBe('bot_test AI 5');
    expect(readFileSync(join(folder, 'bot_test_ai_1.sav'))).toEqual(readFileSync(join(folder, baseFile)));
    expect(Object.keys(hashes()).sort()).toEqual([...Object.keys(before), 'bot_test_ai_5.sav'].sort());
  });

  it('writes nothing to the load menu when the read-back misses an object', () => {
    const before = hashes();
    const losing = (name: string, bytes: Uint8Array): SatisfactorySave => {
      const save = Parser.ParseSave(name, new Uint8Array(bytes).buffer);
      const objects = save.levels.Persistent_Level?.objects;
      objects?.splice(
        objects.findIndex((o) => o.instanceName.endsWith('StorageContainerMk1_C_1.Input0')),
        1,
      );
      return save;
    };
    expect(() => writeCopy(request(), { readBack: losing })).toThrow(CopyCheckError);
    expect(() => writeCopy(request(), { readBack: losing })).toThrow(
      /StorageContainerMk1_C_1\.Input0 is missing/,
    );
    expect(hashes()).toEqual(before);
  });

  it('writes nothing to the load menu when the read-back finds an object different, naming where', () => {
    const before = hashes();
    const moving = (name: string, bytes: Uint8Array): SatisfactorySave => {
      const save = Parser.ParseSave(name, new Uint8Array(bytes).buffer);
      const box = save.levels.Persistent_Level?.objects.find((o) =>
        o.instanceName.endsWith('StorageContainerMk1_C_1'),
      );
      (box as unknown as { transform: { translation: { x: number } } }).transform.translation.x = 5;
      return save;
    };
    expect(() => writeCopy(request(), { readBack: moving })).toThrow(
      /StorageContainerMk1_C_1 differs .*transform\.translation\.x/,
    );
    expect(hashes()).toEqual(before);
  });

  it('writes nothing to the load menu when a foundation does not come back', () => {
    const before = hashes();
    const dropping = (name: string, bytes: Uint8Array): SatisfactorySave => {
      const save = Parser.ParseSave(name, new Uint8Array(bytes).buffer);
      const subsystem = save.levels.Persistent_Level?.objects.find((o) =>
        o.typePath.endsWith('FGLightweightBuildableSubsystem'),
      );
      const groups = (
        subsystem?.specialProperties as {
          buildables: { typeReference: { pathName: string }; instances: unknown[] }[];
        }
      ).buildables;
      groups.find((g) => g.typeReference.pathName === foundationPath)?.instances.pop();
      return save;
    };
    expect(() => writeCopy(request(), { readBack: dropping })).toThrow(
      /holds 2 Build_Foundation_8x4_01_C, not 3/,
    );
    expect(hashes()).toEqual(before);
  });

  it('leaves no save behind when writing is interrupted', () => {
    const before = hashes();
    const failing = (path: string, bytes: Uint8Array): void => {
      writeFileSync(path, bytes.subarray(0, 1000));
      throw new Error('disk full');
    };
    expect(() => writeCopy(request(), { writeFile: failing })).toThrow('disk full');
    expect(hashes()).toEqual(before);
  });

  it('leaves no save behind when the disk silently keeps only part of the file', () => {
    const before = hashes();
    const truncating = (path: string, bytes: Uint8Array): void => {
      writeFileSync(path, bytes.subarray(0, bytes.length - 4096));
    };
    expect(() => writeCopy(request(), { writeFile: truncating })).toThrow();
    expect(hashes()).toEqual(before);
  });

  it('never replaces a file that takes the copy name while it is being written', () => {
    const racing = (path: string, bytes: Uint8Array): void => {
      writeFileSync(path, bytes);
      writeFileSync(join(folder, 'bot_test_ai_1.sav'), 'the user got here first');
    };
    expect(() => writeCopy(request(), { writeFile: racing })).toThrow(/EEXIST/);
    expect(readFileSync(join(folder, 'bot_test_ai_1.sav'), 'utf8')).toBe('the user got here first');
    expect(existsSync(join(folder, 'bot_test_ai_1.sav.writing'))).toBe(false);
  });
});
