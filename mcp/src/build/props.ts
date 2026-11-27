/**
 * Makers for the saved properties the builder writes, in the exact shape the game writes them
 * at save version 60: each property carries its type tree (`propertyTagType`), and a struct
 * the engine serializes natively (a vector, a rotation, an inventory item) is tagged with flag 8,
 * plus 1 when it is the second or later element of a fixed array (`index`).
 */

/** A node of a property's type tree. */
export interface TagNode {
  name: string;
  children: TagNode[];
}

/** A reference to an object: an asset (level name empty) or an object in a level. */
export interface ObjectRef {
  levelName: string;
  pathName: string;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Quat {
  x: number;
  y: number;
  z: number;
  w: number;
}

export interface Property {
  type: string;
  name: string;
  propertyTagType: TagNode;
  index?: number;
  flags?: number;
  value?: unknown;
  values?: unknown[];
}

const persistentLevel = 'Persistent_Level';
const nativeStruct = 8;
const hasIndex = 1;

const tag = (name: string, ...children: TagNode[]): TagNode => ({ name, children });
const structTag = (struct: string, module: string): TagNode =>
  tag('StructProperty', tag(struct, tag(module)));

/** A reference to an asset, such as a recipe or an item descriptor. */
export function assetRef(pathName: string): ObjectRef {
  return { levelName: '', pathName };
}

/** A reference to an object in the persistent level, such as a building or one of its components. */
export function levelRef(pathName: string): ObjectRef {
  return { levelName: persistentLevel, pathName };
}

export function objectProperty(name: string, value: ObjectRef): Property {
  return { type: 'ObjectProperty', name, propertyTagType: tag('ObjectProperty'), value };
}

export function objectArrayProperty(name: string, values: ObjectRef[]): Property {
  return {
    type: 'ArrayProperty',
    name,
    propertyTagType: tag('ArrayProperty', tag('ObjectProperty')),
    values,
  };
}

export function floatProperty(name: string, value: number): Property {
  return { type: 'FloatProperty', name, propertyTagType: tag('FloatProperty'), value };
}

export function intProperty(name: string, value: number): Property {
  return { type: 'IntProperty', name, propertyTagType: tag('IntProperty'), value };
}

/** A byte that is a plain number, not an enum. */
export function byteProperty(name: string, value: number): Property {
  return { type: 'ByteProperty', name, propertyTagType: tag('ByteProperty'), value: { value } };
}

/** One leg of a building: its foot number and how far (cm) it reaches down from its socket. */
export interface FootOffset {
  foot: number;
  offsetZ: number;
}

/** A building's legs, as the game stores them after tracing each foot to the ground. */
export function feetOffsetProperty(name: string, feet: FootOffset[]): Property {
  return {
    type: 'ArrayProperty',
    name,
    propertyTagType: tag('ArrayProperty', structTag('FeetOffset', '/Script/FactoryGame')),
    values: feet.map((f) => ({
      type: 'FeetOffset',
      properties: {
        FeetIndex: byteProperty('FeetIndex', f.foot),
        OffsetZ: floatProperty('OffsetZ', f.offsetZ),
      },
    })),
  };
}

/** A natively serialized struct property; `index` is its place in a fixed array, when it has one. */
function nativeStructProperty(
  name: string,
  struct: string,
  module: string,
  value: unknown,
  index = 0,
): Property {
  const property: Property = { type: 'StructProperty', name, propertyTagType: structTag(struct, module) };
  if (index > 0) property.index = index;
  property.flags = index > 0 ? nativeStruct | hasIndex : nativeStruct;
  property.value = value;
  return property;
}

export function vectorProperty(name: string, value: Vec3, index = 0): Property {
  return nativeStructProperty(name, 'Vector', '/Script/CoreUObject', { ...value }, index);
}

export function quatProperty(name: string, value: Quat): Property {
  return nativeStructProperty(name, 'Quat', '/Script/CoreUObject', { ...value });
}

/** A transform with a rotation and a translation; a scale of one is left out, as the game does. */
export function transformProperty(name: string, rotation: Quat, translation: Vec3): Property {
  return {
    type: 'StructProperty',
    name,
    propertyTagType: structTag('Transform', '/Script/CoreUObject'),
    value: {
      type: 'Transform',
      properties: {
        Rotation: quatProperty('Rotation', rotation),
        Translation: vectorProperty('Translation', translation),
      },
    },
  };
}

/** One point of a belt's spline: its location and tangents, relative to the belt's position. */
export interface SplinePoint {
  location: Vec3;
  arriveTangent: Vec3;
  leaveTangent: Vec3;
}

export function splineDataProperty(name: string, points: SplinePoint[]): Property {
  return {
    type: 'ArrayProperty',
    name,
    propertyTagType: tag('ArrayProperty', structTag('SplinePointData', '/Script/Engine')),
    values: points.map((p) => ({
      type: 'SplinePointData',
      properties: {
        Location: vectorProperty('Location', p.location),
        ArriveTangent: vectorProperty('ArriveTangent', p.arriveTangent),
        LeaveTangent: vectorProperty('LeaveTangent', p.leaveTangent),
      },
    })),
  };
}

/** A stack of items in an inventory: the item descriptor's path and how many. */
export interface Stack {
  item: string;
  count: number;
}

export function inventoryStacksProperty(name: string, stacks: Stack[]): Property {
  return {
    type: 'ArrayProperty',
    name,
    propertyTagType: tag('ArrayProperty', structTag('InventoryStack', '/Script/FactoryGame')),
    values: stacks.map((s) => ({
      type: 'InventoryStack',
      properties: {
        Item: nativeStructProperty('Item', 'InventoryItem', '/Script/FactoryGame', {
          itemReference: assetRef(s.item),
          itemState: { hasValidStruct: false },
        }),
        NumItems: intProperty('NumItems', s.count),
      },
    })),
  };
}

/**
 * The drawn wire between two power connections: each end's location in the world, and each
 * end's location relative to the wire's own position.
 */
export interface WireInstance {
  locations: [Vec3, Vec3];
  relativeLocations: [Vec3, Vec3];
}

export function wireInstancesProperty(name: string, wires: WireInstance[]): Property {
  return {
    type: 'ArrayProperty',
    name,
    propertyTagType: tag('ArrayProperty', structTag('WireInstance', '/Script/FactoryGame')),
    values: wires.map((w) => ({
      type: 'WireInstance',
      properties: {
        Locations: w.locations.map((v, i) => vectorProperty('Locations', v, i)),
        CachedRelativeLocations: w.relativeLocations.map((v, i) =>
          vectorProperty('CachedRelativeLocations', v, i),
        ),
      },
    })),
  };
}
