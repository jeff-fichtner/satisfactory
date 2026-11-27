import { describe, expect, it } from 'vitest';
import { lockedSchematics, progressionOf } from '../../../src/save/progression.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// new-run.sav: nothing built or unlocked, at phase 0. v12-tier1.sav: the six HUB upgrades and two
// Tier 1 milestones (Schematic_1-1 and Schematic_1-3) done, nothing delivered to the space
// elevator. Phase 1 takes 50 Smart Plating and opens tiers 3 and 4.
const progress = (name: 'new-run' | 'v12-tier1') =>
  progressionOf(fixtureSave(name), sampleCatalog(), sampleWorld());
const locked = (name: 'new-run' | 'v12-tier1', kinds?: ('milestones' | 'research' | 'alternates')[]) =>
  lockedSchematics(fixtureSave(name), sampleCatalog(), sampleWorld(), kinds);

describe('progression', () => {
  it('reports the phase reached and what the next phase needs against what is delivered', () => {
    expect(progress('new-run')).toMatchObject({
      phase: 0,
      next: {
        phase: 1,
        items: [{ item: 'Desc_SpaceElevatorPart_1_C', required: 50, delivered: 0, remaining: 50 }],
      },
      complete: false,
    });
  });

  it('opens no milestone tier beyond 0 until every HUB upgrade is done, then the tiers of the phase', () => {
    expect(progress('new-run').tiersOpen).toBe(0);
    expect(progress('v12-tier1').tiersOpen).toBe(2);
  });

  it('lists what is unlocked, the HUB upgrades among the milestones', () => {
    expect(progress('new-run').unlocked).toEqual({ milestones: [], research: [], alternates: [] });
    const { milestones, research, alternates } = progress('v12-tier1').unlocked;
    expect(milestones).toEqual(
      expect.arrayContaining(['Schematic_Tutorial1_C', 'Schematic_Tutorial5_C', 'Schematic_1-1_C']),
    );
    expect([research, alternates]).toEqual([[], []]);
  });
});

describe('what is still locked', () => {
  it('offers the first HUB upgrade on a new run, and nothing that needs it first', () => {
    const milestones = locked('new-run', ['milestones']);
    const available = milestones.filter((m) => m.available).map((m) => m.displayName);
    expect(available).toEqual(['HUB Upgrade 1']);
    const baseBuilding = milestones.find((m) => m.displayName === 'Base Building');
    expect(baseBuilding?.available).toBe(false);
    expect(baseBuilding?.missing).toContain('Schematic_Tutorial1_C');
  });

  it('gives each its cost, the buildings and recipes it unlocks, and what must come first', () => {
    const logistics = locked('v12-tier1', ['milestones']).find((m) => m.displayName === 'Logistics');
    expect(logistics).toMatchObject({
      tier: 1,
      available: true,
      missing: [],
      cost: [
        { item: 'Desc_IronPlate_C', amount: 150 },
        { item: 'Desc_IronRod_C', amount: 150 },
        { item: 'Desc_Wire_C', amount: 300 },
      ],
    });
    expect(logistics?.unlocks.buildings).toEqual(
      expect.arrayContaining(['Build_ConveyorAttachmentSplitter_C', 'Build_ConveyorLiftMk1_C']),
    );
  });

  it('lists what can be unlocked now first, then by tier', () => {
    const milestones = locked('v12-tier1', ['milestones']);
    const firstLocked = milestones.findIndex((m) => !m.available);
    expect(milestones.slice(0, firstLocked).every((m) => m.available)).toBe(true);
    expect(milestones.slice(firstLocked).every((m) => !m.available)).toBe(true);
    expect(milestones.filter((m) => !m.available).every((m) => m.tier > 2)).toBe(true);
  });
});
