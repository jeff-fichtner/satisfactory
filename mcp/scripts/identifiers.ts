/**
 * The account identifiers a save carries (platform account id, offline id, player name, and
 * identity strings in the header), found so that fixtures can be scrubbed of them or refused.
 */
import type { SatisfactorySave } from '@etothepii/satisfactory-file-parser';

/** Header map options that carry an identity. */
export const identityParams = ['ClientIdentity', 'PlayerInfoSnapshot', 'FallbackAccountNames'];

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/** Every value found under a key, anywhere in the tree. */
export function collectByKey(node: unknown, key: string, out: unknown[] = []): unknown[] {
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

export interface Identifier {
  kind: string;
  value: string;
}

/** The identifiers that must not appear in a fixture, as searchable strings with their kind. */
export function identifiersOf(save: SatisfactorySave): Identifier[] {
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
