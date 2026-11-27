import { SaveComponent, SaveEntity } from '@etothepii/satisfactory-file-parser';
import type { Buildable } from '../world/world.js';
import { yawRotation, type QuarterTurn } from './geometry.js';
import {
  assetRef,
  floatProperty,
  levelRef,
  objectProperty,
  type Property,
  type Quat,
  type Vec3,
} from './props.js';

/**
 * Makes the save objects for one building from the game's own data: an entity, and a component
 * for each part the game saves with it (ports, power connections, inventories, power info,
 * legs). Only what the builder decides is set (recipe, clock speed, the node a miner sits on,
 * the recipe it was built with); the game fills in the rest when it loads, as it does for a
 * building that has never run.
 */

const persistentLevel = 'Persistent_Level';
const levelPrefix = 'Persistent_Level:PersistentLevel.';
const buildableSubsystem = `${levelPrefix}BuildableSubsystem`;

/** Object flags the game writes: on an entity, on a native default subobject, and on a construction-script component. */
const entityFlags = 8;
const nativeComponentFlags = 262152;
const scriptComponentFlags = 2097152;

export interface BuildingSpec {
  buildable: Buildable;
  /** The object name in the save, such as `Persistent_Level:PersistentLevel.Build_SmelterMk1_C_1`. */
  name: string;
  /** Centimetres, world space. */
  position: Vec3;
  yaw: QuarterTurn;
  /** A full rotation, overriding yaw. */
  rotation?: Quat;
  /** The asset path of the recipe the build gun builds it with. */
  builtWith: string | null;
  /** The asset path of the recipe it runs. */
  recipe?: string;
  /** 1 is 100%. */
  clockSpeed?: number;
  /** The node an extractor sits on (its object name). */
  node?: string;
  /** The save version of the save it goes into. */
  saveVersion: number;
  /** Properties the entity carries beyond those above (a belt's spline, a lift's top). */
  properties?: Property[];
  /** Properties of named parts (a port's joint, a power connection's wires, a fuel inventory's stacks). */
  componentProperties?: Record<string, Property[]>;
  /** The entity's special properties, when its class has them (belts, lifts, wires). */
  specialProperties?: SaveEntity['specialProperties'];
}

/** A Blueprint component class, which the builder cannot name a type path for. */
export class UnsupportedPartError extends Error {
  override name = 'UnsupportedPartError';
}

export function makeBuilding(spec: BuildingSpec): { entity: SaveEntity; components: SaveComponent[] } {
  const { buildable, name } = spec;
  const entity = new SaveEntity(buildable.classPath, persistentLevel, name, '', true);
  entity.flags = entityFlags;
  entity.saveCustomVersion = spec.saveVersion;
  entity.parentObject = levelRef(buildableSubsystem);
  entity.transform = {
    rotation: spec.rotation ?? yawRotation(spec.yaw),
    translation: { ...spec.position },
    scale3d: { x: 1, y: 1, z: 1 },
  };

  const properties: Property[] = [];
  if (spec.node !== undefined) properties.push(objectProperty('mExtractableResource', levelRef(spec.node)));
  if (spec.recipe !== undefined) properties.push(objectProperty('mCurrentRecipe', assetRef(spec.recipe)));
  // The game leaves out a clock speed of 100%.
  if (spec.clockSpeed !== undefined && spec.clockSpeed !== 1) {
    properties.push(floatProperty('mCurrentPotential', spec.clockSpeed));
    properties.push(floatProperty('mPendingPotential', spec.clockSpeed));
  }
  properties.push(...(spec.properties ?? []));
  if (spec.builtWith !== null) properties.push(objectProperty('mBuiltWithRecipe', assetRef(spec.builtWith)));
  entity.properties = Object.fromEntries(properties.map((p) => [p.name, p]));
  if (spec.specialProperties !== undefined) entity.specialProperties = spec.specialProperties;

  const components = buildable.components.map((part) => {
    if (!part.componentClass.startsWith('FG')) {
      throw new UnsupportedPartError(
        `${buildable.className} has a part ${part.name} of class ${part.componentClass}, which the builder cannot make.`,
      );
    }
    const component = new SaveComponent(
      `/Script/FactoryGame.${part.componentClass}`,
      persistentLevel,
      `${name}.${part.name}`,
      name,
    );
    component.flags = part.native ? nativeComponentFlags : scriptComponentFlags;
    component.saveCustomVersion = spec.saveVersion;
    component.trailingData = [0, 0, 0, 0];
    const own = spec.componentProperties?.[part.name] ?? [];
    component.properties = Object.fromEntries(own.map((p) => [p.name, p]));
    return component;
  });
  const unknownParts = Object.keys(spec.componentProperties ?? {}).filter(
    (part) => !buildable.components.some((c) => c.name === part),
  );
  if (unknownParts.length > 0) {
    throw new UnsupportedPartError(`${buildable.className} has no part named ${unknownParts.join(', ')}.`);
  }
  entity.components = components.map((c) => levelRef(c.instanceName));
  return { entity, components };
}

/**
 * Hands out object names `<class>_<n>` that no object in the save, and no name handed out
 * before, already has.
 */
export function nameAllocator(taken: (name: string) => boolean): (className: string) => string {
  const next = new Map<string, number>();
  return (className) => {
    let n = next.get(className) ?? 1;
    while (taken(`${levelPrefix}${className}_${String(n)}`)) n++;
    next.set(className, n + 1);
    return `${levelPrefix}${className}_${String(n)}`;
  };
}
