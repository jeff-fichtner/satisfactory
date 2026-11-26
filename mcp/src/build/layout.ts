import type { SatisfactorySave, SaveObject } from '@etothepii/satisfactory-file-parser';
import type { BuildingType, Catalog, Recipe } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from '../save/parse.js';
import type { Buildable, World } from '../world/world.js';
import type { Additions } from './copy.js';
import {
  boxAt,
  isQuarterTurn,
  overlaps,
  placeBox,
  solidBoxes,
  type Box,
  type QuarterTurn,
} from './geometry.js';
import { makeBuilding, nameAllocator } from './objects.js';
import type { Vec3 } from './props.js';
import { costOf, planTaking, takeFromCopy, unlocksOf, type Shortfall, type Taken } from './unlocks.js';

/**
 * Turns placement requests into a layout: every building at its place in world space with its
 * recipe and clock speed, checked against what the save has unlocked, what is already built,
 * and what the player holds. Nothing is written; a layout with refusals or shortfalls cannot be
 * built.
 */

const levelPrefix = 'Persistent_Level:PersistentLevel.';
const persistentLevel = 'Persistent_Level';

/** Metres on the game's map axes (x grows east, y grows south, z up). */
export interface Offset {
  x: number;
  y: number;
  z?: number | undefined;
}

/** A point in world space, or an offset from the player, a resource node or a building. */
export type Point = Offset | { near: string; offset?: Offset | undefined };

export interface PlacementRequest {
  /** A name for the building within the request; defaults to its type and number. */
  ref?: string | undefined;
  /** A building class name or display name. */
  type: string;
  at: Point;
  /** Degrees; quarter turns only. */
  yaw?: number | undefined;
  /** A recipe class name or display name. */
  recipe?: string | undefined;
  /** 1 to 100. */
  clockPercent?: number | undefined;
}

export interface PlannedBuilding {
  ref: string;
  className: string;
  displayName: string;
  /** Its object name in the copy. */
  name: string;
  /** Centimetres, world space. */
  position: Vec3;
  yaw: QuarterTurn;
  recipe?: { className: string; displayName: string; path: string };
  /** 1 is 100%. */
  clockSpeed: number;
  /** Where its height came from, since the builder does not know the terrain. */
  heightFrom: string;
  /** Its solid boxes in world space. */
  boxes: Box[];
  powerMW: number;
  buildable: Buildable;
  builtWith: string | null;
}

export interface Layout {
  buildings: PlannedBuilding[];
  counts: { className: string; displayName: string; count: number }[];
  /** Power the layout's machines draw at their clock speeds. */
  powerMW: number;
  cost: ItemAmount[];
  taken: Taken[];
  shortfalls: Shortfall[];
  refusals: string[];
  /** Adds the layout to a parsed copy of the save it was planned on, taking its cost. */
  apply(save: SatisfactorySave): Additions;
}

export interface PlanContext {
  save: RawSave;
  catalog: Catalog;
  world: World;
}

/** Building categories (the game's native classes) the builder places as standalone buildings. */
const standaloneCategories = new Set([
  'BuildableManufacturer',
  'BuildableGeneratorFuel',
  'BuildableStorage',
  'BuildablePowerPole',
]);

/** Whether the builder can place a type: a standalone kind, with parts data in the world file. */
export function isSupported(building: BuildingType, world: World): boolean {
  const buildable = world.buildable(building.className);
  return (
    standaloneCategories.has(building.category) && buildable !== undefined && building.buildRecipe !== null
  );
}

function findBuilding(catalog: Catalog, type: string): BuildingType | undefined {
  const wanted = type.toLowerCase();
  return [...catalog.buildings.values()].find(
    (b) => b.className.toLowerCase() === wanted || b.displayName.toLowerCase() === wanted,
  );
}

function findRecipe(catalog: Catalog, name: string): Recipe | undefined {
  const wanted = name.toLowerCase();
  return [...catalog.recipes.values()].find(
    (r) => r.className.toLowerCase() === wanted || r.displayName.toLowerCase() === wanted,
  );
}

const metres = (m: number): number => m * 100;

interface Transformed {
  transform?: { translation: Vec3; rotation: { x: number; y: number; z: number; w: number } };
}

/** The ground under the player: where the game last loaded them safely, when that is where they stand. */
function playerGround(save: RawSave): { position: Vec3; heightFrom: string } | undefined {
  const player = save.byClass('Char_Player_C')[0] as (SaveObject & Transformed) | undefined;
  const at = player?.transform?.translation;
  if (at === undefined) return undefined;
  const safe = (player?.properties as Record<string, { value?: Vec3 } | undefined>).mLastSafeLoadLocation
    ?.value;
  if (safe !== undefined && Math.hypot(safe.x - at.x, safe.y - at.y) <= 100) {
    return { position: { x: at.x, y: at.y, z: safe.z }, heightFrom: 'the ground under the player' };
  }
  return { position: at, heightFrom: "the player's own height (no ground point under them in the save)" };
}

/** Resolves a point to world space (cm), or returns why it cannot be. */
function resolvePoint(
  point: Point,
  save: RawSave,
  world: World,
): { position: Vec3; heightFrom: string } | string {
  if (!('near' in point)) {
    if (point.z === undefined)
      return 'a position in world space needs a height (z), or a point to measure from (near)';
    return {
      position: { x: metres(point.x), y: metres(point.y), z: metres(point.z) },
      heightFrom: 'the height given',
    };
  }
  const offset = point.offset ?? { x: 0, y: 0 };
  let base: { position: Vec3; heightFrom: string } | undefined;
  if (point.near === 'player') {
    base = playerGround(save);
    if (base === undefined) return 'the save has no player';
  } else {
    const id = point.near.startsWith(levelPrefix) ? point.near : `${levelPrefix}${point.near}`;
    const node = world.node(id);
    const building = save.byInstance(id) as (SaveObject & Transformed) | undefined;
    if (node?.position !== undefined && node.position !== null) {
      base = { position: node.position, heightFrom: `resource node ${point.near}` };
    } else if (building?.transform !== undefined) {
      base = { position: building.transform.translation, heightFrom: `building ${point.near}` };
    } else {
      return `"${point.near}" is not the player, a resource node with a known position, or a building in the save`;
    }
  }
  return {
    position: {
      x: base.position.x + metres(offset.x),
      y: base.position.y + metres(offset.y),
      z: base.position.z + metres(offset.z ?? 0),
    },
    heightFrom: base.heightFrom,
  };
}

/** Solid boxes of the buildings already in the save, with their object names. */
function existingBoxes(save: RawSave, world: World): { name: string; className: string; box: Box }[] {
  const out: { name: string; className: string; box: Box }[] = [];
  for (const object of save.objects) {
    const transform = (object as SaveObject & Transformed).transform;
    if (transform === undefined) continue;
    const className = classOf(object.typePath);
    const buildable = world.buildable(className);
    if (buildable === undefined) continue;
    for (const box of solidBoxes(buildable)) {
      out.push({
        name: object.instanceName,
        className,
        box: boxAt(transform.translation, transform.rotation, box),
      });
    }
  }
  return out;
}

const shortName = (name: string): string => name.slice(name.lastIndexOf('.') + 1);

export function planPlacements(ctx: PlanContext, requests: PlacementRequest[]): Layout {
  const { save, catalog, world } = ctx;
  const unlocks = unlocksOf(save, catalog);
  const refusals: string[] = [];
  const allocate = nameAllocator((name) => save.byInstance(name) !== undefined);
  const buildings: PlannedBuilding[] = [];
  const typeCounts = new Map<string, number>();

  for (const request of requests) {
    const building = findBuilding(catalog, request.type);
    const label = request.ref ?? request.type;
    if (building === undefined) {
      refusals.push(`${label}: "${request.type}" is not a building in the game data.`);
      continue;
    }
    const buildable = world.buildable(building.className);
    if (buildable === undefined || !isSupported(building, world)) {
      refusals.push(
        `${label}: the builder cannot place ${building.displayName} (${building.className}) yet.`,
      );
      continue;
    }
    const n = (typeCounts.get(building.className) ?? 0) + 1;
    typeCounts.set(building.className, n);
    const ref = request.ref ?? `${building.displayName} ${String(n)}`;
    const reasons: string[] = [];
    const refuse = (reason: string): void => {
      reasons.push(reason);
    };

    if (!unlocks.building(building.className))
      refuse(`${building.displayName} is not unlocked in this save.`);
    const yaw = request.yaw ?? 0;
    if (!isQuarterTurn(yaw))
      refuse(
        `it is turned ${String(yaw)}°; the builder turns buildings in quarter turns (0, 90, 180 or 270).`,
      );

    let recipe: Recipe | undefined;
    if (request.recipe !== undefined) {
      recipe = findRecipe(catalog, request.recipe);
      if (recipe === undefined) refuse(`"${request.recipe}" is not a recipe in the game data.`);
      else if (!recipe.machines.includes(building.className)) {
        refuse(`${recipe.displayName} is not made in a ${building.displayName}.`);
      } else if (!unlocks.recipe(recipe.className))
        refuse(`${recipe.displayName} is not unlocked in this save.`);
    }

    const clockPercent = request.clockPercent ?? 100;
    if (!(clockPercent >= 1 && clockPercent <= 100)) {
      refuse(
        `its clock speed is ${String(clockPercent)}%; the builder sets 1% to 100% (above 100% takes power shards).`,
      );
    }

    const resolved = resolvePoint(request.at, save, world);
    if (typeof resolved === 'string') refuse(resolved);
    refusals.push(...reasons.map((reason) => `${ref}: ${reason}`));
    if (reasons.length > 0 || typeof resolved === 'string' || !isQuarterTurn(yaw)) continue;

    const clockSpeed = clockPercent / 100;
    const builtWith =
      building.buildRecipe === null ? null : (catalog.recipes.get(building.buildRecipe)?.path ?? null);
    const planned: PlannedBuilding = {
      ref,
      className: building.className,
      displayName: building.displayName,
      name: allocate(building.className),
      position: resolved.position,
      yaw,
      clockSpeed,
      heightFrom: resolved.heightFrom,
      boxes: solidBoxes(buildable).map((b) => placeBox(resolved.position, yaw, b)),
      powerMW: building.powerConsumption * clockSpeed ** building.powerConsumptionExponent,
      buildable,
      builtWith,
    };
    if (recipe !== undefined) {
      planned.recipe = { className: recipe.className, displayName: recipe.displayName, path: recipe.path };
    }
    buildings.push(planned);
  }

  const existing = existingBoxes(save, world);
  for (const [i, planned] of buildings.entries()) {
    const inTheWay = existing.find((e) => planned.boxes.some((b) => overlaps(b, e.box)));
    if (inTheWay !== undefined) {
      refusals.push(
        `${planned.ref}: it overlaps ${catalog.displayName(inTheWay.className)} ${shortName(inTheWay.name)}, already in the save.`,
      );
    }
    for (const other of buildings.slice(i + 1)) {
      if (planned.boxes.some((a) => other.boxes.some((b) => overlaps(a, b)))) {
        refusals.push(`${planned.ref}: it overlaps ${other.ref}.`);
      }
    }
  }

  const cost = costOf(
    buildings.map((b) => b.className),
    catalog,
  );
  const { taken, shortfalls } = planTaking(save, cost);
  const counts = [...new Set(buildings.map((b) => b.className))].map((className) => ({
    className,
    displayName: catalog.displayName(className),
    count: buildings.filter((b) => b.className === className).length,
  }));

  return {
    buildings,
    counts,
    powerMW: buildings.reduce((sum, b) => sum + b.powerMW, 0),
    cost,
    taken,
    shortfalls,
    refusals,
    apply: (copy) => {
      const level = copy.levels[persistentLevel];
      if (level === undefined) throw new Error('The save has no persistent level.');
      const objects: Additions['objects'] = [];
      for (const b of buildings) {
        const spec: Parameters<typeof makeBuilding>[0] = {
          buildable: b.buildable,
          name: b.name,
          position: b.position,
          yaw: b.yaw,
          builtWith: b.builtWith,
          clockSpeed: b.clockSpeed,
          saveVersion: copy.header.saveVersion,
        };
        if (b.recipe !== undefined) spec.recipe = b.recipe.path;
        const { entity, components } = makeBuilding(spec);
        objects.push(entity, ...components);
      }
      level.objects.push(...objects);
      takeFromCopy(copy, taken);
      return { objects, lightweight: [] };
    },
  };
}
