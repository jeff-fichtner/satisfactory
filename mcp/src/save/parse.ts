import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { Parser } from '@etothepii/satisfactory-file-parser';
import type { SaveObject } from '@etothepii/satisfactory-file-parser';

/** A position and rotation in game units (centimetres). */
export interface Transform {
  translation: { x: number; y: number; z: number };
  rotation: { x: number; y: number; z: number; w: number };
  scale3d: { x: number; y: number; z: number };
}

export interface SaveHeader {
  session: string;
  saveName: string;
  saveVersion: number;
  buildVersion: number;
  saveTime: Date;
  playSeconds: number;
}

/** A foundation, wall or other buildable the game stores as a lightweight instance. */
export interface LightweightBuildable {
  className: string;
  transform: Transform;
}

/** A save as the game stores it, indexed for lookup; no game logic applied. */
export interface RawSave {
  header: SaveHeader;
  objects: SaveObject[];
  byClass(className: string): SaveObject[];
  byInstance(instanceName: string): SaveObject | undefined;
  lightweight: LightweightBuildable[];
  /** Instance names of world objects the player has taken (collectibles, crash-site parts). */
  taken: ReadonlySet<string>;
}

/** The class name at the end of a type path (`…/Build_SmelterMk1.Build_SmelterMk1_C` → `Build_SmelterMk1_C`). */
export function classOf(typePath: string): string {
  return typePath.slice(typePath.lastIndexOf('.') + 1);
}

interface LightweightSpecial {
  buildables?: { typeReference: { pathName: string }; instances: { transform: Transform }[] }[];
}

export function parseSaveBytes(name: string, bytes: ArrayBuffer): RawSave {
  const save = Parser.ParseSave(name, bytes);
  const objects: SaveObject[] = [];
  const taken = new Set<string>();
  for (const level of Object.values(save.levels)) {
    // One push per object: spreading a large level into push() exceeds the call stack.
    for (const object of level.objects) {
      objects.push(object);
    }
    for (const ref of level.collectables) {
      taken.add(ref.pathName);
    }
  }

  const byClass = new Map<string, SaveObject[]>();
  const byInstance = new Map<string, SaveObject>();
  for (const object of objects) {
    const className = classOf(object.typePath);
    const list = byClass.get(className);
    if (list === undefined) {
      byClass.set(className, [object]);
    } else {
      list.push(object);
    }
    byInstance.set(object.instanceName, object);
  }

  const lightweight: LightweightBuildable[] = [];
  for (const subsystem of byClass.get('FGLightweightBuildableSubsystem') ?? []) {
    const special = subsystem.specialProperties as LightweightSpecial;
    for (const group of special.buildables ?? []) {
      const className = classOf(group.typeReference.pathName);
      for (const instance of group.instances) {
        lightweight.push({ className, transform: instance.transform });
      }
    }
  }

  const h = save.header;
  return {
    header: {
      session: h.sessionName,
      // Older saves have no save name in the header; their file name is the save name.
      saveName: h.saveName ?? basename(name, '.sav'),
      saveVersion: h.saveVersion,
      buildVersion: h.buildVersion,
      saveTime: new Date(Number(h.saveDateTime)),
      playSeconds: h.playDurationSeconds,
    },
    objects,
    byClass: (className) => byClass.get(className) ?? [],
    byInstance: (instanceName) => byInstance.get(instanceName),
    lightweight,
    taken,
  };
}

/** Reads and parses a save file. Throws the parser's error when the file cannot be read. */
export function readSave(path: string): RawSave {
  const bytes = new Uint8Array(readFileSync(path)).buffer;
  return parseSaveBytes(path, bytes);
}
