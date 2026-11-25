import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import { classOf, type RawSave } from './parse.js';
import { bool, float, refClass, refPath } from './props.js';

export type BuildingKind = 'manufacturer' | 'extractor' | 'generator' | 'other';

export interface Position {
  x: number;
  y: number;
  z: number;
}

/** A placed building that produces, extracts or generates. */
export interface Building {
  id: string;
  className: string;
  displayName: string;
  kind: BuildingKind;
  position: Position;
  recipe?: string;
  /** 1 is 100%. */
  clockSpeed: number;
  /** Output multiplier from somersloops; 1 when none are slotted. */
  amplification: number;
  idle: boolean;
  idleReason?: 'no recipe' | 'paused' | 'no fuel';
  /** The resource node or water volume an extractor sits on. */
  extractsFrom?: string;
  /** The fuel a generator is burning. */
  fuel?: string;
}

export interface TypeCount {
  className: string;
  displayName: string;
  count: number;
  /** False when the game data has no such building (for example, from a mod). */
  known: boolean;
}

export interface SaveModel {
  buildings: Building[];
  counts: TypeCount[];
  unknown: { className: string; count: number }[];
}

const kindsByCategory: Record<string, BuildingKind> = {
  BuildableManufacturer: 'manufacturer',
  BuildableManufacturerVariablePower: 'manufacturer',
  BuildableResourceExtractor: 'extractor',
  BuildableWaterPump: 'extractor',
  BuildableFrackingExtractor: 'extractor',
  BuildableGeneratorFuel: 'generator',
  BuildableGeneratorNuclear: 'generator',
  BuildableGeneratorGeoThermal: 'generator',
};

function isPlaced(object: SaveObject): boolean {
  const path = object.typePath;
  return classOf(path).startsWith('Build_') || path.includes('/Buildable/Vehicle/');
}

function positionOf(object: SaveObject): Position {
  const t = (object as { transform?: { translation?: Position } }).transform?.translation;
  return { x: t?.x ?? 0, y: t?.y ?? 0, z: t?.z ?? 0 };
}

function toBuilding(object: SaveObject, kind: BuildingKind, catalog: Catalog): Building {
  const className = classOf(object.typePath);
  const building: Building = {
    id: object.instanceName,
    className,
    displayName: catalog.displayName(className),
    kind,
    position: positionOf(object),
    clockSpeed: float(object, 'mCurrentPotential', 1),
    amplification: float(object, 'mCurrentProductionBoost', 1),
    idle: false,
  };
  const recipe = refClass(object, 'mCurrentRecipe');
  if (recipe !== undefined) building.recipe = recipe;
  const extractsFrom = refPath(object, 'mExtractableResource');
  if (extractsFrom !== undefined) building.extractsFrom = extractsFrom;
  const fuel = refClass(object, 'mCurrentFuelClass');
  if (fuel !== undefined) building.fuel = fuel;

  if (bool(object, 'mIsProductionPaused')) {
    building.idle = true;
    building.idleReason = 'paused';
  } else if (kind === 'manufacturer' && recipe === undefined) {
    building.idle = true;
    building.idleReason = 'no recipe';
  } else if (kind === 'generator' && fuel === undefined) {
    building.idle = true;
    building.idleReason = 'no fuel';
  }
  return building;
}

/** What a save has built: every production building in detail, and counts of everything placed. */
export function buildModel(save: RawSave, catalog: Catalog): SaveModel {
  const counts = new Map<string, number>();
  const buildings: Building[] = [];
  for (const object of save.objects) {
    if (!isPlaced(object)) continue;
    const className = classOf(object.typePath);
    counts.set(className, (counts.get(className) ?? 0) + 1);
    const category = catalog.buildings.get(className)?.category;
    const kind = category === undefined ? undefined : kindsByCategory[category];
    if (kind !== undefined) buildings.push(toBuilding(object, kind, catalog));
  }
  for (const { className } of save.lightweight) {
    counts.set(className, (counts.get(className) ?? 0) + 1);
  }

  const typeCounts: TypeCount[] = [...counts]
    .map(([className, count]) => ({
      className,
      displayName: catalog.displayName(className),
      count,
      known: catalog.buildings.has(className) || !className.startsWith('Build_'),
    }))
    .sort((a, b) => b.count - a.count);

  return {
    buildings,
    counts: typeCounts,
    unknown: typeCounts.filter((c) => !c.known).map(({ className, count }) => ({ className, count })),
  };
}
