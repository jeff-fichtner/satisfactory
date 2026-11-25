/**
 * Builds the checked-in test fixtures from the user's own saves and blueprints.
 *
 * Saves carry account identifiers (the platform account id, the offline id, the player
 * name, and an identity string in the header). Each save is parsed, those values are
 * scrubbed, and the result is written as a new file under tests/fixtures/. The scrubbed
 * file is parsed again and checked: if any identifier survives, the script fails.
 * Originals are only ever read.
 *
 * Run: npx tsx --env-file=.env scripts/make-fixtures.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import type { SatisfactorySave } from '@etothepii/satisfactory-file-parser';
import { loadConfig } from '../src/config.js';

interface Manifest {
  saves: { from: string; to: string }[];
  blueprints: { session: string; name: string }[];
}

const fixturesDir = join(import.meta.dirname, '..', 'tests', 'fixtures');
const manifest = JSON.parse(readFileSync(join(fixturesDir, 'manifest.json'), 'utf8')) as Manifest;
const config = loadConfig();
const identityParams = ['ClientIdentity', 'PlayerInfoSnapshot', 'FallbackAccountNames'];

function findSave(fileName: string): string {
  for (const dir of config.saveDirs) {
    const path = join(dir, fileName);
    if (existsSync(path)) {
      return path;
    }
  }
  throw new Error(`Save ${fileName} not found in any folder of SATISFACTORY_SAVE_DIRS`);
}

function toArrayBuffer(path: string): ArrayBuffer {
  return new Uint8Array(readFileSync(path)).buffer;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Every value found under a key, anywhere in the tree. */
function collectByKey(node: unknown, key: string, out: unknown[] = []): unknown[] {
  if (Array.isArray(node)) {
    for (const item of node) collectByKey(item, key, out);
  } else if (isRecord(node)) {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push(v);
      collectByKey(v, key, out);
    }
  }
  return out;
}

interface Identifier {
  kind: string;
  value: string;
}

/** The identifiers that must not appear in a fixture, as searchable strings with their kind. */
function identifiersOf(save: SatisfactorySave): Identifier[] {
  const found = new Map<string, string>();
  const add = (kind: string, value: string): void => {
    found.set(value, kind);
  };
  for (const v of collectByKey(save, 'offlineId')) {
    if (typeof v === 'string' && v.length > 0) add('offline id', v);
  }
  for (const v of collectByKey(save, 'accountIds')) {
    if (!isRecord(v)) continue;
    for (const bytes of Object.values(v)) {
      if (!Array.isArray(bytes) || bytes.length === 0) continue;
      const numbers = bytes.map(Number);
      add('account id bytes', numbers.join(','));
      add('account id hex', numbers.map((b) => b.toString(16).padStart(2, '0')).join(''));
      if (numbers.length === 8) {
        add('account id number', Buffer.from(numbers).readBigUInt64LE().toString());
      }
    }
  }
  for (const v of collectByKey(save, 'mCachedPlayerName')) {
    if (isRecord(v) && typeof v.value === 'string' && v.value.length > 0) add('player name', v.value);
  }
  for (const param of save.header.mapOptions.split('?')) {
    const [name, value] = param.split('=');
    if (name !== undefined && value !== undefined && identityParams.includes(name))
      add(`header ${name}`, value);
  }
  return [...found].map(([value, kind]) => ({ kind, value }));
}

/** Zeroes every occurrence of each sequence inside a raw byte array, in place. */
function zeroSequences(bytes: unknown[], sequences: number[][]): void {
  for (const seq of sequences) {
    for (let i = 0; i + seq.length <= bytes.length; i++) {
      if (seq.every((b, j) => Number(bytes[i + j]) === b)) {
        for (let j = 0; j < seq.length; j++) bytes[i + j] = 0;
      }
    }
  }
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Replaces every occurrence of an identifier inside a string (case-insensitive) with zeros. */
function scrubString(text: string, identifiers: Identifier[]): string {
  let out = text;
  for (const { value } of identifiers) {
    out = out.replace(new RegExp(escapeRegExp(value), 'gi'), '0'.repeat(value.length));
  }
  return out;
}

function scrubTree(
  node: unknown,
  playerNames: Set<string>,
  accountBytes: number[][],
  identifiers: Identifier[],
): void {
  if (Array.isArray(node)) {
    if (node.length > 0 && node.every((item) => typeof item === 'number')) {
      zeroSequences(node, accountBytes);
      return;
    }
    for (const item of node) scrubTree(item, playerNames, accountBytes, identifiers);
    return;
  }
  if (!isRecord(node)) return;
  for (const [k, v] of Object.entries(node)) {
    if (k === 'offlineId' && typeof v === 'string') {
      node[k] = '0'.repeat(v.length);
    } else if (k === 'accountIds' && isRecord(v)) {
      for (const [provider, bytes] of Object.entries(v)) {
        if (Array.isArray(bytes)) v[provider] = bytes.map(() => 0);
      }
    } else if (typeof v === 'string' && playerNames.has(v)) {
      node[k] = 'Pioneer';
    } else if (typeof v === 'string') {
      node[k] = scrubString(v, identifiers);
    } else if (k === 'trailingData' && Array.isArray(v)) {
      zeroSequences(v, accountBytes);
    } else {
      scrubTree(v, playerNames, accountBytes, identifiers);
    }
  }
}

function scrub(save: SatisfactorySave, identifiers: Identifier[]): void {
  save.header.mapOptions = save.header.mapOptions
    .split('?')
    .filter((param) => !identityParams.includes(param.split('=')[0] ?? ''))
    .join('?');
  const names = new Set<string>();
  for (const v of collectByKey(save, 'mCachedPlayerName')) {
    if (isRecord(v) && typeof v.value === 'string' && v.value.length > 0) names.add(v.value);
  }
  const accountBytes: number[][] = [];
  for (const v of collectByKey(save, 'accountIds')) {
    if (!isRecord(v)) continue;
    for (const bytes of Object.values(v)) {
      if (Array.isArray(bytes) && bytes.length > 0) accountBytes.push(bytes.map(Number));
    }
  }
  // Short values (a few characters) would match unrelated text; they are only replaced where
  // they stand as a whole field, by the player-name rule above.
  scrubTree(
    save,
    names,
    accountBytes,
    identifiers.filter((id) => id.value.length >= 12),
  );
}

function assertClean(label: string, text: string, identifiers: Identifier[]): void {
  const lower = text.toLowerCase();
  const leaked = identifiers.filter((id) => lower.includes(id.value.toLowerCase()));
  if (leaked.length > 0) {
    const kinds = leaked.map((id) => id.kind).join(', ');
    throw new Error(`${label}: account identifier(s) still present after scrubbing: ${kinds}`);
  }
}

const allIdentifiers: Identifier[] = [];

for (const { from, to } of manifest.saves) {
  const source = findSave(from);
  const save = Parser.ParseSave(from, toArrayBuffer(source));
  const identifiers = identifiersOf(save);
  allIdentifiers.push(...identifiers);
  scrub(save, identifiers);

  const parts: Uint8Array[] = [];
  Parser.WriteSave(
    save,
    (header) => parts.push(header),
    (chunk) => parts.push(chunk),
  );
  const target = join(fixturesDir, to);
  writeFileSync(target, Buffer.concat(parts));

  const reread = Parser.ParseSave(to, toArrayBuffer(target));
  assertClean(to, Parser.JSONStringifyModified(reread), identifiers);
  console.log(`save ${to}: ${identifiers.length} identifier(s) scrubbed, re-read clean`);
}

const playerNames = new Set(allIdentifiers.filter((id) => id.kind === 'player name').map((id) => id.value));
const accountBytes = allIdentifiers
  .filter((id) => id.kind === 'account id bytes')
  .map((id) => id.value.split(',').map(Number));
const longIdentifiers = allIdentifiers.filter((id) => id.value.length >= 12);

for (const { session, name } of manifest.blueprints) {
  const dir = join(config.blueprintDir, session);
  const blueprint = Parser.ParseBlueprintFiles(
    name,
    toArrayBuffer(join(dir, `${name}.sbp`)),
    toArrayBuffer(join(dir, `${name}.sbpcfg`)),
  );
  scrubTree(blueprint, playerNames, accountBytes, longIdentifiers);

  const targetDir = join(fixturesDir, 'blueprints', session);
  mkdirSync(targetDir, { recursive: true });
  const mainParts: Uint8Array[] = [];
  const { configFileBinary } = Parser.WriteBlueprintFiles(
    blueprint,
    (header) => mainParts.push(header),
    (chunk) => mainParts.push(chunk),
  );
  const sbpTarget = join(targetDir, `${name}.sbp`);
  const cfgTarget = join(targetDir, `${name}.sbpcfg`);
  writeFileSync(sbpTarget, Buffer.concat(mainParts));
  writeFileSync(cfgTarget, new Uint8Array(configFileBinary));

  const reread = Parser.ParseBlueprintFiles(name, toArrayBuffer(sbpTarget), toArrayBuffer(cfgTarget));
  assertClean(`${session}/${name}`, Parser.JSONStringifyModified(reread), allIdentifiers);
  console.log(`blueprint ${session}/${name}: written, re-read clean`);
}
