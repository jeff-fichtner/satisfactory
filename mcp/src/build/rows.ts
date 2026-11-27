import type { Catalog, Recipe } from '../gamedata/catalog.js';
import { perMinute } from '../gamedata/catalog.js';
import type { World } from '../world/world.js';
import type { LinkRequest } from './connect.js';
import { footprint } from './geometry.js';
import type { FloorPoint, Offset, PlacementRequest, Point } from './layout.js';
import type { WalkwaySide } from './walkways.js';

/**
 * A row of machines fed by one belt running past them: the machines stand side by side facing
 * north, each with a splitter on the feed belt in front of its input and a merger on the output
 * belt behind its output, so the feed fills the first machines and runs on to the next, and
 * every output joins one belt. Splitters and mergers stand at port height, just clear of the
 * machines' clearance boxes.
 */

const splitterClass = 'Build_ConveyorAttachmentSplitter_C';
const mergerClass = 'Build_ConveyorAttachmentMerger_C';
/** Splitter and merger ports are 1 m from their centre, at their own height. */
const attachmentReach = 100;
const gapBetweenMachines = 100;

export interface RowRequest {
  /** A name for the row; its buildings are named after it. */
  ref: string;
  /** A machine class name or display name. */
  type: string;
  count: number;
  recipe: string;
  /** 1 to 100. */
  clockPercent?: number | undefined;
  /** Where the westmost machine stands; the row runs east from it. */
  at: Point | FloorPoint;
  /** What feeds the row: a building's ref or object name, from its first free output. */
  feed?: string | undefined;
  /** For a recipe of two ingredients, what feeds each, in the recipe's order (in place of `feed`). */
  feeds?: string[] | undefined;
  /** Where the row's output goes: a building's ref or object name, into its first free input. */
  output?: string | undefined;
  /** Belt mark for the row's belts; default 1. */
  mark?: number | undefined;
  /** Which side keeps its 4 m walkway clear: its feed (front, the default), its output (back), or none. */
  walkway?: WalkwaySide | undefined;
}

export interface ExpandedRow {
  placements: PlacementRequest[];
  links: LinkRequest[];
  refusals: string[];
}

function findRecipe(catalog: Catalog, name: string): Recipe | undefined {
  const wanted = name.toLowerCase();
  return [...catalog.recipes.values()].find(
    (r) => r.className.toLowerCase() === wanted || r.displayName.toLowerCase() === wanted,
  );
}

/** A point moved by metres east, south and up. */
function moved(at: Point | FloorPoint, dx: number, dy: number, dz: number): Point | FloorPoint {
  const round = (n: number): number => Math.round(n * 1000) / 1000;
  if ('onFloor' in at)
    return { onFloor: at.onFloor, x: round(at.x + dx), y: round(at.y + dy), z: round((at.z ?? 0) + dz) };
  if ('near' in at) {
    const offset: Offset = at.offset ?? { x: 0, y: 0 };
    return {
      near: at.near,
      offset: { x: round(offset.x + dx), y: round(offset.y + dy), z: round((offset.z ?? 0) + dz) },
    };
  }
  return { x: round(at.x + dx), y: round(at.y + dy), z: round((at.z ?? 0) + dz) };
}

/**
 * The machines, splitters, mergers and belts of a row, and why it cannot be built if it cannot.
 * A second ingredient runs on its own feed belt 4 m above the first and further out, each of its
 * splitters dropping a straight belt down over the first feed into the machine's other input.
 */
export function expandRow(row: RowRequest, catalog: Catalog, world: World): ExpandedRow {
  const refusals: string[] = [];
  const fail = (reason: string): ExpandedRow => ({
    placements: [],
    links: [],
    refusals: [`${row.ref}: ${reason}`],
  });
  const machine = [...catalog.buildings.values()].find(
    (b) =>
      b.className.toLowerCase() === row.type.toLowerCase() ||
      b.displayName.toLowerCase() === row.type.toLowerCase(),
  );
  const buildable = machine === undefined ? undefined : world.buildable(machine.className);
  if (machine === undefined || buildable === undefined)
    return fail(`"${row.type}" is not a machine with parts data.`);
  if (!Number.isInteger(row.count) || row.count < 1)
    return fail(`a row has a whole number of machines from 1, not ${String(row.count)}.`);
  const recipe = findRecipe(catalog, row.recipe);
  if (recipe === undefined) return fail(`"${row.recipe}" is not a recipe in the game data.`);
  if (recipe.ingredients.length > 2 || recipe.products.length !== 1) {
    return fail(
      `a row takes one or two ingredients on its feed belts and joins one output, but ${recipe.displayName} takes ${String(recipe.ingredients.length)} ingredients and makes ${String(recipe.products.length)} products.`,
    );
  }
  const inputs = buildable.components
    .filter((c) => c.kind === 'port' && c.direction === 'in')
    .sort((a, b) => a.name.localeCompare(b.name));
  const output = buildable.components.find((c) => c.kind === 'port' && c.direction === 'out');
  const box = footprint(buildable);
  const firstInput = inputs[0];
  const secondInput = inputs[1];
  if (firstInput?.position == null || output?.position == null || box === undefined) {
    return fail(`a ${machine.displayName} has no input and output port to feed in a row.`);
  }
  if (recipe.ingredients.length === 2 && secondInput?.position == null) {
    return fail(`a ${machine.displayName} has one input, but ${recipe.displayName} takes two ingredients.`);
  }
  if (inputs.some((i) => (i.position?.y ?? 0) >= 0) || output.position.y <= 0) {
    return fail(`a ${machine.displayName}'s inputs are not at its front and output at its back.`);
  }

  // Belt load: each feed carries every machine's share of its ingredient, the output belt every
  // machine's output.
  const mark = row.mark ?? 1;
  const belt = catalog.buildings.get(`Build_ConveyorBeltMk${String(mark)}_C`);
  const speed = belt?.beltItemsPerMinute ?? 0;
  const clock = (row.clockPercent ?? 100) / 100;
  const rates = perMinute(recipe);
  const loads: [string, number][] = [
    ...rates.ingredients.map(
      (g) =>
        [
          rates.ingredients.length === 1 ? 'feed' : `${catalog.displayName(g.item)} feed`,
          g.amount * clock * row.count,
        ] as [string, number],
    ),
    ['output', (rates.products[0]?.amount ?? 0) * clock * row.count],
  ];
  for (const [what, perMinute] of loads) {
    if (perMinute > speed + 1e-9) {
      refusals.push(
        `${row.ref}: its ${what} is ${String(Math.round(perMinute * 100) / 100)} items a minute, more than a ${belt?.displayName ?? `mark ${String(mark)} belt`} carries (${String(speed)}); use a faster belt or fewer machines.`,
      );
    }
  }

  const metres = (cm: number): number => cm / 100;
  const spacing = metres(Math.max(box.max.x - box.min.x, 2 * attachmentReach * 2) + gapBetweenMachines);
  const placements: PlacementRequest[] = [];
  const links: LinkRequest[] = [];
  const front = Math.min(...inputs.map((i) => i.position?.y ?? 0), box.min.y);
  const splitterY = metres(front - attachmentReach - 100);
  const mergerY = metres(Math.max(output.position.y, box.max.y) + attachmentReach + 100);
  const portHeight = metres(firstInput.position.z);
  // The second feed: 4 m up, far enough out that its drop belts fall no steeper than 30°.
  const rise = 400;
  const secondY =
    secondInput?.position == null
      ? 0
      : metres(
          secondInput.position.y - attachmentReach - Math.ceil(rise / Math.tan(Math.PI / 6) / 100) * 100,
        );
  const twoFeeds = recipe.ingredients.length === 2 && secondInput?.position != null;
  for (let i = 0; i < row.count; i++) {
    const name = `${row.ref} ${String(i + 1)}`;
    const dx = i * spacing;
    const unit: PlacementRequest = {
      ref: name,
      type: machine.className,
      at: moved(row.at, dx, 0, 0),
      recipe: recipe.className,
    };
    if (row.clockPercent !== undefined) unit.clockPercent = row.clockPercent;
    placements.push(
      unit,
      {
        ref: `${name} splitter`,
        type: splitterClass,
        at: moved(row.at, dx + metres(firstInput.position.x), splitterY, portHeight),
      },
      {
        ref: `${name} merger`,
        type: mergerClass,
        at: moved(row.at, dx + metres(output.position.x), mergerY, metres(output.position.z)),
      },
    );
    links.push(
      { from: `${name} splitter`, to: name, fromPort: 'Output2', toPort: firstInput.name, mark },
      { from: name, to: `${name} merger`, fromPort: output.name, toPort: 'Input3', mark },
    );
    if (twoFeeds && secondInput.position != null) {
      placements.push({
        ref: `${name} splitter 2`,
        type: splitterClass,
        at: moved(
          row.at,
          dx + metres(secondInput.position.x),
          secondY,
          metres(secondInput.position.z + rise),
        ),
      });
      links.push({
        from: `${name} splitter 2`,
        to: name,
        fromPort: 'Output2',
        toPort: secondInput.name,
        mark,
      });
    }
    if (i > 0) {
      const previous = `${row.ref} ${String(i)}`;
      links.push(
        { from: `${previous} splitter`, to: `${name} splitter`, fromPort: 'Output1', toPort: 'Input1', mark },
        { from: `${previous} merger`, to: `${name} merger`, fromPort: 'Output1', toPort: 'Input1', mark },
      );
      if (twoFeeds) {
        links.push({
          from: `${previous} splitter 2`,
          to: `${name} splitter 2`,
          fromPort: 'Output1',
          toPort: 'Input1',
          mark,
        });
      }
    }
  }
  const feeds = row.feeds ?? (row.feed === undefined ? [] : [row.feed]);
  if (feeds[0] !== undefined)
    links.push({ from: feeds[0], to: `${row.ref} 1 splitter`, toPort: 'Input1', mark });
  if (twoFeeds && feeds[1] !== undefined)
    links.push({ from: feeds[1], to: `${row.ref} 1 splitter 2`, toPort: 'Input1', mark });
  if (row.output !== undefined) {
    links.push({ from: `${row.ref} ${String(row.count)} merger`, to: row.output, fromPort: 'Output1', mark });
  }
  return { placements, links, refusals };
}

/** A bank of generators side by side, fed by one belt past them. */
export interface BankRequest {
  ref: string;
  /** A generator class name or display name. */
  type: string;
  count: number;
  /** Where the westmost generator stands; the bank runs east from it. */
  at: Point | FloorPoint;
  /** What feeds the bank its fuel: a building's ref or object name. */
  feed?: string | undefined;
  mark?: number | undefined;
  /** Which side keeps its 4 m walkway clear: its feed (front, the default), or none. */
  walkway?: 'front' | 'none' | undefined;
}

/**
 * Generators side by side, turned so their fuel input faces north, with a splitter on the
 * supply belt ahead of each input, the belt running east past them all.
 */
export function expandBank(bank: BankRequest, catalog: Catalog, world: World): ExpandedRow {
  const fail = (reason: string): ExpandedRow => ({
    placements: [],
    links: [],
    refusals: [`${bank.ref}: ${reason}`],
  });
  const generator = [...catalog.buildings.values()].find(
    (b) =>
      b.className.toLowerCase() === bank.type.toLowerCase() ||
      b.displayName.toLowerCase() === bank.type.toLowerCase(),
  );
  const buildable = generator === undefined ? undefined : world.buildable(generator.className);
  if (generator === undefined || buildable === undefined)
    return fail(`"${bank.type}" is not a generator with parts data.`);
  if (!Number.isInteger(bank.count) || bank.count < 1)
    return fail(`a bank has a whole number of generators from 1, not ${String(bank.count)}.`);
  const input = buildable.components.find((c) => c.kind === 'port' && c.direction === 'in');
  const box = footprint(buildable);
  if (input?.position == null || box === undefined)
    return fail(`a ${generator.displayName} has no fuel input to feed by belt.`);
  // Turned half round when its input is at its back, so the input faces north.
  const yaw = input.position.y > 0 ? 180 : 0;
  const inputY = yaw === 180 ? -input.position.y : input.position.y;
  const inputX = yaw === 180 ? -input.position.x : input.position.x;
  const reachNorth = yaw === 180 ? -box.max.y : box.min.y;
  const metres = (cm: number): number => cm / 100;
  const spacing = metres(Math.max(box.max.x - box.min.x, 2 * attachmentReach * 2) + gapBetweenMachines);
  const splitterY = metres(Math.min(inputY, reachNorth) - attachmentReach - 100);
  const mark = bank.mark ?? 1;
  const placements: PlacementRequest[] = [];
  const links: LinkRequest[] = [];
  for (let i = 0; i < bank.count; i++) {
    const name = `${bank.ref} ${String(i + 1)}`;
    const dx = i * spacing;
    placements.push(
      { ref: name, type: generator.className, at: moved(bank.at, dx, 0, 0), yaw },
      {
        ref: `${name} splitter`,
        type: splitterClass,
        at: moved(bank.at, dx + metres(inputX), splitterY, metres(input.position.z)),
      },
    );
    links.push({ from: `${name} splitter`, to: name, fromPort: 'Output2', toPort: input.name, mark });
    if (i > 0)
      links.push({
        from: `${bank.ref} ${String(i)} splitter`,
        to: `${name} splitter`,
        fromPort: 'Output1',
        toPort: 'Input1',
        mark,
      });
  }
  if (bank.feed !== undefined)
    links.push({ from: bank.feed, to: `${bank.ref} 1 splitter`, toPort: 'Input1', mark });
  return { placements, links, refusals: [] };
}
