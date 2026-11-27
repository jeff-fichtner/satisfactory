import type { SatisfactorySave, SaveObject } from '@etothepii/satisfactory-file-parser';
import type { BuildingType, Catalog, Recipe } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from '../save/parse.js';
import { float, refPath } from '../save/props.js';
import type { Buildable, World } from '../world/world.js';
import {
  outputPerMinute,
  planConnections,
  type Connections,
  type Endpoint,
  type GivenConnections,
  type LinkRequest,
  type PlannedBelt,
  type PlannedLift,
  type PlannedPole,
  type PlannedWire,
  type PowerReport,
  type PowerRequest,
} from './connect.js';
import type { Additions } from './copy.js';
import {
  addLightweight,
  foundations,
  lightweightInstance,
  onFloor,
  slabsUnder,
  snapToGrid,
  storeyGap,
  swatchInSave,
  topAbove,
  walls,
  type Piece,
  type Side,
  type Slab,
  type Standing,
} from './floors.js';
import {
  boxAt,
  isQuarterTurn,
  overlaps,
  placeBox,
  solidBoxes,
  type Box,
  type QuarterTurn,
  yawRotation,
} from './geometry.js';
import { makeBuilding, nameAllocator } from './objects.js';
import { expandBank, expandRow, type BankRequest, type RowRequest } from './rows.js';
import { headroom, walkwayOf, walkwayProblems, type Walkway } from './walkways.js';
import {
  assetRef,
  feetOffsetProperty,
  floatProperty,
  levelRef,
  objectArrayProperty,
  objectProperty,
  splineDataProperty,
  transformProperty,
  wireInstancesProperty,
  type ObjectRef,
  type Property,
  type Quat,
  type Vec3,
} from './props.js';
import { footprint } from './geometry.js';
import {
  costOf,
  planTaking,
  takeFromCopy,
  unlocksOf,
  type Shortfall,
  type Taken,
  type Unlocks,
} from './unlocks.js';

export type { GivenConnections, LinkRequest, PowerRequest } from './connect.js';
export type { BankRequest, RowRequest } from './rows.js';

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
  /** Metres above the floor; default on it. */
  z?: number | undefined;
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
  /** Where it stands; an extractor on a node stands on the node instead. */
  at?: Point | FloorPoint | undefined;
  /** The resource node an extractor sits on (its object name, with or without the level prefix). */
  node?: string | undefined;
  /** Degrees; quarter turns only. */
  yaw?: number | undefined;
  /** A full rotation, for a building that is not level or not on a quarter turn (one from a blueprint); it overrides yaw. */
  rotation?: Quat | undefined;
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
  /** Its full rotation, when it was placed with one. */
  rotation?: Quat;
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
  /** The node an extractor sits on, with its purity. */
  node?: { id: string; purity: 'impure' | 'normal' | 'pure' };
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
  belts: PlannedBelt[];
  lifts: PlannedLift[];
  /** Each row's walkway, kept clear. */
  walkways: Walkway[];
  poles: PlannedPole[];
  wires: PlannedWire[];
  /** The power grid the layout is strung to, when it asks for power. */
  power: PowerReport | null;
  /** Every grid strung to, when the request names several sources. */
  powers: PowerReport[];
  /** The resource of each node an extractor of the layout sits on. */
  nodeResources: Map<string, string>;
  /** Generators added beside the grid's own to cover its shortfall. */
  addedGenerators: AddedGenerators | null;
  /** Why the grid's shortfall could not be covered, when it could not. */
  powerNote: string | null;
  /** Why buildings placed off a floor stand on the ground rather than a slab, when they do. */
  groundNote: string | null;
  /** Buildings already in the save turned to new clock speeds. */
  clocks: PlannedClock[];
  /** Adds the layout to a parsed copy of the save it was planned on, taking its cost. */
  apply(save: SatisfactorySave): Additions;
}

export interface PlanContext {
  save: RawSave;
  catalog: Catalog;
  world: World;
  /** What counts as unlocked; by default, what the save's bought schematics unlock. */
  unlocks?: Unlocks;
}

/** Belts between buildings and power for them. */
export interface ConnectionsRequest {
  links?: LinkRequest[] | undefined;
  /** Power for the machines: one source, or several each stringing the buildings it names. */
  power?: PowerRequest | PowerRequest[] | undefined;
  rows?: RowRequest[] | undefined;
  banks?: BankRequest[] | undefined;
  /** Foundations, walls and roofs to place as given, beside any floor (an outpost's own shell). */
  structures?: Piece[] | undefined;
  /** New clock speeds for extractors already in the save, by object name. */
  clocks?: ClockRequest[] | undefined;
  /** Belts, lifts and wires given whole with the ports they join (a blueprint's own). */
  given?: GivenConnections | undefined;
  /** Stand buildings placed off a floor on slabs of their own once foundations are unlocked; default yes. */
  slabs?: boolean | undefined;
  /** Walkways placed where the request says (down the middle between rows, or raised), beside the rows' own. */
  walkways?: WalkwayRequest[] | undefined;
}

/** A walkway the request places itself, kept clear like a row's. */
export interface WalkwayRequest {
  ref?: string | undefined;
  /** Its ends: it runs straight between them, east to west or north to south, whichever is longer. */
  from: Point;
  to: Point;
  /** Metres wide; default 4. */
  width?: number | undefined;
  /** Metres above its ends its floor stands, on a deck of thin foundations; default 0, on the slab or floor. */
  raised?: number | undefined;
}

export interface ClockRequest {
  /** The object name of an extractor in the save. */
  building: string;
  /** 1 to 100. */
  percent: number;
}

/** An extractor already in the save turned to a new clock speed. */
export interface PlannedClock {
  name: string;
  className: string;
  fromPercent: number;
  toPercent: number;
  /** The resource and purity of the node it stands on. */
  node?: { resource: string; purity: Purity };
}

/** Building categories (the game's native classes) the builder places as standalone buildings. */
const standaloneCategories = new Set([
  'BuildableManufacturer',
  'BuildableGeneratorFuel',
  'BuildableStorage',
  'BuildablePowerPole',
  'BuildableResourceExtractor',
  'BuildableAttachmentSplitter',
  'BuildableAttachmentMerger',
]);

/**
 * How an extractor stands on its node. The game traces each leg down to the ground and stands the
 * building on its highest foot; under the user's miners the ground lies from 0.4 m below to 1.8 m
 * above the node. The builder does not know the ground, so it stands an extractor 1 m above its
 * node with every leg reaching 1.5 m down: the feet end below that range, and the part of a leg
 * that reaches past the ground is hidden in it.
 */
const extractorHeight = 100;
const extractorLegReach = 150;

/** An extractor's legs, each reaching the same way down (no further than the leg can). */
function extractorLegs(buildable: Buildable): Record<string, Property[]> {
  return Object.fromEntries(
    buildable.components
      .filter((part) => part.kind === 'legs' && part.feet !== null && part.feet.length > 0)
      .map((part) => [
        part.name,
        [
          feetOffsetProperty(
            'mCachedFeetOffset',
            (part.feet ?? []).map((foot) => ({
              foot,
              offsetZ: -Math.min(extractorLegReach, part.maxLegLength ?? 0),
            })),
          ),
        ],
      ]),
  );
}

/** The slab laid under buildings placed off a floor, and the buildings that ride on their machine's slab. */
const slabClass = 'Build_Foundation_8x4_01_C';
const slabThickness = 400;
/** What a raised walkway stands on. */
const deckClass = 'Build_Foundation_8x1_01_C';
const attachmentCategories = new Set(['BuildableAttachmentSplitter', 'BuildableAttachmentMerger']);

/** Foundations by thickness (cm), and the wall the builder puts round floors. */
const foundationByThickness = new Map([
  [100, 'Build_Foundation_8x1_01_C'],
  [200, 'Build_Foundation_8x2_01_C'],
  [400, 'Build_Foundation_8x4_01_C'],
]);
const thicknessOf = new Map(
  [...foundationByThickness].map(([thickness, className]) => [className, thickness]),
);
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
export function playerGround(save: RawSave): { position: Vec3; heightFrom: string } | undefined {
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
export function resolvePoint(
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
export function existingBoxes(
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
  rotation: Quat | undefined;
  recipe: Recipe | undefined;
  clockSpeed: number;
}

export function planPlacements(
  ctx: PlanContext,
  requests: PlacementRequest[],
  floor?: FloorRequest,
  connections: ConnectionsRequest = {},
): Layout {
  const { save, catalog, world } = ctx;
  const unlocks = ctx.unlocks ?? unlocksOf(save, catalog);
  const refusals: string[] = [];
  const asked = requests;
  // Rows become machines, splitters and mergers, and banks generators and splitters, with the
  // belts between them.
  const links = [...(connections.links ?? [])];
  const lanes: { row: string; side: 'front' | 'back' }[] = [];
  for (const bank of connections.banks ?? []) {
    const expanded = expandBank(bank, catalog, world);
    requests = [...requests, ...expanded.placements];
    links.push(...expanded.links);
    refusals.push(...expanded.refusals);
    if ((bank.walkway ?? 'front') !== 'none') lanes.push({ row: bank.ref, side: 'front' });
  }
  for (const row of connections.rows ?? []) {
    const expanded = expandRow(row, catalog, world);
    requests = [...requests, ...expanded.placements];
    links.push(...expanded.links);
    refusals.push(...expanded.refusals);
    const side = row.walkway ?? 'front';
    if (side !== 'none') lanes.push({ row: row.ref, side });
  }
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
    const yaw = request.rotation === undefined ? (request.yaw ?? 0) : 0;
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
    const extractor = building.category === 'BuildableResourceExtractor';
    if (extractor && request.node === undefined)
      reasons.push('an extractor stands on a resource node; name the node.');
    if (!extractor && request.node !== undefined)
      reasons.push(`a ${building.displayName} does not stand on a node.`);
    if (!extractor && request.at === undefined) reasons.push('it needs a place (at).');
    if (request.at !== undefined && 'onFloor' in request.at && floor === undefined) {
      reasons.push('it stands on a floor, but the request has no floor.');
    }
    refusals.push(...reasons.map((reason) => `${ref}: ${reason}`));
    if (reasons.length > 0 || !isQuarterTurn(yaw)) continue;
    checked.push({
      request,
      ref,
      building,
      buildable,
      yaw,
      rotation: request.rotation,
      recipe,
      clockSpeed: clockPercent / 100,
    });
  }

  const buildings: PlannedBuilding[] = [];
  const place = (
    c: Checked,
    position: Vec3,
    heightFrom: string,
    node?: { id: string; purity: Purity },
  ): PlannedBuilding => {
    const planned: PlannedBuilding = {
      ref: c.ref,
      className: c.building.className,
      displayName: c.building.displayName,
      name: allocate(c.building.className),
      position,
      yaw: c.yaw,
      clockSpeed: c.clockSpeed,
      heightFrom,
      boxes: solidBoxes(c.buildable).map((b) =>
        c.rotation === undefined ? placeBox(position, c.yaw, b) : boxAt(position, c.rotation, b),
      ),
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
    if (node !== undefined) planned.node = node;
    if (c.rotation !== undefined) planned.rotation = c.rotation;
    buildings.push(planned);
    return planned;
  };
  const offFloor: PlannedBuilding[] = [];

  // Extractors on their nodes, and buildings placed by position.
  const taken = takenNodes(save);
  for (const c of checked) {
    if (c.request.node !== undefined) {
      const placed = onNode(c, c.request.node, ctx, taken);
      if (typeof placed === 'string') refusals.push(`${c.ref}: ${placed}`);
      else {
        taken.set(placed.node.id, c.ref);
        place(c, placed.position, `resource node ${c.request.node}`, placed.node);
      }
      continue;
    }
    const at = c.request.at;
    if (at === undefined || 'onFloor' in at) continue;
    const resolved = resolvePoint(at, save, world);
    if (typeof resolved === 'string') refusals.push(`${c.ref}: ${resolved}`);
    else offFloor.push(place(c, resolved.position, resolved.heightFrom));
  }

  // The floors, storey by storey, with the buildings standing on each.
  const floors: PlannedFloor[] = [];
  const pieces: Piece[] = [];
  let floorHeightFrom: string | null = null;
  if (floor !== undefined) {
    const standing = checked.filter((c) => c.request.at !== undefined && 'onFloor' in c.request.at);
    const planned = planFloor(floor, standing, ctx, unlocks.building);
    refusals.push(...planned.refusals);
    floors.push(...planned.floors);
    pieces.push(...planned.pieces);
    floorHeightFrom = planned.heightFrom;
    for (const { checked: c, position } of planned.placed) {
      place(c, position, `floor ${String((c.request.at as FloorPoint).onFloor)}`);
    }
  }
  for (const piece of connections.structures ?? []) {
    if (!unlocks.building(piece.className)) {
      refusals.push(`structure: ${catalog.displayName(piece.className)} is not unlocked in this save.`);
      continue;
    }
    const buildable = world.buildable(piece.className);
    const boxes = (buildable?.clearance ?? []).map((b) => placeBox(piece.position, piece.yaw, b));
    const hit = buildings.find((b) => b.boxes.some((a) => boxes.some((c) => overlaps(a, c))));
    if (hit !== undefined) {
      refusals.push(
        `structure: a ${catalog.displayName(piece.className)} at ${at(piece.position)} overlaps ${hit.ref}.`,
      );
      continue;
    }
    pieces.push(piece);
  }

  // Each row's walkway, along the side it keeps clear.
  const walkways = lanes.flatMap(({ row, side }) => {
    const walkway = walkwayOf(row, side, buildings);
    return walkway === undefined ? [] : [walkway];
  });

  // Walkways the request places itself: a lane on the ground (the slab reaches under it), or a
  // raised one standing on a deck of thin foundations on the grid.
  const groundLanes: Box[] = [];
  for (const [i, asked] of (connections.walkways ?? []).entries()) {
    const ref = `walkway ${asked.ref ?? String(i + 1)}`;
    const from = resolvePoint(asked.from, save, world);
    const to = resolvePoint(asked.to, save, world);
    if (typeof from === 'string') {
      refusals.push(`${ref}: ${from}.`);
      continue;
    }
    if (typeof to === 'string') {
      refusals.push(`${ref}: ${to}.`);
      continue;
    }
    const width = metres(asked.width ?? 4);
    const raised = metres(asked.raised ?? 0);
    const alongX = Math.abs(to.position.x - from.position.x) >= Math.abs(to.position.y - from.position.y);
    const length = alongX
      ? Math.abs(to.position.x - from.position.x)
      : Math.abs(to.position.y - from.position.y);
    if (!(width > 0) || length < 100) {
      refusals.push(`${ref}: a walkway is at least 1 m long and wider than nothing.`);
      continue;
    }
    const floor = from.position.z + raised;
    const mid = alongX ? (from.position.y + to.position.y) / 2 : (from.position.x + to.position.x) / 2;
    const box: Box = alongX
      ? {
          min: { x: Math.min(from.position.x, to.position.x), y: mid - width / 2, z: floor },
          max: { x: Math.max(from.position.x, to.position.x), y: mid + width / 2, z: floor + headroom },
        }
      : {
          min: { x: mid - width / 2, y: Math.min(from.position.y, to.position.y), z: floor },
          max: { x: mid + width / 2, y: Math.max(from.position.y, to.position.y), z: floor + headroom },
        };
    walkways.push({ ref, box });
    if (raised <= 0) {
      groundLanes.push(box);
      continue;
    }
    if (!unlocks.building(deckClass)) {
      refusals.push(
        `${ref}: a raised walkway stands on ${catalog.displayName(deckClass)}, which is not unlocked in this save.`,
      );
      continue;
    }
    pieces.push(
      ...slabsUnder(
        [
          {
            position: { x: 0, y: 0, z: floor },
            boxes: [{ min: box.min, max: { ...box.max, z: floor + 1 } }],
            attachment: false,
          },
        ],
        deckClass,
        100,
        () => false,
      ),
    );
  }

  // Everything placed off a floor stands on a slab of its own once foundations are unlocked,
  // reaching under its row's walkway; before that it stands on the ground, and the answer says so.
  let groundNote: string | null = null;
  if ((offFloor.length > 0 || groundLanes.length > 0) && connections.slabs !== false) {
    if (unlocks.building(slabClass)) {
      const existingPieces = existingBoxes(save, world).filter((e) => e.piece);
      const standing: Standing[] = offFloor.map((b) => {
        const attachment = attachmentCategories.has(catalog.buildings.get(b.className)?.category ?? '');
        const box = footprint(b.buildable);
        return {
          position: b.position,
          boxes:
            attachment && box !== undefined && b.rotation === undefined
              ? [placeBox(b.position, b.yaw, box)]
              : b.boxes,
          attachment,
        };
      });
      for (const { row } of lanes) {
        const walkway = walkways.find((w) => w.ref === `walkway of ${row}`);
        if (walkway === undefined || !offFloor.some((b) => b.ref === `${row} 1`)) continue;
        const { min, max } = walkway.box;
        standing.push({
          position: { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: min.z },
          boxes: [{ min, max: { ...max, z: min.z + 1 } }],
          attachment: false,
        });
      }
      for (const box of groundLanes) {
        standing.push({
          position: { x: (box.min.x + box.max.x) / 2, y: (box.min.y + box.max.y) / 2, z: box.min.z },
          boxes: [{ min: box.min, max: { ...box.max, z: box.min.z + 1 } }],
          attachment: false,
        });
      }
      pieces.push(
        ...slabsUnder(standing, slabClass, slabThickness, (box) =>
          existingPieces.some((e) => overlaps(box, e.box)),
        ),
      );
    } else if (offFloor.length > 0) {
      groundNote = `${catalog.displayName(slabClass)} is not unlocked yet, so ${offFloor.map((b) => b.ref).join(', ')} ${offFloor.length === 1 ? 'stands' : 'stand'} on the ground.`;
    }
  }

  // Belts between the buildings, and power for them.
  const endpoints: Endpoint[] = buildings.map((b) => {
    const endpoint: Endpoint = {
      ref: b.ref,
      name: b.name,
      className: b.className,
      position: b.position,
      rotation: b.rotation ?? yawRotation(b.yaw),
      parts: b.buildable.components,
      drawsMW: b.powerMW,
      suppliesMW: catalog.buildings.get(b.className)?.powerProduction ?? 0,
    };
    const rate = outputPerMinute(catalog, b.className, b.clockSpeed, b.recipe?.className, b.node?.purity);
    if (rate !== undefined) endpoint.outputPerMinute = rate;
    if (b.node !== undefined) endpoint.groundZ = b.position.z - extractorHeight;
    return endpoint;
  });
  const connected: Connections = planConnections(
    { save, catalog, world, allocate, unlocked: unlocks.building, lanes: walkways },
    endpoints,
    links,
    connections.power,
    connections.given,
  );
  refusals.push(...connected.refusals);

  // A grid that falls short gets generators beside its own, until a power plant exists.
  let powerNote: string | null = null;
  const power = Array.isArray(connections.power) ? undefined : connections.power;
  if (
    power !== undefined &&
    power.addGenerators !== false &&
    connected.power !== null &&
    connected.power.shortMW > 0
  ) {
    const beside = besideGenerators(ctx, unlocks, connected.power);
    if (typeof beside === 'string') powerNote = `the grid falls short and ${beside}`;
    else {
      const again = planPlacements(ctx, [...asked, ...beside.placements], floor, {
        ...connections,
        power: { ...power, addGenerators: false },
      });
      return { ...again, addedGenerators: beside.added };
    }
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
  const first = blocked[0];
  if (first !== undefined) {
    refusals.push(
      `the floor: ${String(blocked.length)} of its pieces overlap what is already in the save, first a ${catalog.displayName(first.piece.className)} at ${at(first.piece.position)} into ${catalog.displayName(first.hit.className)}${first.hit.piece ? '' : ` ${shortName(first.hit.name)}`}.`,
    );
  }

  // Each walkway is kept clear, and stands on floor.
  refusals.push(
    ...walkwayProblems(walkways, {
      buildings,
      poles: connected.poles,
      lifts: connected.lifts,
      belts: connected.belts,
      existing: existing
        .filter((e) => !e.piece)
        .map((e) => ({ name: `${catalog.displayName(e.className)} ${shortName(e.name)}`, box: e.box })),
    }),
  );
  if (unlocks.building(slabClass)) {
    for (const { ref, box } of walkways) {
      const corners = [
        { x: box.min.x + 1, y: box.min.y + 1 },
        { x: box.max.x - 1, y: box.min.y + 1 },
        { x: box.min.x + 1, y: box.max.y - 1 },
        { x: box.max.x - 1, y: box.max.y - 1 },
      ];
      const floored = (c: { x: number; y: number }): boolean =>
        pieces.some(
          (p) =>
            Math.abs(c.x - p.position.x) <= 400 &&
            Math.abs(c.y - p.position.y) <= 400 &&
            Math.abs(p.position.z + (thicknessOf.get(p.className) ?? Infinity) / 2 - box.min.z) < 1,
        ) ||
        existing.some(
          (e) =>
            e.piece &&
            thicknessOf.has(e.className) &&
            c.x >= e.box.min.x &&
            c.x <= e.box.max.x &&
            c.y >= e.box.min.y &&
            c.y <= e.box.max.y &&
            Math.abs(e.box.max.z - box.min.z) < 1,
        );
      if (!corners.every(floored)) refusals.push(`the ${ref} runs off the floor; make the floor larger.`);
    }
  }

  // Buildings already in the save turned to new clock speeds.
  const clocks: PlannedClock[] = [];
  for (const asked of connections.clocks ?? []) {
    const name = asked.building.startsWith(levelPrefix) ? asked.building : `${levelPrefix}${asked.building}`;
    const object = save.byInstance(name);
    const className = object === undefined ? undefined : classOf(object.typePath);
    const type = className === undefined ? undefined : catalog.buildings.get(className);
    if (object === undefined || className === undefined || type === undefined) {
      refusals.push(`clock: "${asked.building}" is not a building in the save.`);
      continue;
    }
    if (type.extractor === null) {
      refusals.push(`clock: ${catalog.displayName(className)} ${shortName(name)} is not an extractor.`);
      continue;
    }
    if (!(asked.percent >= 1 && asked.percent <= 100)) {
      refusals.push(
        `clock: ${shortName(name)} would run at ${String(asked.percent)}%; the builder sets 1% to 100% (above 100% takes power shards).`,
      );
      continue;
    }
    const clock: PlannedClock = {
      name,
      className,
      fromPercent: float(object, 'mCurrentPotential', 1) * 100,
      toPercent: asked.percent,
    };
    const nodeId = refPath(object, 'mExtractableResource');
    const node = nodeId === undefined ? undefined : world.node(nodeId);
    if (node !== undefined && node.purity !== null && node.purity !== 'unknown')
      clock.node = { resource: node.resource, purity: node.purity };
    clocks.push(clock);
  }

  // Each wire costs its type's build cost for every 25 m or part of it.
  const wireUnits = connected.wires.flatMap((w) =>
    Array.from({ length: Math.max(1, Math.ceil(w.shape.length / 2500)) }, () => 'Build_PowerLine_C'),
  );
  const builtClasses = [
    ...buildings.map((b) => b.className),
    ...pieces.map((p) => p.className),
    ...connected.belts.map((b) => b.className),
    ...connected.lifts.map((l) => l.className),
    ...connected.poles.map((p) => p.className),
  ];
  const cost = costOf([...builtClasses, ...wireUnits], catalog);
  const taking = planTaking(save, cost);
  const counted = [...builtClasses, ...connected.wires.map(() => 'Build_PowerLine_C')];
  const counts = [...new Set(counted)].map((className) => ({
    className,
    displayName: catalog.displayName(className),
    count: counted.filter((c) => c === className).length,
  }));

  return {
    buildings,
    floors,
    pieces,
    floorHeightFrom,
    counts,
    powerMW: buildings.reduce((sum, b) => sum + b.powerMW, 0),
    cost,
    taken: taking.taken,
    shortfalls: taking.shortfalls,
    refusals,
    belts: connected.belts,
    lifts: connected.lifts,
    walkways,
    poles: connected.poles,
    wires: connected.wires,
    power: connected.power,
    powers: connected.powers,
    addedGenerators: null,
    powerNote,
    groundNote,
    clocks,
    nodeResources: new Map(
      buildings.flatMap((b) => {
        const resource = b.node === undefined ? undefined : world.node(b.node.id)?.resource;
        return b.node === undefined || resource === undefined ? [] : [[b.node.id, resource] as const];
      }),
    ),
    apply: (copy) =>
      applyLayout(copy, { catalog, world, buildings, pieces, connected, clocks, taken: taking.taken }),
  };
}

type Purity = 'impure' | 'normal' | 'pure';

/** The nodes extractors in the save already sit on, with what sits there. */
export function takenNodes(save: RawSave): Map<string, string> {
  const taken = new Map<string, string>();
  for (const object of save.objects) {
    const node = (object.properties as Record<string, { value?: { pathName?: string } } | undefined>)
      .mExtractableResource?.value?.pathName;
    if (node !== undefined && node !== '') taken.set(node, shortName(object.instanceName));
  }
  return taken;
}

/** Where an extractor stands on its node, or why it cannot. */
function onNode(
  c: Checked,
  nodeName: string,
  ctx: PlanContext,
  taken: Map<string, string>,
): { position: Vec3; node: { id: string; purity: Purity } } | string {
  const id = nodeName.startsWith(levelPrefix) ? nodeName : `${levelPrefix}${nodeName}`;
  const node = ctx.world.node(id);
  if (node === undefined) return `"${nodeName}" is not a resource node in the world data.`;
  if (node.position === null) return `the world data has no position for node ${nodeName}.`;
  if (node.purity === null || node.purity === 'unknown')
    return `the world data has no purity for node ${nodeName}.`;
  const occupant = taken.get(id);
  if (occupant !== undefined) return `node ${nodeName} already has ${occupant} on it.`;
  const form = ctx.catalog.items.get(node.resource)?.form;
  if (node.kind !== 'node' || form !== 'solid') {
    return `node ${nodeName} holds ${ctx.catalog.displayName(node.resource)}, which a ${c.building.displayName} cannot mine.`;
  }
  return {
    position: { x: node.position.x, y: node.position.y, z: node.position.z + extractorHeight },
    node: { id, purity: node.purity },
  };
}

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));
const partOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1);

/** The properties a build sets on one part: its joint and its wires. */
function partProperties(path: string, connected: Connections, existingWires: ObjectRef[] = []): Property[] {
  const properties: Property[] = [];
  const joint = connected.joints.get(path);
  if (joint !== undefined) properties.push(objectProperty('mConnectedComponent', levelRef(joint)));
  const wires = connected.wiresOf.get(path);
  if (wires !== undefined)
    properties.push(objectArrayProperty('mWires', [...existingWires, ...wires.map(levelRef)]));
  return properties;
}

/** Adds everything a layout plans to a parsed copy of its base save, and takes the cost. */
function applyLayout(
  copy: SatisfactorySave,
  layout: {
    catalog: Catalog;
    world: World;
    buildings: PlannedBuilding[];
    pieces: Piece[];
    connected: Connections;
    clocks: PlannedClock[];
    taken: Taken[];
  },
): Additions {
  const { catalog, world, buildings, pieces, connected, clocks, taken } = layout;
  const level = copy.levels[persistentLevel];
  if (level === undefined) throw new Error('The save has no persistent level.');
  const objects: Additions['objects'] = [];
  const builtWith = (className: string): string | null => {
    const recipe = catalog.buildings.get(className)?.buildRecipe;
    return recipe === null || recipe === undefined ? null : (catalog.recipes.get(recipe)?.path ?? null);
  };
  const buildableOf = (className: string): Buildable => {
    const buildable = world.buildable(className);
    if (buildable === undefined) throw new Error(`No parts data for ${className}.`);
    return buildable;
  };
  const componentProperties = (name: string, buildable: Buildable): Record<string, Property[]> =>
    Object.fromEntries(
      buildable.components
        .map((part) => [part.name, partProperties(`${name}.${part.name}`, connected)] as const)
        .filter(([, properties]) => properties.length > 0),
    );
  const add = (spec: Parameters<typeof makeBuilding>[0]): void => {
    const { entity, components } = makeBuilding(spec);
    objects.push(entity, ...components);
  };

  for (const b of buildings) {
    const spec: Parameters<typeof makeBuilding>[0] = {
      buildable: b.buildable,
      name: b.name,
      position: b.position,
      yaw: b.yaw,
      ...(b.rotation === undefined ? {} : { rotation: b.rotation }),
      builtWith: b.builtWith,
      clockSpeed: b.clockSpeed,
      saveVersion: copy.header.saveVersion,
      componentProperties: {
        ...componentProperties(b.name, b.buildable),
        ...(b.node === undefined ? {} : extractorLegs(b.buildable)),
      },
    };
    if (b.recipe !== undefined) spec.recipe = b.recipe.path;
    if (b.node !== undefined) spec.node = b.node.id;
    add(spec);
  }
  for (const belt of connected.belts) {
    const buildable = buildableOf(belt.className);
    add({
      buildable,
      name: belt.name,
      position: belt.shape.position,
      yaw: 0,
      builtWith: builtWith(belt.className),
      saveVersion: copy.header.saveVersion,
      properties: [splineDataProperty('mSplineData', belt.shape.points)],
      componentProperties: componentProperties(belt.name, buildable),
      specialProperties: { type: 'ConveyorSpecialProperties' },
    });
  }
  for (const lift of connected.lifts) {
    const buildable = buildableOf(lift.className);
    add({
      buildable,
      name: lift.name,
      position: lift.shape.position,
      yaw: lift.shape.yaw,
      builtWith: builtWith(lift.className),
      saveVersion: copy.header.saveVersion,
      properties: [
        transformProperty('mTopTransform', yawRotation(lift.shape.topYaw), {
          x: 0,
          y: 0,
          z: lift.shape.height,
        }),
        objectArrayProperty('mSnappedPassthroughs', [assetRef(''), assetRef('')]),
      ],
      componentProperties: componentProperties(lift.name, buildable),
      specialProperties: { type: 'ConveyorSpecialProperties' },
    });
  }
  for (const pole of connected.poles) {
    const buildable = buildableOf(pole.className);
    add({
      buildable,
      name: pole.name,
      position: pole.position,
      yaw: 0,
      builtWith: builtWith(pole.className),
      saveVersion: copy.header.saveVersion,
      componentProperties: componentProperties(pole.name, buildable),
    });
  }
  for (const wire of connected.wires) {
    add({
      buildable: buildableOf('Build_PowerLine_C'),
      name: wire.name,
      position: wire.shape.position,
      yaw: 0,
      builtWith: builtWith('Build_PowerLine_C'),
      saveVersion: copy.header.saveVersion,
      properties: [
        wireInstancesProperty('mWireInstances', [wire.shape.instance]),
        floatProperty('mCachedLength', wire.shape.length),
      ],
      specialProperties: {
        type: 'PowerLineSpecialProperties',
        source: levelRef(wire.source),
        target: levelRef(wire.target),
      },
    });
  }
  level.objects.push(...objects);

  // Joints and wires on objects already in the save.
  const added = new Set(objects.map((o) => o.instanceName));
  const byName = new Map(
    Object.values(copy.levels).flatMap((l) => l.objects.map((o) => [o.instanceName, o] as const)),
  );
  const modified: NonNullable<Additions['modified']> = [];
  for (const path of new Set([...connected.joints.keys(), ...connected.wiresOf.keys()])) {
    if (added.has(path)) continue;
    const component = byName.get(path);
    if (component === undefined)
      throw new Error(`${partOf(path)} of ${shortName(ownerOf(path))} is missing from the save.`);
    const existingWires = (
      (component.properties.mWires as { values?: ObjectRef[] } | undefined)?.values ?? []
    ).map((r) => ({
      levelName: r.levelName,
      pathName: r.pathName,
    }));
    for (const property of partProperties(path, connected, existingWires))
      component.properties[property.name] = property;
    modified.push(component);
  }
  for (const clock of clocks) {
    const building = byName.get(clock.name);
    if (building === undefined) throw new Error(`${shortName(clock.name)} is missing from the save.`);
    for (const property of [
      floatProperty('mCurrentPotential', clock.toPercent / 100),
      floatProperty('mPendingPotential', clock.toPercent / 100),
    ])
      building.properties[property.name] = property;
    modified.push(building);
  }

  const lightweight: Additions['lightweight'] = [];
  for (const className of [...new Set(pieces.map((p) => p.className))]) {
    const buildable = buildableOf(className);
    const recipePath = builtWith(className);
    if (recipePath === null) throw new Error(`No build recipe for ${className}.`);
    const instances = pieces
      .filter((p) => p.className === className)
      .map((p) => lightweightInstance(p, recipePath, swatchInSave(copy, buildable.classPath)));
    addLightweight(copy, buildable.classPath, instances);
    lightweight.push({ typePath: buildable.classPath, transforms: instances.map((i) => i.transform) });
  }
  takeFromCopy(copy, taken);
  return { objects, lightweight, modified };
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
      const spot = onFloor(slab, top, point.x, point.y);
      placed.push({ checked: c, position: { ...spot, z: spot.z + metres(point.z ?? 0) } });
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

/** Generators added to cover a grid's shortfall, and what they burn. */
export interface AddedGenerators {
  className: string;
  count: number;
  /** Fuel for all of them together, per minute, for each fuel they take. */
  fuelPerMinute: { item: string; perMinute: number }[];
}

/** Generator types the builder can feed by belt alone: fuel generators with no fluid alongside. */
function feedableByBelt(catalog: Catalog, className: string): boolean {
  const type = catalog.buildings.get(className);
  return (
    type !== undefined &&
    type.category === 'BuildableGeneratorFuel' &&
    type.powerProduction > 0 &&
    type.fuels.length > 0 &&
    type.fuels.every((f) => f.supplemental === undefined && ctxForm(catalog, f.fuel) === 'solid')
  );
}

function ctxForm(catalog: Catalog, item: string): string | undefined {
  return catalog.items.get(item)?.form;
}

/** What a number of generators of a type burn together, per minute, for each fuel. */
export function fuelPerMinute(
  catalog: Catalog,
  className: string,
  count: number,
): { item: string; perMinute: number }[] {
  const type = catalog.buildings.get(className);
  if (type === undefined) return [];
  return type.fuels
    .map((f) => ({ item: f.fuel, energy: catalog.items.get(f.fuel)?.energyValue ?? 0 }))
    .filter((f) => f.energy > 0)
    .map((f) => ({ item: f.item, perMinute: (count * type.powerProduction * 60) / f.energy }));
}

/** The best generator the save has unlocked that the builder can feed by belt, or undefined. */
export function bestGenerator(catalog: Catalog, world: World, unlocks: Unlocks): string | undefined {
  return [...catalog.buildings.values()]
    .filter(
      (b) =>
        feedableByBelt(catalog, b.className) &&
        unlocks.building(b.className) &&
        world.buildable(b.className) !== undefined,
    )
    .sort((a, b) => b.powerProduction - a.powerProduction)[0]?.className;
}

/**
 * Enough generators to cover a shortfall, in a line beside the grid's first generator (of its
 * type when the builder can feed it, otherwise the best it can), in the first direction clear of
 * what is built.
 */
function besideGenerators(
  ctx: PlanContext,
  unlocks: Unlocks,
  report: PowerReport,
): { placements: PlacementRequest[]; added: AddedGenerators } | string {
  const { save, catalog, world } = ctx;
  const anchorName = report.generators[0] ?? report.uncounted[0];
  if (anchorName === undefined) return 'the grid has no generators to add more beside';
  const anchor = save.byInstance(`${levelPrefix}${anchorName}`);
  if (anchor === undefined) return `generator ${anchorName} is missing from the save`;
  const anchorClass = classOf(anchor.typePath);
  const className =
    feedableByBelt(catalog, anchorClass) &&
    unlocks.building(anchorClass) &&
    world.buildable(anchorClass) !== undefined
      ? anchorClass
      : bestGenerator(catalog, world, unlocks);
  const type = className === undefined ? undefined : catalog.buildings.get(className);
  const buildable = className === undefined ? undefined : world.buildable(className);
  const box = buildable === undefined ? undefined : footprint(buildable);
  if (className === undefined || type === undefined || buildable === undefined || box === undefined) {
    return 'no generator the builder can feed by belt is unlocked';
  }
  const count = Math.ceil(report.shortMW / type.powerProduction - 1e-9);
  const existing = existingBoxes(save, world).filter((e) => !e.piece);
  const origin = (anchor as SaveObject & Transformed).transform?.translation;
  if (origin === undefined) return `generator ${anchorName} has no place in the save`;
  const width = (box.max.x - box.min.x) / 100 + 1;
  const depth = (box.max.y - box.min.y) / 100 + 1;
  // Next to it first, then a spacing or two further out, in each direction in turn.
  for (const start of [1, 2, 3]) {
    for (const [dx, dy] of [
      [width, 0],
      [-width, 0],
      [0, depth],
      [0, -depth],
    ] as const) {
      const offsets = Array.from({ length: count }, (_, i) => ({ x: dx * (start + i), y: dy * (start + i) }));
      const clear = offsets.every((o) => {
        const at = { x: origin.x + o.x * 100, y: origin.y + o.y * 100, z: origin.z };
        return solidBoxes(buildable).every((box) =>
          existing.every((e) => !overlaps(placeBox(at, 0, box), e.box)),
        );
      });
      if (!clear) continue;
      return {
        placements: offsets.map((o, i) => ({
          ref: `added ${type.displayName} ${String(i + 1)}`,
          type: className,
          at: { near: anchorName, offset: { x: o.x, y: o.y } },
        })),
        added: { className, count, fuelPerMinute: fuelPerMinute(catalog, className, count) },
      };
    }
  }
  return `there is no clear spot beside ${anchorName} for ${String(count)} more generators`;
}
