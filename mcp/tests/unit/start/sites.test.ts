import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { rateDifferences } from '../../../src/build/checks.js';
import { writeCopy } from '../../../src/build/copy.js';
import { planPlacements } from '../../../src/build/layout.js';
import type { Unlocks } from '../../../src/build/unlocks.js';
import { parseSaveBytes, readSave } from '../../../src/save/parse.js';
import { baseOf, freeNodes, groupNodes } from '../../../src/start/nodes.js';
import { planSite } from '../../../src/start/sites.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { fixturesDir } from '../helpers/env.js';
import { sampleWorld } from '../helpers/world.js';

// An iron site on node BP_ResourceNode496 of the sample world, the v12-tier1 HUB far to the north
// and west, so the production stands east of the outpost. 10 plates and 5 rods a minute draw
// under 30 MW: one biomass burner.
const everything: Unlocks = { recipes: new Set(), building: () => true, recipe: () => true };
const at = sampleWorld().node('Persistent_Level:PersistentLevel.BP_ResourceNode496')?.position ?? {
  x: 0,
  y: 0,
  z: 0,
};
let folder: string;

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'sf-site-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true, force: true });
});

function site(
  parts = [
    { item: 'Desc_IronPlate_C', amount: 10 },
    { item: 'Desc_IronRod_C', amount: 5 },
  ],
) {
  const save = fixtureSave('v12-tier1');
  const base = baseOf(save);
  const group = groupNodes(
    freeNodes(save, sampleWorld(), 'Desc_OreIron_C', {
      position: { ...at, x: at.x + 100 },
      from: 'player',
    }).slice(0, 1),
  )[0];
  if (base === undefined || group === undefined) throw new Error('no base or node');
  return planSite(
    {
      ref: 'iron site',
      group,
      resource: 'Desc_OreIron_C',
      parts,
      base,
      minerClass: 'Build_MinerMk1_C',
      mark: 1,
    },
    { catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
  );
}

function layoutOf(plan: ReturnType<typeof site>) {
  return planPlacements(
    { save: fixtureSave('v12-tier1'), catalog: sampleCatalog(), world: sampleWorld(), unlocks: everything },
    plan.placements,
    undefined,
    {
      rows: plan.rows,
      banks: plan.banks,
      links: plan.links,
      structures: plan.structures,
      power: plan.power === null ? undefined : [plan.power],
    },
  );
}

describe('a site', () => {
  it('lays a line for each part beside its outpost, each into its own storage container', () => {
    const plan = site();
    expect(plan.refusals).toEqual([]);
    expect(plan.lines.map((l) => [l.item, l.container])).toEqual([
      ['Desc_IronPlate_C', 'iron site Iron Plate: output box'],
      ['Desc_IronRod_C', 'iron site Iron Rod: output box'],
    ]);
    const floorEast = Math.max(...plan.outpost.structures.map((p) => p.position.x));
    for (const row of plan.rows) {
      const x = 'x' in row.at && typeof row.at.x === 'number' ? row.at.x * 100 : 0;
      expect(x).toBeGreaterThan(floorEast);
    }
  });

  it('powers itself with burners fed from a fuel box, stringing only its own buildings, and says what they burn', () => {
    const plan = site();
    expect(plan.burners).toBe(1);
    expect(plan.banks).toEqual([
      expect.objectContaining({ ref: 'iron site power', count: 1, feed: 'iron site fuel box' }),
    ]);
    expect(plan.power?.only).toEqual(
      expect.arrayContaining(['iron site outpost Iron Ore miner', 'iron site power 1']),
    );
    expect(plan.fuelPerHour).toContainEqual({ item: 'Desc_Leaves_C', amount: 7200 });
  });

  it('plans through the builder with nothing refused, every belt straight or square', () => {
    const layout = layoutOf(site());
    expect(layout.refusals).toEqual([]);
    expect(layout.belts.filter((b) => !b.shape.straight && b.shape.points.length === 2)).toEqual([]);
    expect(layout.powers).toHaveLength(1);
  });

  it('refuses a part that needs a resource the site does not mine', () => {
    expect(site([{ item: 'Desc_Wire_C', amount: 10 }]).refusals).toEqual([
      'iron site: Wire also needs Copper Ore, which this site does not mine.',
    ]);
  });

  it('builds into a copy whose production matches the plan', () => {
    const layout = layoutOf(site());
    const bytes = new Uint8Array(readFileSync(join(fixturesDir, 'v12-tier1.sav'))).buffer;
    const copy = writeCopy({
      baseBytes: bytes,
      folder,
      session: 'space elevator next day air',
      baseSaveName: 'base',
      baseSaveTime: new Date(0),
      saveNamesInFolder: [],
      apply: (save) => layout.apply(save),
    });
    expect(
      rateDifferences(
        parseSaveBytes('base', bytes.slice(0)),
        readSave(copy.path),
        layout,
        sampleCatalog(),
        sampleWorld().nodeLookup,
      ),
    ).toEqual({ produced: [], consumed: [] });
  });
});
