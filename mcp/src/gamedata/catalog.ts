import { readFileSync } from 'node:fs';
import {
  classNameOf,
  parseClassList,
  parseForm,
  parseItemAmounts,
  parseNumber,
  type ItemAmount,
  type ItemForm,
} from './ue-strings.js';

/**
 * The game's own data (CommunityResources/Docs/en-US.json): items, recipes, buildings and
 * schematics, keyed by the game's class names. Fluid amounts are in cubic metres (the export
 * stores litres).
 */

export interface Item {
  className: string;
  displayName: string;
  form: ItemForm;
  /** AWESOME Sink points per item; null when the item cannot be sunk. */
  sinkPoints: number | null;
  /** Energy per item in MJ (per m³ for fluids); 0 when it is not a fuel. */
  energyValue: number;
  stackSize: string;
  /** A raw resource the world gives (ores, water, crude oil, gases). */
  resource: boolean;
}

export interface Recipe {
  className: string;
  /** The asset path saves use to refer to it (`/Game/…/Recipe_IngotIron.Recipe_IngotIron_C`). */
  path: string;
  displayName: string;
  ingredients: ItemAmount[];
  products: ItemAmount[];
  durationSeconds: number;
  /** Every producer the game lists, including the build gun and workbenches. */
  producedIn: string[];
  /** The producers that are buildings in this catalog. */
  machines: string[];
  isAlternate: boolean;
  /** Power for machines whose draw varies over a cycle (MW), when the recipe sets it. */
  variablePower: { constant: number; factor: number } | null;
}

export interface Fuel {
  fuel: string;
  supplemental?: string;
  byproduct?: string;
  byproductAmount?: number;
}

export interface BuildingType {
  className: string;
  displayName: string;
  /** The game's native class, without its `FG` prefix (e.g. `BuildableManufacturer`). */
  category: string;
  powerConsumption: number;
  powerConsumptionExponent: number;
  manufacturingSpeed: number;
  powerProduction: number;
  /** MWh a power storage holds; 0 for anything else. */
  powerStoreCapacity: number;
  fuels: Fuel[];
  /** Litres per second of supplemental fluid per MW produced. */
  supplementalToPowerRatio: number;
  beltItemsPerMinute: number | null;
  /** Cubic metres a minute a pipe carries; null for anything else. */
  pipeFlowPerMinute: number | null;
  extractor: { itemsPerCycle: number; cycleSeconds: number } | null;
  /** The recipe the build gun builds it with; null for buildings no recipe builds. */
  buildRecipe: string | null;
  buildCost: ItemAmount[];
}

export type SchematicType =
  'milestone' | 'mam' | 'alternate' | 'shop' | 'hardDrive' | 'customization' | 'custom' | 'tutorial';

export interface Schematic {
  className: string;
  displayName: string;
  type: SchematicType;
  tier: number;
  cost: ItemAmount[];
  unlocksRecipes: string[];
  dependencies: string[];
}

export interface Catalog {
  items: ReadonlyMap<string, Item>;
  recipes: ReadonlyMap<string, Recipe>;
  buildings: ReadonlyMap<string, BuildingType>;
  schematics: ReadonlyMap<string, Schematic>;
  recipesProducing(item: string): Recipe[];
  displayName(className: string): string;
}

interface NativeGroup {
  NativeClass: string;
  Classes: Record<string, unknown>[];
}

const schematicTypes: Record<string, SchematicType> = {
  EST_Milestone: 'milestone',
  EST_MAM: 'mam',
  EST_Alternate: 'alternate',
  EST_ResourceSink: 'shop',
  EST_HardDrive: 'hardDrive',
  EST_Customization: 'customization',
  EST_Custom: 'custom',
  EST_Tutorial: 'tutorial',
};

const itemGroups = new Set([
  'FGResourceDescriptor',
  'FGItemDescriptor',
  'FGItemDescriptorBiomass',
  'FGItemDescriptorNuclearFuel',
  'FGItemDescriptorPowerBoosterFuel',
  'FGConsumableDescriptor',
  'FGEquipmentDescriptor',
  'FGAmmoTypeProjectile',
  'FGAmmoTypeSpreadshot',
  'FGAmmoTypeInstantHit',
  'FGPowerShardDescriptor',
]);

function nativeName(group: NativeGroup): string {
  return classNameOf(group.NativeClass.replace(/'$/, ''));
}

function str(cls: Record<string, unknown>, field: string): string {
  const value = cls[field];
  return typeof value === 'string' ? value : '';
}

/** The asset path in a class's `FullName` (`BlueprintGeneratedClass /Game/…`). */
function assetPath(cls: Record<string, unknown>, className: string): string {
  const fullName = str(cls, 'FullName');
  const path = fullName.slice(fullName.lastIndexOf(' ') + 1);
  if (!path.startsWith('/') || !path.endsWith(`.${className}`)) {
    throw new Error(`${className} has no asset path in the game data (FullName "${fullName}")`);
  }
  return path;
}

function num(cls: Record<string, unknown>, field: string, fallbackWhenAbsent: number): number {
  // Building classes only carry the fields relevant to their kind; an absent field means
  // the building has no such property (e.g. no power production on a constructor).
  return field in cls ? parseNumber(cls[field], `${str(cls, 'ClassName')}.${field}`) : fallbackWhenAbsent;
}

function toCubicMetres(amounts: ItemAmount[], items: Map<string, Item>): ItemAmount[] {
  return amounts.map((a) => {
    const form = items.get(a.item)?.form;
    return form === 'liquid' || form === 'gas' ? { item: a.item, amount: a.amount / 1000 } : a;
  });
}

/** Builds the catalog from the parsed export. Throws on malformed entries, naming them. */
export function parseDocs(groups: NativeGroup[]): Catalog {
  const items = new Map<string, Item>();
  const buildingDescriptors = new Set<string>();
  const recipes = new Map<string, Recipe>();
  const buildings = new Map<string, BuildingType>();
  const schematics = new Map<string, Schematic>();

  for (const group of groups) {
    const native = nativeName(group);
    if (itemGroups.has(native)) {
      for (const cls of group.Classes) {
        const className = str(cls, 'ClassName');
        const sink = str(cls, 'mResourceSinkPoints');
        const form = parseForm(str(cls, 'mForm'));
        // The export gives fluid energy per litre; the catalog uses cubic metres.
        const energyScale = form === 'liquid' || form === 'gas' ? 1000 : 1;
        items.set(className, {
          className,
          displayName: str(cls, 'mDisplayName'),
          form,
          sinkPoints:
            sink === '' || sink === '0' ? null : parseNumber(sink, `${className}.mResourceSinkPoints`),
          energyValue: num(cls, 'mEnergyValue', 0) * energyScale,
          stackSize: str(cls, 'mStackSize'),
          resource: native === 'FGResourceDescriptor',
        });
      }
    } else if (native === 'FGBuildingDescriptor' || native === 'FGVehicleDescriptor') {
      for (const cls of group.Classes) buildingDescriptors.add(str(cls, 'ClassName'));
    }
  }

  for (const group of groups) {
    const native = nativeName(group);
    if (!native.startsWith('FGBuildable') && native !== 'FGPipeHyperStart') continue;
    for (const cls of group.Classes) {
      const className = str(cls, 'ClassName');
      const fuels: Fuel[] = Array.isArray(cls.mFuel)
        ? (cls.mFuel as Record<string, string>[]).map((f) => {
            const fuel: Fuel = { fuel: f.mFuelClass ?? '' };
            if (f.mSupplementalResourceClass) fuel.supplemental = f.mSupplementalResourceClass;
            if (f.mByproduct) {
              fuel.byproduct = f.mByproduct;
              fuel.byproductAmount = parseNumber(f.mByproductAmount, `${className}.mByproductAmount`);
            }
            return fuel;
          })
        : [];
      buildings.set(className, {
        className,
        displayName: str(cls, 'mDisplayName'),
        category: native.replace(/^FG/, ''),
        powerConsumption: num(cls, 'mPowerConsumption', 0),
        powerConsumptionExponent: num(cls, 'mPowerConsumptionExponent', 1),
        manufacturingSpeed: num(cls, 'mManufacturingSpeed', 1),
        powerProduction: num(cls, 'mPowerProduction', 0),
        powerStoreCapacity: num(cls, 'mPowerStoreCapacity', 0),
        // The export gives a pipe's flow limit in cubic metres a second.
        pipeFlowPerMinute:
          native.startsWith('FGBuildablePipeline') && num(cls, 'mFlowLimit', 0) > 0
            ? num(cls, 'mFlowLimit', 0) * 60
            : null,
        fuels,
        supplementalToPowerRatio: num(cls, 'mSupplementalToPowerRatio', 0),
        // The export stores belt speed in half-items per minute.
        beltItemsPerMinute:
          native === 'FGBuildableConveyorBelt' || native === 'FGBuildableConveyorLift'
            ? num(cls, 'mSpeed', 0) / 2
            : null,
        extractor:
          'mExtractCycleTime' in cls
            ? { itemsPerCycle: num(cls, 'mItemsPerCycle', 1), cycleSeconds: num(cls, 'mExtractCycleTime', 1) }
            : null,
        buildRecipe: null,
        buildCost: [],
      });
    }
  }

  const alternateUnlocks = new Set<string>();
  for (const group of groups) {
    if (nativeName(group) !== 'FGSchematic') continue;
    for (const cls of group.Classes) {
      const className = str(cls, 'ClassName');
      const type = schematicTypes[str(cls, 'mType')];
      if (type === undefined) {
        throw new Error(`Schematic ${className} has an unknown type: ${str(cls, 'mType')}`);
      }
      const unlocks = Array.isArray(cls.mUnlocks) ? (cls.mUnlocks as Record<string, string>[]) : [];
      const deps = Array.isArray(cls.mSchematicDependencies)
        ? (cls.mSchematicDependencies as Record<string, string>[])
        : [];
      const schematic: Schematic = {
        className,
        displayName: str(cls, 'mDisplayName'),
        type,
        tier: num(cls, 'mTechTier', 0),
        cost: parseItemAmounts(str(cls, 'mCost')),
        unlocksRecipes: unlocks.flatMap((u) => parseClassList(u.mRecipes ?? '')),
        dependencies: deps.flatMap((d) => parseClassList(d.mSchematics ?? '')),
      };
      schematics.set(className, schematic);
      if (type === 'alternate') {
        for (const r of schematic.unlocksRecipes) alternateUnlocks.add(r);
      }
    }
  }

  for (const group of groups) {
    if (nativeName(group) !== 'FGRecipe') continue;
    for (const cls of group.Classes) {
      const className = str(cls, 'ClassName');
      const rawIngredients = parseItemAmounts(str(cls, 'mIngredients'));
      const rawProducts = parseItemAmounts(str(cls, 'mProduct'));
      for (const { item } of [...rawIngredients, ...rawProducts]) {
        if (!items.has(item) && !buildingDescriptors.has(item)) {
          throw new Error(`Recipe ${className} names an item the game data does not have: ${item}`);
        }
      }
      const producedIn = parseClassList(str(cls, 'mProducedIn'));
      const constant = num(cls, 'mVariablePowerConsumptionConstant', 0);
      const factor = num(cls, 'mVariablePowerConsumptionFactor', 1);
      recipes.set(className, {
        className,
        path: assetPath(cls, className),
        displayName: str(cls, 'mDisplayName'),
        ingredients: toCubicMetres(rawIngredients, items),
        products: toCubicMetres(rawProducts, items),
        durationSeconds: num(cls, 'mManufactoringDuration', 0),
        producedIn,
        machines: producedIn.filter((p) => buildings.has(p)),
        isAlternate: alternateUnlocks.has(className) || className.startsWith('Recipe_Alternate_'),
        variablePower: constant !== 0 || factor !== 1 ? { constant, factor } : null,
      });
    }
  }

  // A building's cost is the ingredients of the recipe that produces its descriptor
  // (Build_X_C is built from the recipe whose product is Desc_X_C).
  const builtBy = new Map<string, Recipe>();
  for (const recipe of recipes.values()) {
    const product = recipe.products[0];
    if (recipe.products.length === 1 && product !== undefined && buildingDescriptors.has(product.item)) {
      builtBy.set(product.item, recipe);
    }
  }
  for (const building of buildings.values()) {
    const recipe = builtBy.get(building.className.replace(/^Build_/, 'Desc_'));
    building.buildRecipe = recipe?.className ?? null;
    building.buildCost = recipe?.ingredients ?? [];
  }

  const producing = new Map<string, Recipe[]>();
  for (const recipe of recipes.values()) {
    for (const { item } of recipe.products) {
      const list = producing.get(item) ?? [];
      list.push(recipe);
      producing.set(item, list);
    }
  }

  return {
    items,
    recipes,
    buildings,
    schematics,
    recipesProducing: (item) => producing.get(item) ?? [],
    displayName: (className) =>
      items.get(className)?.displayName ??
      buildings.get(className)?.displayName ??
      recipes.get(className)?.displayName ??
      schematics.get(className)?.displayName ??
      className,
  };
}

/** Loads the export file (UTF-16 LE with BOM, or UTF-8). */
export function loadCatalog(path: string): Catalog {
  const raw = readFileSync(path);
  const text =
    raw[0] === 0xff && raw[1] === 0xfe
      ? raw.subarray(2).toString('utf16le')
      : raw.toString('utf8').replace(/^\uFEFF/, '');
  return parseDocs(JSON.parse(text) as NativeGroup[]);
}

/** Per-minute ingredient and product amounts for one machine at 100% clock speed. */
export function perMinute(recipe: Recipe): { ingredients: ItemAmount[]; products: ItemAmount[] } {
  const factor = 60 / recipe.durationSeconds;
  const scale = (list: ItemAmount[]): ItemAmount[] =>
    list.map((a) => ({ item: a.item, amount: a.amount * factor }));
  return { ingredients: scale(recipe.ingredients), products: scale(recipe.products) };
}
