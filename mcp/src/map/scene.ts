import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import { add, boxAt, footprint, rotate } from '../build/geometry.js';
import type { Quat, Vec3 } from '../build/props.js';
import type { Catalog } from '../gamedata/catalog.js';
import { crashSiteStates } from '../save/crash-sites.js';
import { buildModel } from '../save/model.js';
import { classOf, type RawSave } from '../save/parse.js';
import { arrayValues, refClass } from '../save/props.js';
import type { World } from '../world/world.js';

/**
 * What a top-down map of a save shows: every building and lightweight piece as its footprint (from
 * the world data's parts; a 4 m square, or 8 m for a foundation, when the world data does not have
 * the build), belts as their splines and power lines as straight lines, and the world's resource
 * nodes, crash sites and collectibles marked taken or free. A map can keep to a region, a height
 * range or one floor (floors are the heights many foundation tops gather at, a storey apart), show only some
 * categories, and highlight buildings by type, the recipe they run, or the item they make.
 */

export type MapCategory =
  | 'machines'
  | 'extractors'
  | 'generators'
  | 'storage'
  | 'logistics'
  | 'power'
  | 'structures'
  | 'other'
  | 'nodes'
  | 'crash sites'
  | 'collectibles';

export const mapCategories: MapCategory[] = [
  'machines',
  'extractors',
  'generators',
  'storage',
  'logistics',
  'power',
  'structures',
  'other',
  'nodes',
  'crash sites',
  'collectibles',
];

export interface Area {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface MapItem {
  id: string;
  className: string;
  category: MapCategory;
  /** Its footprint in world space (cm). */
  area: Area;
  /** Its base height (cm). */
  z: number;
  /** Its top (cm). */
  top: number;
  highlight: boolean;
  /** For nodes, crash sites and collectibles. */
  state?: 'taken' | 'free';
}

export interface MapLine {
  id: string;
  className: string;
  category: 'logistics' | 'power';
  points: Vec3[];
  highlight: boolean;
}

export interface MapRequest {
  /** A centre and size in metres, or the area round a building by object name. */
  region?: { centre: { x: number; y: number }; size: number } | { around: string; size: number } | undefined;
  /** Metres, bottom inclusive, top exclusive. */
  heightRange?: { min: number; max: number } | undefined;
  /** A floor by number from the lowest (1), instead of a height range. */
  floor?: number | undefined;
  categories?: MapCategory[] | undefined;
  highlight?:
    { type?: string | undefined; recipe?: string | undefined; item?: string | undefined } | undefined;
}

export interface MapScene {
  area: Area;
  /** The heights shown (cm), when limited. */
  heightRange: { min: number; max: number } | null;
  /** Floor heights found (cm), lowest first. */
  floors: number[];
  items: MapItem[];
  lines: MapLine[];
}

interface Transformed {
  transform?: { translation: Vec3; rotation: Quat };
}

const defaultHalf = 200;

function categoryOf(catalogCategory: string | undefined, className: string): MapCategory {
  const c = catalogCategory ?? '';
  if (c.startsWith('BuildableManufacturer')) return 'machines';
  if (c === 'BuildableResourceExtractor' || c === 'BuildableWaterPump' || c === 'BuildableFrackingExtractor')
    return 'extractors';
  if (c.startsWith('BuildableGenerator')) return 'generators';
  if (c.startsWith('BuildableStorage')) return 'storage';
  if (
    c.startsWith('BuildableConveyor') ||
    c.startsWith('BuildableAttachment') ||
    c.startsWith('BuildablePipe') ||
    c.startsWith('BuildablePole') ||
    className.includes('Pipeline')
  )
    return 'logistics';
  if (c.startsWith('BuildablePower') || c === 'BuildableWire' || className.includes('PowerSwitch'))
    return 'power';
  if (c.endsWith('Lightweight') || c.startsWith('BuildableFoundation') || c.startsWith('BuildableWall'))
    return 'structures';
  return 'other';
}

function areaOf(box: { min: Vec3; max: Vec3 }): Area {
  return { minX: box.min.x, minY: box.min.y, maxX: box.max.x, maxY: box.max.y };
}

const overlapsArea = (a: Area, b: Area): boolean =>
  a.minX <= b.maxX && a.maxX >= b.minX && a.minY <= b.maxY && a.maxY >= b.minY;

export function buildScene(
  save: RawSave,
  catalog: Catalog,
  world: World | undefined,
  request: MapRequest = {},
): MapScene {
  const shown = new Set(request.categories ?? mapCategories);
  const model = new Map(buildModel(save, catalog).buildings.map((b) => [b.id, b]));
  const wanted = (s: string | undefined): string | undefined => s?.toLowerCase();
  const highlightType = wanted(request.highlight?.type);
  const highlightRecipe = wanted(request.highlight?.recipe);
  const highlightItem = wanted(request.highlight?.item);
  const matches = (className: string, value: string | undefined): boolean =>
    value !== undefined &&
    (className.toLowerCase() === value || catalog.displayName(className).toLowerCase() === value);
  const highlighted = (object: SaveObject, className: string): boolean => {
    if (matches(className, highlightType)) return true;
    const recipe = refClass(object, 'mCurrentRecipe');
    if (recipe !== undefined && matches(recipe, highlightRecipe)) return true;
    if (recipe !== undefined && highlightItem !== undefined)
      return (catalog.recipes.get(recipe)?.products ?? []).some((p) => matches(p.item, highlightItem));
    const node = model.get(object.instanceName)?.extractsFrom;
    const resource = node === undefined ? undefined : world?.node(node)?.resource;
    return resource !== undefined && matches(resource, highlightItem);
  };
  const boxOf = (className: string, at: Vec3, rotation: Quat): { min: Vec3; max: Vec3 } => {
    const buildable = world?.buildable(className);
    const box = buildable === undefined ? undefined : footprint(buildable);
    if (box !== undefined) return boxAt(at, rotation, box);
    const half = className.includes('Foundation') ? 400 : defaultHalf;
    return {
      min: { x: at.x - half, y: at.y - half, z: at.z },
      max: { x: at.x + half, y: at.y + half, z: at.z + 2 * half },
    };
  };

  const items: MapItem[] = [];
  const lines: MapLine[] = [];
  for (const object of save.objects) {
    const className = classOf(object.typePath);
    const transform = (object as SaveObject & Transformed).transform;
    if (!className.startsWith('Build_') || transform === undefined) continue;
    const category = categoryOf(catalog.buildings.get(className)?.category, className);
    if (
      className.startsWith('Build_ConveyorBelt') ||
      catalog.buildings.get(className)?.pipeFlowPerMinute != null
    ) {
      const values = arrayValues(object, 'mSplineData') as { properties?: { Location?: { value?: Vec3 } } }[];
      const points = values.map((v) =>
        add(
          transform.translation,
          rotate(transform.rotation, v.properties?.Location?.value ?? { x: 0, y: 0, z: 0 }),
        ),
      );
      lines.push({ id: object.instanceName, className, category: 'logistics', points, highlight: false });
      continue;
    }
    if (className === 'Build_PowerLine_C') {
      const special = object.specialProperties as
        { source?: { pathName?: string }; target?: { pathName?: string } } | undefined;
      const ends = [special?.source?.pathName, special?.target?.pathName].map((p) => {
        if (p === undefined || p === '') return undefined;
        const owner = save.byInstance(p.slice(0, p.lastIndexOf('.'))) as
          (SaveObject & Transformed) | undefined;
        return owner?.transform?.translation;
      });
      const [a, b] = ends;
      if (a !== undefined && b !== undefined)
        lines.push({
          id: object.instanceName,
          className,
          category: 'power',
          points: [a, b],
          highlight: false,
        });
      continue;
    }
    const box = boxOf(className, transform.translation, transform.rotation);
    items.push({
      id: object.instanceName,
      className,
      category,
      area: areaOf(box),
      z: transform.translation.z,
      top: box.max.z,
      highlight: highlighted(object, className),
    });
  }
  const tops: { z: number; area: Area }[] = [];
  for (const piece of save.lightweight) {
    const box = boxOf(piece.className, piece.transform.translation, piece.transform.rotation);
    items.push({
      id: `${piece.className} at ${String(Math.round(piece.transform.translation.x))},${String(Math.round(piece.transform.translation.y))},${String(Math.round(piece.transform.translation.z))}`,
      className: piece.className,
      category: 'structures',
      area: areaOf(box),
      z: piece.transform.translation.z,
      top: box.max.z,
      highlight: matches(piece.className, highlightType),
    });
    if (piece.className.includes('Foundation')) tops.push({ z: box.max.z, area: areaOf(box) });
  }

  // World markers, taken or free.
  if (world !== undefined) {
    const tapped = new Set(
      [...model.values()].map((b) => b.extractsFrom).filter((n): n is string => n !== undefined),
    );
    const marker = (id: string, className: string, category: MapCategory, at: Vec3, taken: boolean): void => {
      items.push({
        id,
        className,
        category,
        area: { minX: at.x - 300, minY: at.y - 300, maxX: at.x + 300, maxY: at.y + 300 },
        z: at.z,
        top: at.z + 600,
        highlight: matches(className, highlightItem),
        state: taken ? 'taken' : 'free',
      });
    };
    for (const n of world.nodes)
      if (n.position !== null) marker(n.id, n.resource, 'nodes', n.position, tapped.has(n.id));
    for (const c of crashSiteStates(save, world, {
      from: { x: 0, y: 0, z: 0 },
      includeOpened: true,
      limit: 100000,
    }))
      marker(c.id, 'crash site', 'crash sites', c.position, c.looted);
    for (const c of world.collectibles)
      if (c.position !== null) marker(c.id, c.kind, 'collectibles', c.position, save.taken.has(c.id));
  }

  let area: Area | undefined;
  const region = request.region;
  if (region !== undefined) {
    let centre: { x: number; y: number };
    if ('around' in region) {
      const id = region.around.includes('.')
        ? region.around
        : `Persistent_Level:PersistentLevel.${region.around}`;
      const object = save.byInstance(id) as (SaveObject & Transformed) | undefined;
      if (object?.transform === undefined)
        throw new Error(`"${region.around}" is not a building in the save.`);
      centre = object.transform.translation;
    } else centre = { x: region.centre.x * 100, y: region.centre.y * 100 };
    const half = (region.size * 100) / 2;
    area = { minX: centre.x - half, minY: centre.y - half, maxX: centre.x + half, maxY: centre.y + half };
  }

  // Floors: whole-metre heights where at least 8 foundation tops (and a twentieth of them) gather,
  // a storey (4 m) apart, the most crowded kept where two lie closer; within the region, if any.
  const inArea = tops.filter((t) => area === undefined || overlapsArea(t.area, area)).map((t) => t.z);
  const bins = new Map<number, number>();
  for (const z of inArea) bins.set(Math.round(z / 100), (bins.get(Math.round(z / 100)) ?? 0) + 1);
  const crowded = [...bins]
    .filter(([, n]) => n >= Math.max(8, inArea.length / 20))
    .sort((a, b) => b[1] - a[1]);
  const kept: number[] = [];
  for (const [metre] of crowded) if (kept.every((k) => Math.abs(k - metre) >= 4)) kept.push(metre);
  const floors = kept.sort((a, b) => a - b).map((m) => m * 100);
  let heightRange: { min: number; max: number } | null =
    request.heightRange === undefined
      ? null
      : { min: request.heightRange.min * 100, max: request.heightRange.max * 100 };
  if (request.floor !== undefined) {
    const bottom = floors[request.floor - 1];
    if (bottom === undefined)
      throw new Error(`floor ${String(request.floor)}: the save has ${String(floors.length)} floors.`);
    heightRange = {
      min: bottom - 100,
      max: floors[request.floor] !== undefined ? (floors[request.floor] ?? 0) - 100 : Infinity,
    };
  }

  const keep = (i: { area?: Area; z?: number; points?: Vec3[]; category: MapCategory }): boolean => {
    if (!shown.has(i.category)) return false;
    if (heightRange !== null) {
      const zs = i.points?.map((p) => p.z) ?? [i.z ?? 0];
      if (!zs.some((z) => z >= heightRange.min && z < heightRange.max)) return false;
    }
    if (area === undefined) return true;
    if (i.area !== undefined) return overlapsArea(i.area, area);
    return (i.points ?? []).some(
      (p) => p.x >= area.minX && p.x <= area.maxX && p.y >= area.minY && p.y <= area.maxY,
    );
  };
  const keptItems = items.filter((i) => keep(i)).sort((a, b) => a.id.localeCompare(b.id));
  const keptLines = lines.filter((l) => keep(l)).sort((a, b) => a.id.localeCompare(b.id));
  // Markers far from everything built stay off a whole-save map, so the base is not shrunk to a dot.
  const built = keptItems.filter((i) => i.state === undefined);
  const fit: Area =
    area ??
    (built.length > 0
      ? {
          minX: Math.min(...built.map((i) => i.area.minX)),
          minY: Math.min(...built.map((i) => i.area.minY)),
          maxX: Math.max(...built.map((i) => i.area.maxX)),
          maxY: Math.max(...built.map((i) => i.area.maxY)),
        }
      : { minX: -10000, minY: -10000, maxX: 10000, maxY: 10000 });
  return {
    area: fit,
    heightRange,
    floors,
    items: keptItems.filter((i) => i.state === undefined || overlapsArea(i.area, fit)),
    lines: keptLines,
  };
}
