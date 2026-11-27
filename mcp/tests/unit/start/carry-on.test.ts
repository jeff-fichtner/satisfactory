import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rateDifferences } from '../../../src/build/checks.js';
import { writeCopy } from '../../../src/build/copy.js';
import { planPlacements, type Layout } from '../../../src/build/layout.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { parseSaveBytes, readSave, type RawSave } from '../../../src/save/parse.js';
import { computeRates } from '../../../src/save/rates.js';
import { buildModel } from '../../../src/save/model.js';
import { baseOf, freeNodes, groupNodes } from '../../../src/start/nodes.js';
import { planNextStep, type BootstrapPlan } from '../../../src/start/plan.js';
import { planSite } from '../../../src/start/sites.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// v12-tier1.sav, its own smelters and constructors standing in for buildings placed by hand. A
// site is planned on iron node BP_ResourceNode496 and written into a copy as the builder writes
// it; the next plan is read from that copy. Its next step is Logistics (150 plates, 150 rods,
// 300 wire).
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const wallClass = 'Build_Wall_8x4_01_C';
const roofClass = 'Build_Foundation_8x1_01_C';
const noWallsOrRoof: Unlocks = {
  ...everything,
  building: (c) => c !== wallClass && c !== roofClass,
};
const node496 = 'Persistent_Level:PersistentLevel.BP_ResourceNode496';
const far = { reachMetres: 10000 };
let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sf-carry-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

function fixtureBytes(): ArrayBuffer {
  return new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer;
}

function layoutOn(save: RawSave, request: NonNullable<BootstrapPlan['request']>, unlocks: Unlocks): Layout {
  return planPlacements(
    { save, catalog: sampleCatalog(), world: sampleWorld(), unlocks },
    request.placements,
    undefined,
    {
      rows: request.rows,
      banks: request.banks,
      links: request.links,
      structures: request.structures,
      power: request.power,
      clocks: request.clocks,
    },
  );
}

/** Writes a layout into a copy beside the base bytes and reads the copy back. */
function written(bytes: ArrayBuffer, layout: Layout, name: string): { save: RawSave; bytes: ArrayBuffer } {
  const copy = writeCopy({
    baseBytes: bytes,
    folder,
    session: name,
    baseSaveName: 'base',
    baseSaveTime: new Date(0),
    saveNamesInFolder: [],
    apply: (save) => layout.apply(save),
  });
  return { save: readSave(copy.path), bytes: new Uint8Array(readFileSync(copy.path)).buffer };
}

/** v12-tier1 with an iron site on node 496 making plates, as the builder writes it. */
function withSite(
  platesPerMin: number,
  unlocks: Unlocks = everything,
): { save: RawSave; bytes: ArrayBuffer } {
  const save = fixtureSave('v12-tier1');
  const at = sampleWorld().node(node496)?.position;
  const base = baseOf(save);
  if (at == null || base === undefined) throw new Error('no node or base');
  const group = groupNodes(
    freeNodes(save, sampleWorld(), 'Desc_OreIron_C', {
      position: { ...at, x: at.x + 100 },
      from: 'player',
    }).slice(0, 1),
  )[0];
  if (group === undefined) throw new Error('no node');
  const site = planSite(
    {
      ref: 'iron ore site',
      group,
      resource: 'Desc_OreIron_C',
      parts: [{ item: 'Desc_IronPlate_C', amount: platesPerMin }],
      base,
      minerClass: 'Build_MinerMk1_C',
      mark: 1,
    },
    { catalog: sampleCatalog(), world: sampleWorld(), unlocks },
  );
  const layout = layoutOn(
    save,
    {
      placements: site.placements,
      structures: site.structures,
      rows: site.rows,
      banks: site.banks,
      links: site.links,
      power: site.power === null ? [] : [site.power],
      clocks: [],
    },
    unlocks,
  );
  expect(layout.refusals).toEqual([]);
  return written(fixtureBytes(), layout, 'with site');
}

describe('the plan carries on from the newest save', () => {
  it('counts what buildings placed by hand make', () => {
    const save = fixtureSave('v12-tier1');
    const made = new Map(
      computeRates(buildModel(save, sampleCatalog()), sampleCatalog(), sampleWorld().nodeLookup).rates.map(
        (r) => [r.item, r.producedPerMin],
      ),
    );
    const plan = planNextStep(save, sampleCatalog(), sampleWorld(), everything, { ...far, minutes: 1 });
    const plates = plan.parts.find((p) => p.item === 'Desc_IronPlate_C');
    expect(plates?.madePerMin).toBe(made.get('Desc_IronPlate_C'));
    expect(plates?.madePerMin).toBeGreaterThan(0);
    expect(plates?.stillToMake).toBe(Math.max(0, 150 - (plates?.held ?? 0) - (plates?.madePerMin ?? 0)));
  });

  it('moves the target to the next phase once the phase is delivered', () => {
    const save = readSave(join(fixturesDir, 'v12-tier1.sav'));
    const manager = save.byClass('BP_GamePhaseManager_C')[0];
    const phase1 = sampleWorld().phase(1);
    if (manager === undefined || phase1 === undefined) throw new Error('no phase manager or phase 1');
    const current = (manager.properties as Record<string, { value: { pathName: string } }>).mCurrentGamePhase;
    if (current === undefined) throw new Error('no current phase');
    const before = planNextStep(save, sampleCatalog(), sampleWorld(), everything, far).target;
    current.value.pathName = current.value.pathName.replace(/[^.]+$/, phase1.id);
    expect([before, planNextStep(save, sampleCatalog(), sampleWorld(), everything, far).target]).toEqual([
      { kind: 'phase', phase: 1 },
      { kind: 'phase', phase: 2 },
    ]);
  });

  it('extends a standing site with ore to spare rather than building another', () => {
    const { save, bytes } = withSite(5);
    const plan = planNextStep(save, sampleCatalog(), sampleWorld(), everything, { ...far, minutes: 3 });
    const iron = plan.sites.find((s) => s.resource === 'Desc_OreIron_C');
    expect(iron?.extends).toBeDefined();
    expect(iron?.nodes).toEqual([node496]);
    const request = plan.request;
    if (request === null) throw new Error('nothing to build');
    expect(request.placements.some((p) => p.type === 'Build_MinerMk1_C')).toBe(false);
    expect(request.clocks.map((c) => c.building)).toEqual([iron?.extends]);
    const layout = layoutOn(save, request, everything);
    expect(layout.refusals).toEqual([]);
    const next = written(bytes, layout, 'extended').save;
    expect(
      rateDifferences(
        parseSaveBytes('base', bytes.slice(0)),
        next,
        layout,
        sampleCatalog(),
        sampleWorld().nodeLookup,
      ),
    ).toEqual({ produced: [], consumed: [] });
  });

  it('gives an outpost built before walls and roofs were unlocked its walls and roof, moving nothing', () => {
    const { save } = withSite(5, noWallsOrRoof);
    const plan = planNextStep(save, sampleCatalog(), sampleWorld(), everything, { ...far, minutes: 60 });
    const outpost = plan.outposts.find((o) => o.node === node496);
    expect(outpost?.gains).toEqual(['walls', 'a roof']);
    const request = plan.request;
    if (request === null) throw new Error('nothing to build');
    const at = sampleWorld().node(node496)?.position ?? { x: 0, y: 0, z: 0 };
    const near = request.structures.filter(
      (p) => Math.hypot(p.position.x - at.x, p.position.y - at.y) < 3000,
    );
    expect(near.some((p) => p.className === wallClass)).toBe(true);
    expect(near.some((p) => p.className === roofClass)).toBe(true);
    expect(near.some((p) => p.className === 'Build_Foundation_8x4_01_C')).toBe(false);
    expect(layoutOn(save, request, everything).refusals).toEqual([]);
  });
});
