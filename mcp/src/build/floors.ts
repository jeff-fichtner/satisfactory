import type { SatisfactorySave } from '@etothepii/satisfactory-file-parser';
import { classOf, type Transform } from '../save/parse.js';
import { yawRotation, type Box, type QuarterTurn } from './geometry.js';
import type { ObjectRef, Vec3 } from './props.js';

/**
 * Floors on the game's world grid: foundations with their centres on multiples of 8 m and their
 * tops on whole metres, stacked into storeys, walled round their outer edges, with an optional
 * flat roof. Each storey's height clears the tallest building standing on the floor below,
 * rounded up to whole 4 m walls. Foundations, walls and roofs are lightweight instances in the
 * save, listed under their type.
 */

export const cell = 800;
const wall = 400;
const metre = 100;

export type Side = 'north' | 'south' | 'east' | 'west';

/** A slab of foundations: its north-west cell's centre, its size in cells, and its thickness. */
export interface Slab {
  /** The north-west cell's centre (cm), on the grid. */
  origin: { x: number; y: number };
  /** Cells east (x) and south (y). */
  size: { x: number; y: number };
  /** Foundation thickness, cm: 100, 200 or 400. */
  thickness: number;
}

/** A piece the save stores as a lightweight instance. */
export interface Piece {
  className: string;
  position: Vec3;
  yaw: QuarterTurn;
}

/** The grid cell centre nearest a point: the centre of the cell the point is in. */
export function snapToGrid(x: number, y: number): { x: number; y: number } {
  return { x: Math.round(x / cell) * cell + 0, y: Math.round(y / cell) * cell + 0 };
}

/** The lowest whole-metre top that keeps a foundation of this thickness at or above a ground height. */
export function topAbove(ground: number, thickness: number): number {
  return Math.ceil((ground + thickness) / metre) * metre;
}

/** Height from one floor's top to the next floor's underside: the tallest building on it, in whole walls. */
export function storeyGap(tallestOnFloor: number): number {
  return Math.max(wall, Math.ceil(tallestOnFloor / wall) * wall);
}

/** A point on a floor, given in metres east and south of the slab's north-west edge. */
export function onFloor(slab: Slab, top: number, x: number, y: number): Vec3 {
  return { x: slab.origin.x - cell / 2 + x * metre, y: slab.origin.y - cell / 2 + y * metre, z: top };
}

/** The foundations of one floor whose top is at `top`. */
export function foundations(slab: Slab, top: number, className: string): Piece[] {
  const pieces: Piece[] = [];
  for (let i = 0; i < slab.size.x; i++) {
    for (let j = 0; j < slab.size.y; j++) {
      pieces.push({
        className,
        position: { x: slab.origin.x + i * cell, y: slab.origin.y + j * cell, z: top - slab.thickness / 2 },
        yaw: 0,
      });
    }
  }
  return pieces;
}

/**
 * Walls round a floor's outer edges, from its top up `height` (whole walls), leaving out the
 * wall segments listed as openings (a side and a cell index along it, counted from north or west).
 */
export function walls(
  slab: Slab,
  top: number,
  height: number,
  className: string,
  openings: { side: Side; cell: number }[],
): Piece[] {
  const pieces: Piece[] = [];
  const open = (side: Side, i: number): boolean => openings.some((o) => o.side === side && o.cell === i);
  const west = slab.origin.x - cell / 2;
  const east = slab.origin.x + (slab.size.x - 1) * cell + cell / 2;
  const north = slab.origin.y - cell / 2;
  const south = slab.origin.y + (slab.size.y - 1) * cell + cell / 2;
  for (let row = 0; row < height / wall; row++) {
    const z = top + row * wall;
    for (let i = 0; i < slab.size.x; i++) {
      const x = slab.origin.x + i * cell;
      if (!open('north', i)) pieces.push({ className, position: { x, y: north, z }, yaw: 90 });
      if (!open('south', i)) pieces.push({ className, position: { x, y: south, z }, yaw: 90 });
    }
    for (let j = 0; j < slab.size.y; j++) {
      const y = slab.origin.y + j * cell;
      if (!open('west', j)) pieces.push({ className, position: { x: west, y, z }, yaw: 0 });
      if (!open('east', j)) pieces.push({ className, position: { x: east, y, z }, yaw: 0 });
    }
  }
  return pieces;
}

const none: ObjectRef = { levelName: '', pathName: '' };

interface LightweightInstance {
  transform: Transform;
  [field: string]: unknown;
}

interface LightweightGroup {
  typeReference: ObjectRef;
  instances: LightweightInstance[];
}

/**
 * A lightweight instance as the game writes one for a newly built piece: no paint, material,
 * pattern or skin; the colour swatch given (the one this type already wears in the save, or none,
 * which the game shows as the type's default); the recipe it was built with; built by no player.
 */
export function lightweightInstance(
  piece: Piece,
  recipePath: string,
  swatch: ObjectRef,
): LightweightInstance {
  return {
    transform: {
      rotation: yawRotation(piece.yaw),
      translation: { ...piece.position },
      scale3d: { x: 1, y: 1, z: 1 },
    },
    primaryColor: { r: 0, g: 0, b: 0, a: 1 },
    secondaryColor: { r: 0, g: 0, b: 0, a: 1 },
    usedSwatchSlot: { ...swatch },
    usedMaterial: { ...none },
    usedPattern: { ...none },
    usedSkin: { ...none },
    usedRecipe: { levelName: '', pathName: recipePath },
    usedPaintFinish: { ...none },
    patternRotation: 0,
    blueprintProxy: { ...none },
    instanceSpecificData: { hasValidStruct: false },
    builtBy: { serviceProvider: 0, playerInfoTableIndex: -1 },
  };
}

function groupsOf(save: SatisfactorySave): LightweightGroup[] {
  const subsystem = save.levels.Persistent_Level?.objects.find(
    (o) => classOf(o.typePath) === 'FGLightweightBuildableSubsystem',
  );
  const special = subsystem?.specialProperties as { buildables?: LightweightGroup[] } | undefined;
  if (special?.buildables === undefined) throw new Error('The save has no lightweight buildable subsystem.');
  return special.buildables;
}

/** The colour swatch a type's pieces already wear in the save, or none. */
export function swatchInSave(save: SatisfactorySave, typePath: string): ObjectRef {
  const instance = groupsOf(save).find((g) => g.typeReference.pathName === typePath)?.instances[0];
  const swatch = instance?.usedSwatchSlot as ObjectRef | undefined;
  return swatch === undefined ? { ...none } : { levelName: swatch.levelName, pathName: swatch.pathName };
}

/** Appends instances of one type to a parsed save, adding the type's entry when it has none. */
export function addLightweight(
  save: SatisfactorySave,
  typePath: string,
  instances: LightweightInstance[],
): void {
  const groups = groupsOf(save);
  let group = groups.find((g) => g.typeReference.pathName === typePath);
  if (group === undefined) {
    group = { typeReference: { levelName: '', pathName: typePath }, instances: [] };
    groups.push(group);
  }
  group.instances.push(...instances);
}

/** A building standing off any floor, for the slab laid under it. */
export interface Standing {
  position: Vec3;
  /** Its solid boxes in world space. */
  boxes: Box[];
  /** A splitter or merger rides on the slab of the machine it serves, at port height above it. */
  attachment: boolean;
}

/** How far (cm) from its machine, and how high above its base, a splitter or merger rides on its slab. */
const attachmentReach = 1500;
const attachmentRise = 300;

/**
 * Foundations under buildings that stand off any floor: the grid cells under each machine's
 * footprint, their tops at its base, with each splitter and merger covered by the slab of the
 * nearest machine it rides above. A cell `taken` reports (a foundation already there) is left out.
 */
export function slabsUnder(
  standing: Standing[],
  className: string,
  thickness: number,
  taken: (cellBox: Box) => boolean,
): Piece[] {
  const machines = standing.filter((s) => !s.attachment);
  const cells = new Map<string, Vec3>();
  const cover = (boxes: Box[], top: number): void => {
    for (const box of boxes) {
      const iMin = Math.floor((box.min.x + 1 + cell / 2) / cell);
      const iMax = Math.ceil((box.max.x - 1 - cell / 2) / cell);
      const jMin = Math.floor((box.min.y + 1 + cell / 2) / cell);
      const jMax = Math.ceil((box.max.y - 1 - cell / 2) / cell);
      for (let i = iMin; i <= iMax; i++) {
        for (let j = jMin; j <= jMax; j++) {
          cells.set(`${String(i)},${String(j)},${String(top)}`, { x: i * cell + 0, y: j * cell + 0, z: top });
        }
      }
    }
  };
  for (const m of machines) cover(m.boxes, m.position.z);
  for (const a of standing.filter((s) => s.attachment)) {
    const host = machines
      .filter((m) => a.position.z >= m.position.z && a.position.z <= m.position.z + attachmentRise)
      .map((m) => ({ m, d: Math.hypot(a.position.x - m.position.x, a.position.y - m.position.y) }))
      .filter(({ d }) => d <= attachmentReach)
      .sort((p, q) => p.d - q.d)[0]?.m;
    if (host !== undefined) cover(a.boxes, host.position.z);
  }
  return [...cells.values()]
    .filter((c) => {
      const box: Box = {
        min: { x: c.x - cell / 2, y: c.y - cell / 2, z: c.z - thickness },
        max: { x: c.x + cell / 2, y: c.y + cell / 2, z: c.z },
      };
      return !taken(box);
    })
    .map((c) => ({ className, position: { x: c.x, y: c.y, z: c.z - thickness / 2 }, yaw: 0 as const }));
}
