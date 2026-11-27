import type { SaveObject } from '@etothepii/satisfactory-file-parser';
import type { Catalog } from '../gamedata/catalog.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import { classOf, type RawSave } from './parse.js';
import { beltLines } from './logistics.js';
import { arrayValues, bool, float, inventoryOf, refPath } from './props.js';
import type { NodeLookup } from './rates.js';

/**
 * Train routes as a save stands: each train's timetable stops in order, by station name, with what
 * its freight platforms there load and unload (the items they hold), the train's locomotives and
 * wagons and what the wagons carry now, and a rate a minute for each item loaded along the route:
 * what the belts into its loading platforms carry, or where that is unknown the platform's own
 * smoothed loading rate, or unknown. A platform
 * loads or unloads as the save says, or, where the save leaves that out, as its last transfer was.
 * Trucks and drones are not read yet.
 */

export interface TrainStop {
  station: string;
  loads: string[];
  unloads: string[];
  platforms: number;
}

export interface TrainRoute {
  id: string;
  stops: TrainStop[];
  vehicles: { locomotives: number; wagons: number };
  /** What its wagons hold now. */
  cargo: ItemAmount[];
  ratePerMin: { item: string; rate: number | null }[];
  selfDriving: boolean;
}

const ownerOf = (path: string): string => path.slice(0, path.lastIndexOf('.'));

function textOf(object: SaveObject | undefined, name: string): string | undefined {
  const value = (
    object?.properties as Record<string, { value?: { value?: unknown } } | undefined> | undefined
  )?.[name]?.value?.value;
  return typeof value === 'string' ? value : undefined;
}

export function trainRoutes(save: RawSave, catalog: Catalog, nodes: NodeLookup | undefined): TrainRoute[] {
  const inflow = new Map<string, number | null>();
  for (const line of beltLines(save, catalog, nodes)) {
    if (line.to === null) continue;
    const before = inflow.get(line.to.building);
    inflow.set(
      line.to.building,
      before === null || line.flowPerMin === null ? null : (before ?? 0) + line.flowPerMin,
    );
  }
  // Each station's freight platforms: through platform connections, platform to platform.
  const platformsOf = (station: string): SaveObject[] => {
    const found: SaveObject[] = [];
    const seen = new Set([station]);
    const queue = [station];
    for (let at = queue.pop(); at !== undefined; at = queue.pop()) {
      for (const component of save.objects.filter(
        (o) => o.typePath.endsWith('FGTrainPlatformConnection') && ownerOf(o.instanceName) === at,
      )) {
        const next = refPath(component, 'mConnectedTo');
        if (next === undefined) continue;
        const owner = ownerOf(next);
        if (seen.has(owner)) continue;
        seen.add(owner);
        const object = save.byInstance(owner);
        if (object === undefined || classOf(object.typePath).includes('TrainStation')) continue;
        found.push(object);
        queue.push(owner);
      }
    }
    return found;
  };
  const loading = (platform: SaveObject): boolean | undefined => {
    const props = platform.properties as Record<string, unknown>;
    if (props.mIsInLoadMode !== undefined) return bool(platform, 'mIsInLoadMode');
    const load = float(platform, 'mTimeSinceLastLoadTransferUpdate', Infinity);
    const unload = float(platform, 'mTimeSinceLastUnloadTransferUpdate', Infinity);
    return load === unload ? undefined : load < unload;
  };
  const mainItem = (platform: SaveObject): string | undefined =>
    inventoryOf(save, platform, 'mInventory').sort((a, b) => b.amount - a.amount)[0]?.item;

  const routes: TrainRoute[] = [];
  for (const train of save.byClass('BP_Train_C')) {
    const table = refPath(train, 'TimeTable');
    const timetable = table === undefined ? undefined : save.byInstance(table);
    const stops: TrainStop[] = [];
    const rates = new Map<string, number | null>();
    for (const stop of (timetable === undefined ? [] : arrayValues(timetable, 'mStops')) as {
      properties?: { Station?: { value?: { pathName?: string } } };
    }[]) {
      const identifier = save.byInstance(stop.properties?.Station?.value?.pathName ?? '');
      const stationName = textOf(identifier, 'mStationName') ?? 'an unnamed station';
      const station = identifier === undefined ? undefined : refPath(identifier, 'mStation');
      const platforms = station === undefined ? [] : platformsOf(station);
      const loads = new Set<string>();
      const unloads = new Set<string>();
      for (const p of platforms) {
        const item = mainItem(p);
        const mode = loading(p);
        if (item === undefined || mode === undefined) continue;
        (mode ? loads : unloads).add(item);
        if (mode) {
          const smoothed =
            (p.properties as Record<string, unknown>).mSmoothedLoadRate === undefined
              ? null
              : float(p, 'mSmoothedLoadRate', 0) * 60;
          const fed = inflow.get(p.instanceName);
          const rate = fed === undefined || fed === null ? smoothed : fed;
          const before = rates.get(item);
          rates.set(item, before === null || rate === null ? null : (before ?? 0) + rate);
        }
      }
      stops.push({
        station: stationName,
        loads: [...loads],
        unloads: [...unloads],
        platforms: platforms.length,
      });
    }
    // Its vehicles, front to back.
    let locomotives = 0;
    let wagons = 0;
    const cargo = new Map<string, number>();
    const visited = new Set<string>();
    for (let at = refPath(train, 'FirstVehicle'); at !== undefined && !visited.has(at);) {
      visited.add(at);
      const vehicle = save.byInstance(at);
      if (vehicle === undefined) break;
      const className = classOf(vehicle.typePath);
      if (className.includes('Locomotive')) locomotives++;
      else {
        wagons++;
        for (const s of inventoryOf(save, vehicle, 'mStorageInventory'))
          cargo.set(s.item, (cargo.get(s.item) ?? 0) + s.amount);
      }
      const special = vehicle.specialProperties as { vehicleBehind?: { pathName?: string } } | undefined;
      const behind = special?.vehicleBehind?.pathName;
      at = behind === undefined || behind === '' ? undefined : behind;
    }
    routes.push({
      id: train.instanceName,
      stops,
      vehicles: { locomotives, wagons },
      cargo: [...cargo].map(([item, amount]) => ({ item, amount })),
      ratePerMin: [...rates].map(([item, rate]) => ({ item, rate })),
      selfDriving: bool(train, 'mIsSelfDrivingEnabled'),
    });
  }
  return routes;
}
