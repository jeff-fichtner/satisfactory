import { linkSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isSaveEntity, Parser } from '@etothepii/satisfactory-file-parser';
import type { SatisfactorySave, SaveComponent, SaveEntity } from '@etothepii/satisfactory-file-parser';
import { classOf, type Transform } from '../save/parse.js';
import { copyFileName, copySaveName, nextCopyNumber } from '../save/copies.js';

/**
 * Writes the builder's copies of a save. A copy is the base save with objects added, written
 * beside the user's saves under a new name: first as `<name>.writing`, which the game does not
 * list, then read back and checked object by object, and only then given its `.sav` name. The
 * base save and every other file are only read, and no existing file is ever replaced.
 */

/** Foundations, walls and other pieces the game stores as lightweight instances, by type. */
export interface LightweightAdded {
  typePath: string;
  transforms: Transform[];
}

/**
 * What a build adds to a save: entities with their components, and lightweight instances; and
 * objects already in the save that it joins to (a port's joint or a power connection's wires),
 * as they must read back after the edit.
 */
export interface Additions {
  objects: (SaveEntity | SaveComponent)[];
  lightweight: LightweightAdded[];
  modified?: (SaveEntity | SaveComponent)[];
}

export interface CopyRequest {
  /** The base save's bytes as read when the build was planned (autosaves overwrite their files). */
  baseBytes: ArrayBuffer;
  /** The folder the base save is in; the copy goes beside it. */
  folder: string;
  session: string;
  baseSaveName: string;
  baseSaveTime: Date;
  /** Save names (as the load menu shows them) of every save in the folder. */
  saveNamesInFolder: string[];
  /** Adds the build to a freshly parsed base save and says what it added. */
  apply: (save: SatisfactorySave) => Additions;
}

export interface Copy {
  fileName: string;
  saveName: string;
  folder: string;
  path: string;
  base: { saveName: string; saveTime: Date };
  objects: { className: string; name: string; position: { x: number; y: number; z: number } }[];
  lightweight: { className: string; count: number }[];
}

export interface CopyOptions {
  /** Writes the bytes to a path; replaceable in tests to stand in for a failing disk. */
  writeFile?: (path: string, bytes: Uint8Array) => void;
  /** Parses the bytes read back from disk; replaceable in tests to stand in for a parser that loses an object. */
  readBack?: (name: string, bytes: Uint8Array) => SatisfactorySave;
}

/** A copy failed its read-back check; nothing was written to the load menu. */
export class CopyCheckError extends Error {
  override name = 'CopyCheckError';
}

const persistentLevel = 'Persistent_Level';

function serialize(save: SatisfactorySave): Uint8Array {
  const parts: Uint8Array[] = [];
  Parser.WriteSave(
    save,
    (header) => parts.push(header),
    (chunk) => parts.push(chunk),
  );
  return Buffer.concat(parts);
}

function parse(name: string, bytes: Uint8Array): SatisfactorySave {
  return Parser.ParseSave(name, new Uint8Array(bytes).buffer);
}

/** Writes a checked copy of the base save with the build added, and reports it. */
export function writeCopy(request: CopyRequest, options: CopyOptions = {}): Copy {
  const writeFile =
    options.writeFile ??
    ((path, bytes) => {
      writeFileSync(path, bytes);
    });
  const readBack = options.readBack ?? parse;

  const save = parse(request.baseSaveName, new Uint8Array(request.baseBytes));
  const baseCount = objectCount(save);
  const baseLightweight = lightweightCounts(save);
  const added = request.apply(save);

  const n = nextCopyNumber(request.session, readdirSync(request.folder), request.saveNamesInFolder);
  const fileName = copyFileName(request.session, n);
  const saveName = copySaveName(request.session, n);
  save.header.saveName = saveName;

  const path = join(request.folder, fileName);
  const writing = `${path}.writing`;
  try {
    const bytes = serialize(save);
    writeFile(writing, bytes);
    check(readBack(fileName, new Uint8Array(readFileSync(writing))), added, baseCount, baseLightweight);
    // A hard link fails when the name exists, so no file is ever replaced.
    linkSync(writing, path);
  } finally {
    rmSync(writing, { force: true });
  }

  return {
    fileName,
    saveName,
    folder: request.folder,
    path,
    base: { saveName: request.baseSaveName, saveTime: request.baseSaveTime },
    objects: added.objects
      .filter((o) => isSaveEntity(o))
      .map((o) => ({
        className: classOf(o.typePath),
        name: o.instanceName,
        position: o.transform.translation,
      })),
    lightweight: added.lightweight.map((l) => ({
      className: classOf(l.typePath),
      count: l.transforms.length,
    })),
  };
}

function objectCount(save: SatisfactorySave): number {
  return Object.values(save.levels).reduce((n, level) => n + level.objects.length, 0);
}

interface LightweightGroup {
  typeReference: { pathName: string };
  instances: { transform: Transform }[];
}

function lightweightGroups(save: SatisfactorySave): LightweightGroup[] {
  const subsystem = save.levels[persistentLevel]?.objects.find(
    (o) => classOf(o.typePath) === 'FGLightweightBuildableSubsystem',
  );
  return (subsystem?.specialProperties as { buildables?: LightweightGroup[] } | undefined)?.buildables ?? [];
}

function lightweightCounts(save: SatisfactorySave): Map<string, number> {
  return new Map(lightweightGroups(save).map((g) => [g.typeReference.pathName, g.instances.length]));
}

/** Confirms every added object and instance came back as written, and nothing else changed in count. */
function check(
  reread: SatisfactorySave,
  added: Additions,
  baseCount: number,
  baseLightweight: Map<string, number>,
): void {
  const objects = new Map(reread.levels[persistentLevel]?.objects.map((o) => [o.instanceName, o]) ?? []);
  for (const object of added.objects) {
    const back = objects.get(object.instanceName);
    if (back === undefined)
      throw new CopyCheckError(`${object.instanceName} is missing from the written copy.`);
    const difference = firstDifference(comparable(object), comparable(back), '');
    if (difference !== undefined) {
      throw new CopyCheckError(`${object.instanceName} differs in the written copy at ${difference}.`);
    }
  }
  for (const object of added.modified ?? []) {
    const back = objects.get(object.instanceName);
    if (back === undefined)
      throw new CopyCheckError(`${object.instanceName} is missing from the written copy.`);
    const difference = firstDifference(comparable(object), comparable(back), '');
    if (difference !== undefined) {
      throw new CopyCheckError(`${object.instanceName} differs in the written copy at ${difference}.`);
    }
  }
  const expected = baseCount + added.objects.length;
  if (objectCount(reread) !== expected) {
    throw new CopyCheckError(
      `The written copy holds ${String(objectCount(reread))} objects, not ${String(expected)}.`,
    );
  }

  const groups = new Map(lightweightGroups(reread).map((g) => [g.typeReference.pathName, g.instances]));
  for (const { typePath, transforms } of added.lightweight) {
    const instances = groups.get(typePath) ?? [];
    const want = (baseLightweight.get(typePath) ?? 0) + transforms.length;
    if (instances.length !== want) {
      throw new CopyCheckError(
        `The written copy holds ${String(instances.length)} ${classOf(typePath)}, not ${String(want)}.`,
      );
    }
    const backTransforms = instances.slice(instances.length - transforms.length).map((i) => i.transform);
    const difference = firstDifference(transforms, backTransforms, classOf(typePath));
    if (difference !== undefined)
      throw new CopyCheckError(`A ${classOf(typePath)} differs in the written copy at ${difference}.`);
  }
}

/** The parts of an object the builder sets, which the copy must hold unchanged. */
function comparable(object: SaveEntity | SaveComponent): unknown {
  const fields: Record<string, unknown> = {
    typePath: object.typePath,
    properties: object.properties,
    specialProperties: object.specialProperties,
  };
  if (isSaveEntity(object)) {
    fields.transform = object.transform;
    fields.components = object.components;
    fields.parentObject = object.parentObject;
  } else {
    fields.parentEntityName = object.parentEntityName;
  }
  return fields;
}

/**
 * The path of the first value that differs, or undefined when none does. Numbers count as equal
 * when they are the same after the game's 32-bit float storage.
 */
function firstDifference(a: unknown, b: unknown, path: string): string | undefined {
  if (typeof a === 'number' && typeof b === 'number') {
    return a === b || Math.fround(a) === Math.fround(b) || Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a))
      ? undefined
      : path;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return `${path} (length ${String(a.length)}, read back ${String(b.length)})`;
    for (let i = 0; i < a.length; i++) {
      const d = firstDifference(a[i], b[i], `${path}[${String(i)}]`);
      if (d !== undefined) return d;
    }
    return undefined;
  }
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    for (const key of Object.keys(a)) {
      const d = firstDifference(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key],
        `${path}.${key}`,
      );
      if (d !== undefined) return d;
    }
    return undefined;
  }
  return a === b ? undefined : path === '' ? '(value)' : path;
}
