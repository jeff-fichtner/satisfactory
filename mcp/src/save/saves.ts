import { closeSync, openSync, readdirSync, readFileSync, readSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { SatisfactorySaveHeader, SaveReader } from '@etothepii/satisfactory-file-parser';
import { isCopyFileName } from './copies.js';
import { parseSaveBytes, readSave, type RawSave } from './parse.js';

/** A save file and the details its header gives, without parsing the body. */
export interface SaveInfo {
  path: string;
  fileName: string;
  session: string;
  saveName: string;
  saveTime: Date;
  saveVersion: number;
  buildVersion: number;
  playSeconds: number;
}

export interface UnreadableSave {
  path: string;
  fileName: string;
  reason: string;
}

/** Which save an answer comes from, and whether the server stays on it or follows its session. */
export interface SaveRef {
  path: string;
  session: string;
  saveName: string;
  saveTime: Date;
  saveVersion: number;
  buildVersion: number;
  followMode: 'pinned' | 'session';
}

export class UnreadableSaveError extends Error {
  override name = 'UnreadableSaveError';
}

export class SaveBeingWrittenError extends Error {
  override name = 'SaveBeingWrittenError';
}

export interface SaveStoreOptions {
  /** Parses a save file; replaceable in tests. */
  read?: (path: string) => RawSave;
  /** Wait before retrying a save that failed to parse right after being modified. */
  retryDelayMs?: number;
  /** A file modified this recently may still be being written by the game. */
  recentMs?: number;
}

/** The header is at the start of the file and is far smaller than this. */
const headerBytes = 256 * 1024;

function readHeader(path: string): SaveInfo {
  const fd = openSync(path, 'r');
  let bytes: Uint8Array;
  try {
    const buffer = Buffer.alloc(headerBytes);
    const read = readSync(fd, buffer, 0, headerBytes, 0);
    bytes = new Uint8Array(buffer.subarray(0, read));
  } finally {
    closeSync(fd);
  }
  const header = SatisfactorySaveHeader.Parse(new SaveReader(bytes.buffer));
  if (header.sessionName === '' || Number.isNaN(Number(header.saveDateTime))) {
    throw new Error('header has no session or save time');
  }
  return {
    path,
    fileName: basename(path),
    session: header.sessionName,
    // Older saves have no save name in the header; their file name is the save name.
    saveName: header.saveName ?? basename(path, '.sav'),
    saveTime: new Date(Number(header.saveDateTime)),
    saveVersion: header.saveVersion,
    buildVersion: header.buildVersion,
    playSeconds: header.playDurationSeconds,
  };
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

type Choice = { kind: 'pinned'; path: string } | { kind: 'session'; session: string };

/**
 * Finds saves across the configured folders, remembers which save or session was chosen,
 * and parses saves on demand, caching each by path and modification time.
 */
export class SaveStore {
  private readonly read: (path: string) => RawSave;
  private readonly retryDelayMs: number;
  private readonly recentMs: number;
  private readonly headers = new Map<string, { stamp: string; info: SaveInfo | UnreadableSave }>();
  private parsed: { path: string; stamp: string; save: RawSave } | undefined;
  private choice: Choice | undefined;

  constructor(
    private readonly dirs: string[],
    options: SaveStoreOptions = {},
  ) {
    this.read = options.read ?? readSave;
    this.retryDelayMs = options.retryDelayMs ?? 1500;
    this.recentMs = options.recentMs ?? 10_000;
  }

  /** Every save in the folders, newest first, plus the files whose header cannot be read. */
  list(session?: string): { saves: SaveInfo[]; unreadable: UnreadableSave[] } {
    const saves: SaveInfo[] = [];
    const unreadable: UnreadableSave[] = [];
    for (const dir of this.dirs) {
      for (const fileName of readdirSync(dir)) {
        if (!fileName.toLowerCase().endsWith('.sav')) continue;
        const path = join(dir, fileName);
        const stat = statSync(path);
        if (!stat.isFile()) continue;
        const stamp = `${stat.mtimeMs}:${stat.size}`;
        let entry = this.headers.get(path);
        if (entry?.stamp !== stamp) {
          let info: SaveInfo | UnreadableSave;
          try {
            info = readHeader(path);
          } catch (error) {
            info = { path, fileName, reason: errorText(error) };
          }
          entry = { stamp, info };
          this.headers.set(path, entry);
        }
        if ('reason' in entry.info) {
          unreadable.push(entry.info);
        } else if (session === undefined || entry.info.session === session) {
          saves.push(entry.info);
        }
      }
    }
    // A builder copy keeps the save time of the save it was built on; until the user loads it and
    // the game saves again, the save it was built on is the newer state of the session.
    saves.sort(
      (a, b) =>
        b.saveTime.getTime() - a.saveTime.getTime() ||
        Number(isCopyFileName(a.fileName)) - Number(isCopyFileName(b.fileName)),
    );
    return { saves, unreadable };
  }

  /**
   * Chooses what to work from: `latest` follows the session of the newest save, a session
   * name follows that session, and a save name or file name stays on that save.
   */
  choose(spec: string): SaveRef {
    const { saves } = this.list();
    if (spec === 'latest') {
      const newest = saves[0];
      if (newest === undefined) throw new UnreadableSaveError('No saves found in the save folders.');
      this.choice = { kind: 'session', session: newest.session };
    } else if (saves.some((s) => s.session === spec)) {
      this.choice = { kind: 'session', session: spec };
    } else {
      const match = matchSave(saves, spec);
      if (match === undefined) {
        throw new UnreadableSaveError(`No save or session named "${spec}".`);
      }
      this.choice = { kind: 'pinned', path: match.path };
    }
    return this.current();
  }

  /** A save by save name or file name, without changing what later answers come from. */
  find(name: string): SaveRef {
    const match = matchSave(this.list().saves, name);
    if (match === undefined) {
      throw new UnreadableSaveError(`No save named "${name}".`);
    }
    return toRef(match, 'pinned');
  }

  /** The save to answer from now: the pinned save, or the chosen session's newest save. */
  current(): SaveRef {
    const choice = this.choice;
    if (choice === undefined) {
      throw new UnreadableSaveError('No save chosen yet; choose a save, a session, or "latest".');
    }
    if (choice.kind === 'pinned') {
      const info = this.list().saves.find((s) => s.path === choice.path);
      if (info === undefined)
        throw new UnreadableSaveError(`The chosen save no longer exists: ${choice.path}`);
      return toRef(info, 'pinned');
    }
    const newest = this.list(choice.session).saves[0];
    if (newest === undefined) throw new UnreadableSaveError(`No saves left in session "${choice.session}".`);
    return toRef(newest, 'session');
  }

  /**
   * The save's bytes as they are now and their parse, from one read of the file: what a build is
   * planned on and later written from, since the game overwrites autosaves in place.
   */
  async snapshot(ref: SaveRef): Promise<{ ref: SaveRef; bytes: ArrayBuffer; save: RawSave }> {
    const attempt = (): { bytes: ArrayBuffer; save: RawSave } => {
      const bytes = new Uint8Array(readFileSync(ref.path)).buffer;
      return { bytes, save: parseSaveBytes(ref.path, bytes.slice(0)) };
    };
    return { ref, ...(await this.withRetry(ref, attempt)) };
  }

  /** Parses the save a ref points to, reusing the last parse while the file is unchanged. */
  async load(ref: SaveRef): Promise<{ ref: SaveRef; save: RawSave }> {
    const stat = statSync(ref.path);
    const stamp = `${stat.mtimeMs}:${stat.size}`;
    if (this.parsed?.path === ref.path && this.parsed.stamp === stamp) {
      return { ref, save: this.parsed.save };
    }
    const save = await this.withRetry(ref, () => this.read(ref.path));
    const after = statSync(ref.path);
    this.parsed = { path: ref.path, stamp: `${after.mtimeMs}:${after.size}`, save };
    return { ref, save };
  }

  /**
   * Runs a read of a save, trying once more after a pause when it fails right after the file was
   * modified (the game may be writing it), and naming that case when it fails again.
   */
  private async withRetry<T>(ref: SaveRef, read: () => T): Promise<T> {
    const recentlyWritten = (): boolean => Date.now() - statSync(ref.path).mtimeMs < this.recentMs;
    try {
      return read();
    } catch (first) {
      if (!recentlyWritten()) {
        throw new UnreadableSaveError(`Cannot read save ${ref.saveName}: ${errorText(first)}`);
      }
      await sleep(this.retryDelayMs);
      try {
        return read();
      } catch (second) {
        if (recentlyWritten()) {
          throw new SaveBeingWrittenError(
            `Save ${ref.saveName} is being written by the game; ask again in a few seconds.`,
          );
        }
        throw new UnreadableSaveError(`Cannot read save ${ref.saveName}: ${errorText(second)}`);
      }
    }
  }
}

function toRef(info: SaveInfo, followMode: SaveRef['followMode']): SaveRef {
  return {
    path: info.path,
    session: info.session,
    saveName: info.saveName,
    saveTime: info.saveTime,
    saveVersion: info.saveVersion,
    buildVersion: info.buildVersion,
    followMode,
  };
}

function matchSave(saves: SaveInfo[], spec: string): SaveInfo | undefined {
  const wanted = spec.toLowerCase().replace(/\.sav$/, '');
  return saves.find(
    (s) => s.saveName.toLowerCase() === wanted || s.fileName.toLowerCase().replace(/\.sav$/, '') === wanted,
  );
}
