import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'zod';
import type { NodeLookup } from '../save/rates.js';

/**
 * The world the extractor (tools/world-data) reads from the game's own files: resource nodes,
 * crash sites, collectibles, pickups, space elevator phase costs, and every buildable's parts and
 * clearance boxes. One file per game build,
 * `world-<build>.json`, where build is the changelist a save header records. Every id is the
 * save's object name for that object. Anything the extractor could not read is "unknown".
 */

const position = z.object({ x: z.number(), y: z.number(), z: z.number() });
const itemAmount = z.object({ item: z.string(), amount: z.number() });

const worldNode = z.object({
  id: z.string(),
  kind: z.enum(['node', 'geyser', 'well satellite', 'well core']),
  resource: z.string(),
  /** None for a well core. */
  purity: z.enum(['impure', 'normal', 'pure', 'unknown']).nullable(),
  position: position.nullable(),
  /** A well satellite's core. */
  core: z.string().nullable(),
});

const lootSource = z.object({
  id: z.string(),
  pool: z.string().nullable(),
  /** The pool's bundles; the game rolls one per source. Null when the pool was unreadable. */
  bundles: z.array(z.object({ weight: z.number(), items: z.array(itemAmount) })).nullable(),
});

const crashSite = z.object({
  id: z.string(),
  position: position.nullable(),
  hardDrive: z.boolean(),
  openRequirement: z.object({
    kind: z.enum(['none', 'items', 'power', 'unknown']),
    powerMW: z.number().nullable(),
    items: z.array(itemAmount).nullable(),
  }),
  loot: z.array(lootSource),
});

const collectible = z.object({
  id: z.string(),
  kind: z.enum(['somersloop', 'mercer sphere', 'power slug blue', 'power slug yellow', 'power slug purple']),
  position: position.nullable(),
});

const pickup = z.object({ id: z.string(), position: position.nullable() });

const phaseCost = z.object({
  phase: z.number().int(),
  id: z.string(),
  /** The last milestone tier the phase opens. */
  lastTier: z.number().int().nullable(),
  items: z.array(itemAmount),
});

/**
 * A part of a buildable that its save objects carry as a component. Position (cm) and yaw
 * (degrees) are relative to the building's origin and facing; inventories and power info have
 * none, nor do belt and lift ends, which the game places from the belt's shape.
 */
const buildablePart = z.object({
  name: z.string(),
  kind: z.enum(['port', 'pipe', 'power', 'inventory', 'power info', 'legs', 'connection']),
  componentClass: z.string(),
  /** A default subobject of the class's native parent, rather than a construction-script component. */
  native: z.boolean(),
  position: position.nullable(),
  yaw: z.number().nullable(),
  /** Ports only; null where native code sets it. */
  direction: z.enum(['in', 'out', 'any', 'snap']).nullable(),
  /** How many wires a power connection takes, where the game files set it. */
  maxLinks: z.number().int().nullable(),
  /** Legs only: each leg's foot number (socket `foot_04` is 4), as saves record them. */
  feet: z.array(z.number().int()).nullable(),
  /** Legs only: how far (cm) a leg can reach down from its socket. */
  maxLegLength: z.number().nullable(),
});

/** Space a buildable takes, relative to its origin (cm). Other buildings may overlap a soft box, not a solid one. */
const clearanceBox = z.object({ min: position, max: position, kind: z.enum(['solid', 'soft']) });

const buildable = z.object({
  className: z.string(),
  /** The type path its save objects carry. */
  classPath: z.string(),
  components: z.array(buildablePart),
  clearance: z.array(clearanceBox),
});

const worldFile = z.object({
  build: z.number().int(),
  gameVersion: z.string(),
  extractedAt: z.string(),
  nodes: z.array(worldNode),
  crashSites: z.array(crashSite),
  collectibles: z.array(collectible),
  pickups: z.array(pickup),
  phases: z.array(phaseCost),
  problems: z.array(z.string()),
  buildables: z.array(buildable),
});

export type WorldNode = z.infer<typeof worldNode>;
export type CrashSite = z.infer<typeof crashSite>;
export type Collectible = z.infer<typeof collectible>;
export type Pickup = z.infer<typeof pickup>;
export type PhaseCost = z.infer<typeof phaseCost>;
export type BuildablePart = z.infer<typeof buildablePart>;
export type ClearanceBox = z.infer<typeof clearanceBox>;
export type Buildable = z.infer<typeof buildable>;
export type WorldFile = z.infer<typeof worldFile>;

/** No world file exists for a save's game build. */
export class MissingWorldDataError extends Error {
  override name = 'MissingWorldDataError';
}

/** A world file exists but is not one the extractor writes. */
export class WorldDataError extends Error {
  override name = 'WorldDataError';
}

/** One build's world, with lookups by id. */
export class World {
  readonly build: number;
  readonly gameVersion: string;
  readonly extractedAt: string;
  readonly nodes: WorldNode[];
  readonly crashSites: CrashSite[];
  readonly collectibles: Collectible[];
  readonly pickups: Pickup[];
  readonly phases: PhaseCost[];
  readonly problems: string[];
  readonly buildables: Buildable[];
  private readonly nodesById: Map<string, WorldNode>;
  private readonly crashSitesById: Map<string, CrashSite>;
  private readonly buildablesByClass: Map<string, Buildable>;

  constructor(file: WorldFile) {
    this.build = file.build;
    this.gameVersion = file.gameVersion;
    this.extractedAt = file.extractedAt;
    this.nodes = file.nodes;
    this.crashSites = file.crashSites;
    this.collectibles = file.collectibles;
    this.pickups = file.pickups;
    this.phases = file.phases;
    this.problems = file.problems;
    this.buildables = file.buildables;
    this.nodesById = new Map(file.nodes.map((n) => [n.id, n]));
    this.crashSitesById = new Map(file.crashSites.map((s) => [s.id, s]));
    this.buildablesByClass = new Map(file.buildables.map((b) => [b.className, b]));
  }

  node(id: string): WorldNode | undefined {
    return this.nodesById.get(id);
  }

  crashSite(id: string): CrashSite | undefined {
    return this.crashSitesById.get(id);
  }

  /** A buildable class's parts and clearance, by class name (`Build_SmelterMk1_C`). */
  buildable(className: string): Buildable | undefined {
    return this.buildablesByClass.get(className);
  }

  phase(phase: number): PhaseCost | undefined {
    return this.phases.find((p) => p.phase === phase);
  }

  /**
   * The resource and purity an extractor gets from the node it sits on. A well core, a water
   * volume, and a node whose purity the extractor could not read give nothing.
   */
  readonly nodeLookup: NodeLookup = (id) => {
    const node = this.nodesById.get(id);
    if (node === undefined || node.purity === null || node.purity === 'unknown') return undefined;
    return { resource: node.resource, purity: node.purity };
  };
}

const fileName = (build: number): string => `world-${String(build)}.json`;
const filePattern = /^world-(\d+)\.json$/;

/** The world files in one folder, read when first asked for and again after they change. */
export class WorldStore {
  private readonly cache = new Map<number, { modifiedMs: number; world: World }>();

  constructor(private readonly folder: string) {}

  /** Builds that have a world file, in ascending order. */
  builds(): number[] {
    return readdirSync(this.folder)
      .map((name) => filePattern.exec(name)?.[1])
      .filter((build) => build !== undefined)
      .map(Number)
      .sort((a, b) => a - b);
  }

  has(build: number): boolean {
    return this.builds().includes(build);
  }

  /** The world for a game build. Throws a MissingWorldDataError naming the build when it has no file. */
  forBuild(build: number): World {
    const path = join(this.folder, fileName(build));
    let modifiedMs: number;
    try {
      modifiedMs = statSync(path).mtimeMs;
    } catch {
      const onHand = this.builds();
      throw new MissingWorldDataError(
        `No world data for game build ${String(build)} in ${this.folder} (builds on hand: ${
          onHand.length === 0 ? 'none' : onHand.join(', ')
        }). World data is extracted from the installed game with \`world-data extract\`, so it can only be made for the build that is installed.`,
      );
    }
    const cached = this.cache.get(build);
    if (cached?.modifiedMs === modifiedMs) return cached.world;
    const world = new World(this.read(path, build));
    this.cache.set(build, { modifiedMs, world });
    return world;
  }

  private read(path: string, build: number): WorldFile {
    const name = fileName(build);
    let json: unknown;
    try {
      json = JSON.parse(readFileSync(path, 'utf8'));
    } catch (error) {
      throw new WorldDataError(`${name} is not valid JSON: ${(error as Error).message}`);
    }
    const parsed = worldFile.safeParse(json);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue?.path.map(String).join('.') ?? '';
      throw new WorldDataError(
        `${name} is not a world file the extractor writes: ${field === '' ? '(top level)' : field}: ${issue?.message ?? 'invalid'}`,
      );
    }
    if (parsed.data.build !== build) {
      throw new WorldDataError(`${name} holds build ${String(parsed.data.build)}; re-extract it.`);
    }
    for (const b of parsed.data.buildables) {
      const problem = buildableProblem(b);
      if (problem !== undefined)
        throw new WorldDataError(`${name}: ${b.className} ${problem}; re-extract it.`);
    }
    return parsed.data;
  }
}

/**
 * What makes a buildable record unusable: a construction-script port or connection with no place
 * (only native belt and lift ends are placed by the game), or a clearance box whose minimum is
 * above its maximum.
 */
function buildableProblem(b: Buildable): string | undefined {
  const placeless = b.components.find(
    (c) => !c.native && c.position === null && c.kind !== 'inventory' && c.kind !== 'power info',
  );
  if (placeless !== undefined) return `has a ${placeless.kind} ${placeless.name} without a position`;
  const footless = b.components.find(
    (c) => c.kind === 'legs' && (c.feet === null || c.maxLegLength === null),
  );
  if (footless !== undefined) return `has legs ${footless.name} without foot numbers or reach`;
  const inverted = b.clearance.some(
    (box) => box.min.x > box.max.x || box.min.y > box.max.y || box.min.z > box.max.z,
  );
  if (inverted) return 'has a clearance box with its minimum above its maximum';
  return undefined;
}
