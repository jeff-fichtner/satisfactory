import type { Blueprint, SaveEntity, SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import { classOf } from '../save/parse.js';
import { bool } from '../save/props.js';
import { splineLength, type BeltShape } from './belts.js';
import type { GivenConnections, PortRef } from './connect.js';
import { cell, type Piece } from './floors.js';
import { normalizeYaw, rotate, turn, type QuarterTurn } from './geometry.js';
import type { PlacementRequest } from './layout.js';
import type { Quat, SplinePoint, Vec3 } from './props.js';

/**
 * A blueprint stamped into a save. Its origin (the designer's centre, on its floor) goes to the
 * point asked, moved onto the world grid so its foundations land on the grid's cells, and every
 * object turns about it by the quarter turns asked. Its buildings become the builder's own
 * placements (recipe, clock speed and rotation kept), its belts and lifts keep their shapes, its
 * wires the connections they join, and its foundations, walls and other lightweight pieces become
 * pieces; nothing is added (no slabs, walkways or power beyond its own).
 * Each object takes a new name, and every join between its objects is kept; an end joined to
 * something left out stays open. Properties are not copied: each object is rebuilt the way the
 * builder writes it, whatever save version the blueprint came from. A type the builder cannot
 * make, or a lift or piece standing off a quarter turn, refuses the stamp by name, unless that
 * type is left out.
 */

export interface StampRequest {
  /** Where the blueprint's origin goes (cm), before it is moved onto the grid. */
  at: Vec3;
  yaw: QuarterTurn;
  /** Types to leave out (class or display names). */
  leaveOut?: string[] | undefined;
}

export interface StampPlan {
  /** The origin on the grid (cm). */
  origin: Vec3;
  placements: PlacementRequest[];
  structures: Piece[];
  given: GivenConnections;
  /** Types left out, and how many of each. */
  leftOut: { className: string; count: number }[];
  refusals: string[];
}

interface Transformed {
  transform?: { translation: Vec3; rotation: Quat; scale3d?: Vec3 };
}

interface PropertyValue {
  value?: unknown;
  values?: unknown[];
}

/** Building categories the builder places as standalone buildings, as the layout does. */
const standaloneCategories = new Set([
  'BuildableManufacturer',
  'BuildableGeneratorFuel',
  'BuildableStorage',
  'BuildablePowerPole',
  'BuildableAttachmentSplitter',
  'BuildableAttachmentMerger',
]);

const shortName = (name: string): string => name.slice(name.lastIndexOf('.') + 1);
const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));
const partOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1);

function property(object: SaveObject, name: string): PropertyValue | undefined {
  return (object.properties as Record<string, PropertyValue | undefined>)[name];
}

function refPathOf(value: unknown): string | undefined {
  const path = (value as { pathName?: string } | undefined)?.pathName;
  return path === undefined || path === '' ? undefined : path;
}

/** Degrees about the vertical, and whether the rotation is about the vertical only. */
function yawOf(q: Quat): { yaw: number; level: boolean } {
  const yaw = (Math.atan2(2 * (q.w * q.z + q.x * q.y), 1 - 2 * (q.y * q.y + q.z * q.z)) * 180) / Math.PI;
  return { yaw, level: Math.abs(q.x) < 1e-4 && Math.abs(q.y) < 1e-4 };
}

/** The quarter turn a yaw sits on, or undefined when it sits between. */
function quarterOf(yaw: number): QuarterTurn | undefined {
  const turned = normalizeYaw(Math.round(yaw / 90) * 90);
  if (Math.abs(normalizeYaw(yaw - turned + 180) - 180) > 0.01) return undefined;
  return turned as QuarterTurn;
}

/** A spline point turned by a rotation. */
function turnPoint(q: Quat, p: SplinePoint): SplinePoint {
  return {
    location: rotate(q, p.location),
    arriveTangent: rotate(q, p.arriveTangent),
    leaveTangent: rotate(q, p.leaveTangent),
  };
}

/** The product of two rotations: b applied first, then a. */
function compose(a: Quat, b: Quat): Quat {
  return {
    w: a.w * b.w - a.x * b.x - a.y * b.y - a.z * b.z,
    x: a.w * b.x + a.x * b.w + a.y * b.z - a.z * b.y,
    y: a.w * b.y - a.x * b.z + a.y * b.w + a.z * b.x,
    z: a.w * b.z + a.x * b.y - a.y * b.x + a.z * b.w,
  };
}

function quarterRotation(yaw: QuarterTurn): Quat {
  const half = (yaw * Math.PI) / 360;
  return { x: 0, y: 0, z: Math.sin(half), w: Math.cos(half) };
}

function splineOf(object: SaveObject): SplinePoint[] {
  const values = (property(object, 'mSplineData')?.values ?? []) as {
    properties?: Record<string, { value?: Vec3 } | undefined>;
  }[];
  const vector = (v: { value?: Vec3 } | undefined): Vec3 => v?.value ?? { x: 0, y: 0, z: 0 };
  return values.map((p) => ({
    location: vector(p.properties?.Location),
    arriveTangent: vector(p.properties?.ArriveTangent),
    leaveTangent: vector(p.properties?.LeaveTangent),
  }));
}

function topOf(object: SaveObject): { rotation: Quat; height: number } {
  const value = property(object, 'mTopTransform')?.value as
    { properties?: { Rotation?: { value?: Quat }; Translation?: { value?: Vec3 } } } | undefined;
  return {
    rotation: value?.properties?.Rotation?.value ?? { x: 0, y: 0, z: 0, w: 1 },
    height: value?.properties?.Translation?.value?.z ?? 0,
  };
}

export function stampOf(blueprint: Blueprint, catalog: Catalog, request: StampRequest): StampPlan {
  const leaveOut = new Set(
    (request.leaveOut ?? []).map((t) => {
      const wanted = t.toLowerCase();
      const match = [...catalog.buildings.values()].find(
        (b) => b.className.toLowerCase() === wanted || b.displayName.toLowerCase() === wanted,
      );
      return match?.className ?? t;
    }),
  );
  // The designer's centre lies on a cell edge when it is an even number of cells across, so its
  // foundations' centres sit half a cell off it.
  const dimension = blueprint.header.designerDimension;
  if (dimension === undefined)
    throw new Error(`blueprint "${blueprint.name}" has no designer size in its header.`);
  const off = { x: dimension.x % 2 === 0 ? cell / 2 : 0, y: dimension.y % 2 === 0 ? cell / 2 : 0 };
  const along = request.yaw === 90 || request.yaw === 270 ? { x: off.y, y: off.x } : off;
  const origin = {
    x: Math.round((request.at.x - along.x) / cell) * cell + along.x,
    y: Math.round((request.at.y - along.y) / cell) * cell + along.y,
    z: Math.round(request.at.z / 100) * 100,
  };
  const turnBy = quarterRotation(request.yaw);
  const place = (local: Vec3): Vec3 => {
    const t = turn(local, request.yaw);
    return { x: origin.x + t.x, y: origin.y + t.y, z: origin.z + t.z };
  };
  const plan: StampPlan = {
    origin,
    placements: [],
    structures: [],
    given: { belts: [], lifts: [], joins: [], wires: [] },
    leftOut: [],
    refusals: [],
  };

  const entities = blueprint.objects.filter(
    (o): o is SaveEntity & Transformed => (o as Transformed).transform !== undefined,
  );
  const kept = new Set<string>();
  const leftOut = new Map<string, number>();
  const unknown = new Map<string, number>();
  const angled: string[] = [];
  for (const object of entities) {
    const className = classOf(object.typePath);
    const transform = object.transform;
    if (leaveOut.has(className)) {
      leftOut.set(className, (leftOut.get(className) ?? 0) + 1);
      continue;
    }
    const type = catalog.buildings.get(className);
    const category = type?.category ?? '';
    const ref = shortName(object.instanceName);
    const at = place(transform.translation);
    const rotation = yawOf(transform.rotation);
    const yaw = quarterOf(rotation.yaw + request.yaw);
    if (className.startsWith('Build_ConveyorBelt')) {
      const q = compose(turnBy, transform.rotation);
      const points = splineOf(object).map((p) => turnPoint(q, p));
      const shape: BeltShape = { position: at, points, length: splineLength(points), straight: false };
      plan.given.belts.push({ ref, className, shape });
    } else if (className.startsWith('Build_ConveyorLift')) {
      const top = topOf(object);
      const topYaw = quarterOf(yawOf(top.rotation).yaw);
      if (yaw === undefined || topYaw === undefined || !rotation.level) {
        angled.push(ref);
        continue;
      }
      // A lift an older game marked reversed takes items in at its far end; saves now always
      // start a lift at its input, so it is turned end for end, its ports keeping their names.
      const reversed = bool(object, 'mIsReversed');
      const shape = reversed
        ? {
            position: place({ ...transform.translation, z: transform.translation.z + top.height }),
            yaw: normalizeYaw(yaw + topYaw) as QuarterTurn,
            height: -top.height,
            topYaw: normalizeYaw(-topYaw) as QuarterTurn,
          }
        : { position: at, yaw, height: top.height, topYaw };
      plan.given.lifts.push({ ref, className, shape });
    } else if (className === 'Build_PowerLine_C') {
      const special = object.specialProperties as { source?: unknown; target?: unknown } | undefined;
      const source = refPathOf(special?.source);
      const target = refPathOf(special?.target);
      if (source !== undefined && target !== undefined)
        plan.given.wires.push({
          source: { ref: shortName(ownerOf(source)), part: partOf(source) },
          target: { ref: shortName(ownerOf(target)), part: partOf(target) },
        });
      continue;
    } else if (category.endsWith('Lightweight')) {
      if (yaw === undefined || !rotation.level) {
        angled.push(ref);
        continue;
      }
      plan.structures.push({ className, position: at, yaw });
    } else if (standaloneCategories.has(category)) {
      // A building that is level on a quarter turn turns by yaw; any other (a pole under a
      // floor, a machine set at an angle) keeps its whole rotation.
      const placement: PlacementRequest = {
        ref,
        type: className,
        at: { x: at.x / 100, y: at.y / 100, z: at.z / 100 },
        ...(yaw !== undefined && rotation.level
          ? { yaw }
          : { rotation: compose(turnBy, transform.rotation) }),
      };
      const recipe = refPathOf(property(object, 'mCurrentRecipe')?.value);
      if (recipe !== undefined) placement.recipe = classOf(recipe);
      const clock = property(object, 'mCurrentPotential')?.value;
      if (typeof clock === 'number' && Math.abs(clock - 1) > 1e-6)
        placement.clockPercent = Math.round(clock * 1e6) / 1e4;
      plan.placements.push(placement);
    } else {
      unknown.set(className, (unknown.get(className) ?? 0) + 1);
      continue;
    }
    kept.add(object.instanceName);
  }
  const keptRefs = new Set([...kept].map(shortName));
  plan.given.wires = plan.given.wires.filter((w) => keptRefs.has(w.source.ref) && keptRefs.has(w.target.ref));

  // Every join between two kept objects, once.
  const seen = new Set<string>();
  for (const component of blueprint.objects) {
    const joined = refPathOf(property(component, 'mConnectedComponent')?.value);
    if (joined === undefined) continue;
    const a = component.instanceName;
    if (!kept.has(ownerOf(a)) || !kept.has(ownerOf(joined))) continue;
    const key = [a, joined].sort().join(' ');
    if (seen.has(key)) continue;
    seen.add(key);
    const end = (path: string): PortRef => ({ ref: shortName(ownerOf(path)), part: partOf(path) });
    plan.given.joins.push({ a: end(a), b: end(joined) });
  }

  plan.leftOut = [...leftOut].map(([className, count]) => ({ className, count }));
  for (const [className, count] of unknown) {
    plan.refusals.push(
      `the blueprint holds ${String(count)} ${catalog.displayName(className)} (${className}), which the builder cannot make; leave it out to stamp the rest.`,
    );
  }
  if (angled.length > 0)
    plan.refusals.push(
      `${String(angled.length)} of its objects stand at an angle the builder cannot place, first ${angled[0] ?? ''}.`,
    );
  return plan;
}
