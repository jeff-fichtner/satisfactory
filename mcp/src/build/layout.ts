import type { SatisfactorySave, SaveObject } from '@etothepii/satisfactory-file-parser';
import type { BuildingType, Catalog, Recipe } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from '../save/parse.js';
import type { Buildable, World } from '../world/world.js';
import type { Additions } from './copy.js';
import {
  addLightweight,
  foundations,
  lightweightInstance,
  onFloor,
  snapToGrid,
  storeyGap,
  swatchInSave,
  topAbove,
  walls,
  type Piece,
  type Side,
  type Slab,
} from './floors.js';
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
 * Turns a build request into a layout: every building at its place in world space with its
 * recipe and clock speed, and any floors with their foundations, walls and roof, checked against
 * what the save has unlocked, what is already built, and what the player holds. Nothing is
 * written; a layout with refusals or shortfalls cannot be built.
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

/** A point on a floor of the request's slab: metres east and south of its north-west edge. */
export interface FloorPoint {
  onFloor: number;
  x: number;
  y: number;
}

/** A slab of foundations on the world grid, in storeys, walled and roofed with what is unlocked. */
export interface FloorRequest {
  /** Any point in the slab's north-west cell; the slab runs east and south from it. */
  corner: Point;
  /** Cells (8 m) east and south. */
  size: { x: number; y: number };
  /** Storeys; default 1. */
  levels?: number | undefined;
  /** Foundation thickness in metres: 1, 2 or 4; default 4. */
  thickness?: number | undefined;
  /** The first floor's top, metres; default the lowest whole metre that keeps it above the corner point. */
  top?: number | undefined;
  /** Walls round each storey; default when walls are unlocked. */
  walls?: boolean | undefined;
  /** A flat roof of thin foundations over the top storey; default no. */
  roof?: boolean | undefined;
  /** Wall segments to leave out: a side, a cell along it (from north or west, from 0), and a storey (default all). */
  openings?: { side: Side; cell: number; level?: number | undefined }[] | undefined;
}

export interface PlacementRequest {
  /** A name for the building within the request; defaults to its type and number. */
  ref?: string | undefined;
  /** A building class name or display name. */
  type: string;
  at: Point | FloorPoint;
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

export interface PlannedFloor {
  level: number;
  /** Centimetres. */
  top: number;
}

export interface Layout {
  buildings: PlannedBuilding[];
  /** The slab's storeys, when the request has one. */
  floors: PlannedFloor[];
  /** Foundations, walls and roof pieces. */
  pieces: Piece[];
  /** Where the slab's height came from. */
  floorHeightFrom: string | null;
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

/** Foundations by thickness (cm), and the wall the builder puts round floors. */
const foundationByThickness = new Map([
  [100, 'Build_Foundation_8x1_01_C'],
  [200, 'Build_Foundation_8x2_01_C'],
  [400, 'Build_Foundation_8x4_01_C'],
]);
const wallClass = 'Build_Wall_8x4_01_C';
const roofClass = 'Build_Foundation_8x1_01_C';
const roofThickness = 100;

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

/** Boxes of what is already in the save: solid boxes of buildings, and the boxes of lightweight pieces. */
function existingBoxes(
  save: RawSave,
  world: World,
): { name: string; className: string; box: Box; piece: boolean }[] {
  const out: { name: string; className: string; box: Box; piece: boolean }[] = [];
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
        piece: false,
      });
    }
  }
  for (const piece of save.lightweight) {
    const buildable = world.buildable(piece.className);
    for (const box of buildable?.clearance ?? []) {
      const t = piece.transform;
      out.push({
        name: piece.className,
        className: piece.className,
        box: boxAt(t.translation, t.rotation, box),
        piece: true,
      });
    }
  }
  return out;
}

const shortName = (name: string): string => name.slice(name.lastIndexOf('.') + 1);
const at = (p: Vec3): string =>
  `(${(p.x / 100).toFixed(1)}, ${(p.y / 100).toFixed(1)}, ${(p.z / 100).toFixed(1)}) m`;

interface Checked {
  request: PlacementRequest;
  ref: string;
  building: BuildingType;
  buildable: Buildable;
  yaw: QuarterTurn;
  recipe: Recipe | undefined;
  clockSpeed: number;
}

export function planPlacements(ctx: PlanContext, requests: PlacementRequest[], floor?: FloorRequest): Layout {
  const { save, catalog, world } = ctx;
  const unlocks = unlocksOf(save, catalog);
  const refusals: string[] = [];
  const allocate = nameAllocator((name) => save.byInstance(name) !== undefined);
  const typeCounts = new Map<string, number>();

  // First, what each request is: its type, turn, recipe and clock speed.
  const checked: Checked[] = [];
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
    if (!unlocks.building(building.className))
      reasons.push(`${building.displayName} is not unlocked in this save.`);
    const yaw = request.yaw ?? 0;
    if (!isQuarterTurn(yaw)) {
      reasons.push(
        `it is turned ${String(yaw)}°; the builder turns buildings in quarter turns (0, 90, 180 or 270).`,
      );
    }
    let recipe: Recipe | undefined;
    if (request.recipe !== undefined) {
      recipe = findRecipe(catalog, request.recipe);
      if (recipe === undefined) reasons.push(`"${request.recipe}" is not a recipe in the game data.`);
      else if (!recipe.machines.includes(building.className)) {
        reasons.push(`${recipe.displayName} is not made in a ${building.displayName}.`);
      } else if (!unlocks.recipe(recipe.className))
        reasons.push(`${recipe.displayName} is not unlocked in this save.`);
    }
    const clockPercent = request.clockPercent ?? 100;
    if (!(clockPercent >= 1 && clockPercent <= 100)) {
      reasons.push(
        `its clock speed is ${String(clockPercent)}%; the builder sets 1% to 100% (above 100% takes power shards).`,
      );
    }
    if ('onFloor' in request.at && floor === undefined)
      reasons.push('it stands on a floor, but the request has no floor.');
    refusals.push(...reasons.map((reason) => `${ref}: ${reason}`));
    if (reasons.length > 0 || !isQuarterTurn(yaw)) continue;
    checked.push({ request, ref, building, buildable, yaw, recipe, clockSpeed: clockPercent / 100 });
  }

  const buildings: PlannedBuilding[] = [];
  const place = (c: Checked, position: Vec3, heightFrom: string): void => {
    const planned: PlannedBuilding = {
      ref: c.ref,
      className: c.building.className,
      displayName: c.building.displayName,
      name: allocate(c.building.className),
      position,
      yaw: c.yaw,
      clockSpeed: c.clockSpeed,
      heightFrom,
      boxes: solidBoxes(c.buildable).map((b) => placeBox(position, c.yaw, b)),
      powerMW: c.building.powerConsumption * c.clockSpeed ** c.building.powerConsumptionExponent,
      buildable: c.buildable,
      builtWith:
        c.building.buildRecipe === null ? null : (catalog.recipes.get(c.building.buildRecipe)?.path ?? null),
    };
    if (c.recipe !== undefined) {
      planned.recipe = {
        className: c.recipe.className,
        displayName: c.recipe.displayName,
        path: c.recipe.path,
      };
    }
    buildings.push(planned);
  };

  // Buildings placed by position.
  for (const c of checked) {
    if ('onFloor' in c.request.at) continue;
    const resolved = resolvePoint(c.request.at, save, world);
    if (typeof resolved === 'string') refusals.push(`${c.ref}: ${resolved}`);
    else place(c, resolved.position, resolved.heightFrom);
  }

  // The floors, storey by storey, with the buildings standing on each.
  const floors: PlannedFloor[] = [];
  const pieces: Piece[] = [];
  let floorHeightFrom: string | null = null;
  if (floor !== undefined) {
    const planned = planFloor(
      floor,
      checked.filter((c) => 'onFloor' in c.request.at),
      ctx,
      unlocks.building,
    );
    refusals.push(...planned.refusals);
    floors.push(...planned.floors);
    pieces.push(...planned.pieces);
    floorHeightFrom = planned.heightFrom;
    for (const { checked: c, position } of planned.placed)
      place(c, position, `floor ${String((c.request.at as FloorPoint).onFloor)}`);
  }

  // Nothing may overlap what is already built, nor each other.
  const existing = existingBoxes(save, world);
  for (const [i, planned] of buildings.entries()) {
    const inTheWay = existing.find((e) => !e.piece && planned.boxes.some((b) => overlaps(b, e.box)));
    if (inTheWay !== undefined) {
      refusals.push(
        `${planned.ref}: it overlaps ${catalog.displayName(inTheWay.className)} ${shortName(inTheWay.name)}, already in the save.`,
      );
    }
    for (const other of buildings.slice(i + 1)) {
      if (planned.boxes.some((a) => other.boxes.some((b) => overlaps(a, b))))
        refusals.push(`${planned.ref}: it overlaps ${other.ref}.`);
    }
  }
  const blocked = pieces.flatMap((piece) => {
    const buildable = world.buildable(piece.className);
    const boxes = (buildable?.clearance ?? []).map((b) => placeBox(piece.position, piece.yaw, b));
    const hit = existing.find((e) => boxes.some((b) => overlaps(b, e.box)));
    return hit === undefined ? [] : [{ piece, hit }];
  });
  if (blocked.length > 0) {
    const first = blocked[0];
    if (first !== undefined) {
      refusals.push(
        `the floor: ${String(blocked.length)} of its pieces overlap what is already in the save, first a ${catalog.displayName(first.piece.className)} at ${at(first.piece.position)} into ${catalog.displayName(first.hit.className)}${first.hit.piece ? '' : ` ${shortName(first.hit.name)}`}.`,
      );
    }
  }

  const cost = costOf([...buildings.map((b) => b.className), ...pieces.map((p) => p.className)], catalog);
  const { taken, shortfalls } = planTaking(save, cost);
  const classes = [...new Set([...buildings.map((b) => b.className), ...pieces.map((p) => p.className)])];
  const counts = classes.map((className) => ({
    className,
    displayName: catalog.displayName(className),
    count:
      buildings.filter((b) => b.className === className).length +
      pieces.filter((p) => p.className === className).length,
  }));

  return {
    buildings,
    floors,
    pieces,
    floorHeightFrom,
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

      const lightweight: Additions['lightweight'] = [];
      for (const className of [...new Set(pieces.map((p) => p.className))]) {
        const buildable = world.buildable(className);
        const recipe = catalog.buildings.get(className)?.buildRecipe;
        const recipePath =
          recipe === null || recipe === undefined ? undefined : catalog.recipes.get(recipe)?.path;
        if (buildable === undefined || recipePath === undefined)
          throw new Error(`No parts or recipe data for ${className}.`);
        const ofType = pieces.filter((p) => p.className === className);
        const swatch = swatchInSave(copy, buildable.classPath);
        const instances = ofType.map((p) => lightweightInstance(p, recipePath, swatch));
        addLightweight(copy, buildable.classPath, instances);
        lightweight.push({ typePath: buildable.classPath, transforms: instances.map((i) => i.transform) });
      }
      takeFromCopy(copy, taken);
      return { objects, lightweight };
    },
  };
}

/**
 * A slab's storeys: the first floor's top from the request (or the corner point's ground), each
 * next floor above the tallest building on the one below, the buildings standing on each, and
 * the foundations, walls and roof, from pieces the save has unlocked.
 */
function planFloor(
  request: FloorRequest,
  standing: Checked[],
  ctx: PlanContext,
  unlocked: (className: string) => boolean,
): {
  floors: PlannedFloor[];
  pieces: Piece[];
  placed: { checked: Checked; position: Vec3 }[];
  refusals: string[];
  heightFrom: string | null;
} {
  const refusals: string[] = [];
  const empty = { floors: [], pieces: [], placed: [], refusals, heightFrom: null };
  const levels = request.levels ?? 1;
  const thickness = metres(request.thickness ?? 4);
  const foundation = foundationByThickness.get(thickness);
  if (foundation === undefined)
    refusals.push(`the floor: foundations are 1, 2 or 4 m thick, not ${String(request.thickness)} m.`);
  if (!Number.isInteger(levels) || levels < 1)
    refusals.push(`the floor: it has ${String(levels)} storeys; give a whole number from 1.`);
  if (
    !Number.isInteger(request.size.x) ||
    !Number.isInteger(request.size.y) ||
    request.size.x < 1 ||
    request.size.y < 1
  ) {
    refusals.push(
      `the floor: its size is ${String(request.size.x)} by ${String(request.size.y)} cells; give whole numbers from 1.`,
    );
  }
  if (foundation !== undefined && !unlocked(foundation)) {
    refusals.push(`the floor: ${ctx.catalog.displayName(foundation)} is not unlocked in this save.`);
  }
  const wallsUnlocked = unlocked(wallClass);
  if (request.walls === true && !wallsUnlocked)
    refusals.push(`the floor: ${ctx.catalog.displayName(wallClass)} is not unlocked in this save.`);
  if (request.roof === true && !unlocked(roofClass))
    refusals.push(
      `the floor: ${ctx.catalog.displayName(roofClass)} (the roof) is not unlocked in this save.`,
    );
  const corner = resolvePoint(request.corner, ctx.save, ctx.world);
  if (typeof corner === 'string') refusals.push(`the floor: ${corner}`);
  if (refusals.length > 0 || typeof corner === 'string' || foundation === undefined) return empty;

  const slab: Slab = {
    origin: snapToGrid(corner.position.x, corner.position.y),
    size: request.size,
    thickness,
  };
  const firstTop = request.top === undefined ? topAbove(corner.position.z, thickness) : metres(request.top);
  const heightFrom = request.top === undefined ? `the top kept above ${corner.heightFrom}` : 'the top given';
  const withWalls = request.walls ?? wallsUnlocked;

  const floors: PlannedFloor[] = [];
  const pieces: Piece[] = [];
  const placed: { checked: Checked; position: Vec3 }[] = [];
  let top = firstTop;
  let gap = 0;
  for (let level = 1; level <= levels; level++) {
    floors.push({ level, top });
    pieces.push(...foundations(slab, top, foundation));
    let tallest = 0;
    for (const c of standing) {
      const point = c.request.at as FloorPoint;
      if (point.onFloor !== level) continue;
      if (point.x < 0 || point.y < 0 || point.x > request.size.x * 8 || point.y > request.size.y * 8) {
        refusals.push(
          `${c.ref}: (${String(point.x)}, ${String(point.y)}) m is outside the ${String(request.size.x * 8)} by ${String(request.size.y * 8)} m floor.`,
        );
        continue;
      }
      placed.push({ checked: c, position: onFloor(slab, top, point.x, point.y) });
      tallest = Math.max(tallest, ...solidBoxes(c.buildable).map((b) => b.max.z));
    }
    gap = storeyGap(tallest);
    if (withWalls) {
      const openings = (request.openings ?? []).filter((o) => o.level === undefined || o.level === level);
      pieces.push(...walls(slab, top, gap, wallClass, openings));
    }
    top += gap + thickness;
  }
  for (const c of standing) {
    const level = (c.request.at as FloorPoint).onFloor;
    if (!Number.isInteger(level) || level < 1 || level > levels) {
      refusals.push(`${c.ref}: it stands on floor ${String(level)}, but the slab has ${String(levels)}.`);
    }
  }
  if (request.roof === true) {
    const roofTop = floors[floors.length - 1]?.top ?? firstTop;
    pieces.push(
      ...foundations({ ...slab, thickness: roofThickness }, roofTop + gap + roofThickness, roofClass),
    );
  }
  return { floors, pieces, placed, refusals, heightFrom };
}
