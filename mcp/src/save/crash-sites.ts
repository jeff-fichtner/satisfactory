import type { Vec3 } from '../build/props.js';
import type { ItemAmount } from '../gamedata/ue-strings.js';
import type { World } from '../world/world.js';
import type { RawSave } from './parse.js';
import { bool, float } from './props.js';

/**
 * Crash sites as a save stands. A pod is opened when the save says so, or when it was dismantled;
 * its hard drive is taken (looted) likewise. Each loot source (the pod, its debris marker, its
 * debris and wreckage) gives one bundle of its pool: the exact bundle where the save holds the
 * source with its roll (`mDismantleRefundsIndex`, 0 when the save leaves it out), nothing more
 * where the source was taken, and every bundle with its chance where the save does not hold it.
 */

export interface LootSource {
  source: string;
  taken: boolean;
  /** The bundle the save rolled for it. */
  items?: ItemAmount[];
  /** Every bundle it could give, with its chance, when the save holds no roll. */
  bundles?: { chance: number; items: ItemAmount[] }[];
  /** Its pool could not be read from the game's files. */
  unknown?: true;
}

export interface CrashSiteState {
  id: string;
  position: Vec3;
  /** Metres from the point asked, straight. */
  distance: number;
  hardDrive: boolean;
  opened: boolean;
  /** Its hard drive taken. */
  looted: boolean;
  requirement: {
    kind: 'none' | 'items' | 'power' | 'unknown';
    powerMW: number | null;
    items: ItemAmount[] | null;
  };
  loot: LootSource[];
}

export function crashSiteStates(
  save: RawSave,
  world: World,
  options: { from: Vec3; limit?: number | undefined; includeOpened?: boolean | undefined },
): CrashSiteState[] {
  return world.crashSites
    .flatMap((site): CrashSiteState[] => {
      if (site.position === null) return [];
      const pod = save.byInstance(site.id);
      const gone = save.taken.has(site.id);
      const opened = gone || (pod !== undefined && bool(pod, 'mHasBeenOpened'));
      const looted = gone || (pod !== undefined && bool(pod, 'mHasBeenLooted'));
      if (looted && options.includeOpened !== true) return [];
      const loot = site.loot.map((source): LootSource => {
        if (save.taken.has(source.id)) return { source: source.id, taken: true };
        const bundles = source.bundles;
        if (bundles === null) return { source: source.id, taken: false, unknown: true };
        const object = save.byInstance(source.id);
        if (object !== undefined) {
          const rolled = bundles[Math.round(float(object, 'mDismantleRefundsIndex', 0))];
          if (rolled !== undefined) return { source: source.id, taken: false, items: rolled.items };
        }
        const total = bundles.reduce((s, b) => s + b.weight, 0);
        return {
          source: source.id,
          taken: false,
          bundles: bundles.map((b) => ({ chance: total > 0 ? b.weight / total : 0, items: b.items })),
        };
      });
      return [
        {
          id: site.id,
          position: site.position,
          distance:
            Math.hypot(
              site.position.x - options.from.x,
              site.position.y - options.from.y,
              site.position.z - options.from.z,
            ) / 100,
          hardDrive: site.hardDrive,
          opened,
          looted,
          requirement: site.openRequirement,
          loot,
        },
      ];
    })
    .sort((a, b) => a.distance - b.distance)
    .slice(0, options.limit ?? 10);
}
