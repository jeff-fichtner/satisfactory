import { describe, expect, it } from 'vitest';
import { actionFor, inputsFor, nowBrief } from '../../../src/now/brief.js';
import type { SaveRef } from '../../../src/save/saves.js';
import type { PartStatus } from '../../../src/start/parts.js';
import { unlockPath } from '../../../src/start/path.js';
import { fixtureSave, sampleCatalog, type FixtureSave } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

const name = (c: string): string => c.replace(/^(Desc_|Build_|Recipe_)/, '').replace(/_C$/, '');

const part = (over: Partial<PartStatus>): PartStatus => ({
  item: 'Desc_IronRod_C',
  needed: 100,
  held: 40,
  madePerMin: 0,
  stillToMake: 60,
  how: { kind: 'craft bench', recipe: 'Recipe_IronRod_C' },
  ...over,
});

const refOf = (save: string): SaveRef => ({
  path: `${save}.sav`,
  session: 'fixture',
  saveName: save,
  saveTime: new Date('2026-12-11T20:00:00Z'),
  saveVersion: 0,
  buildVersion: 0,
  followMode: 'session',
});

const briefOf = (save: FixtureSave) =>
  nowBrief(fixtureSave(save), refOf(save), sampleCatalog(), sampleWorld());

describe('the action for a part', () => {
  it('says all of it is held when it is', () => {
    expect(actionFor(part({ held: 100, stillToMake: 0 }), name)).toBe('have all 100');
  });

  it('waits on the factory when it makes the rest within half an hour', () => {
    expect(actionFor(part({ madePerMin: 3 }), name)).toBe(
      'your factory makes 3/min: 60 more in about 20 min',
    );
  });

  it('sends the rest to the craft bench before a machine makes it', () => {
    expect(actionFor(part({}), name)).toBe('craft 60 at the craft bench');
  });

  it('names the machine and recipe once one is unlocked', () => {
    const how = { kind: 'machine', recipe: 'Recipe_IronRod_C', machine: 'Build_ConstructorMk1_C' } as const;
    expect(actionFor(part({ how }), name)).toBe('make 60 in a ConstructorMk1 (IronRod)');
    expect(actionFor(part({ how, madePerMin: 1 }), name)).toBe(
      'your factory makes 1/min (60 min for 60); a second ConstructorMk1 on IronRod halves that',
    );
  });

  it('mines a resource and says when nothing unlocked makes a part', () => {
    expect(actionFor(part({ how: { kind: 'mined' } }), name)).toBe('mine 60');
    expect(actionFor(part({ how: { kind: 'none' } }), name)).toBe('60 more; nothing unlocked makes it yet');
  });
});

describe('the inputs of a part', () => {
  it("scale the recipe's ingredients to what is short, against the stock held", () => {
    const recipe = sampleCatalog().recipes.get('Recipe_IronRod_C');
    const ingredient = recipe?.ingredients[0];
    const made = recipe?.products[0]?.amount;
    if (ingredient === undefined || made === undefined) throw new Error('sample data has no iron rod recipe');
    const inputs = inputsFor(part({}), sampleCatalog(), new Map([[ingredient.item, 7]]));
    expect(inputs).toEqual([
      {
        item: sampleCatalog().displayName(ingredient.item),
        amount: ingredient.amount * Math.ceil(60 / made),
        held: 7,
      },
    ]);
  });

  it('are empty when all is held or the part is mined', () => {
    expect(inputsFor(part({ held: 100 }), sampleCatalog(), new Map())).toEqual([]);
    expect(inputsFor(part({ how: { kind: 'mined' } }), sampleCatalog(), new Map())).toEqual([]);
  });
});

describe('the brief', () => {
  it("details the unlock path's first step and names the next ones", () => {
    const path = unlockPath(fixtureSave('new-run'), sampleCatalog(), sampleWorld());
    const brief = briefOf('new-run');
    expect(brief.doNow?.step).toBe(path.steps[0]?.displayName);
    expect(brief.doNow?.tasks.map((t) => t.needed)).toEqual(path.steps[0]?.cost.map((c) => c.amount));
    expect(brief.comingUp.map((s) => s.step)).toEqual(path.steps.slice(1, 6).map((s) => s.displayName));
  });

  it('starts a new run at the craft bench', () => {
    const [rods] = briefOf('new-run').doNow?.tasks ?? [];
    expect(rods?.item).toBe('Iron Rod');
    expect(rods?.action).toMatch(/^craft \d+ at the craft bench$/);
    expect(rods?.inputs.map((i) => i.item)).toEqual(['Iron Ingot']);
  });

  it('lists the largest stocks, most first, at most twelve', () => {
    const { stock } = briefOf('v12-tier1');
    expect(stock.length).toBeGreaterThan(0);
    expect(stock.length).toBeLessThanOrEqual(12);
    expect(stock.map((s) => s.total)).toEqual([...stock.map((s) => s.total)].sort((a, b) => b - a));
  });

  it("carries the save's name, session and time", () => {
    expect(briefOf('v12-tier1').save).toEqual({
      name: 'v12-tier1',
      session: 'fixture',
      time: new Date('2026-12-11T20:00:00Z'),
    });
  });
});
