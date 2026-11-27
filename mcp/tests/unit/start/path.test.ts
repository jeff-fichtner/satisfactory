import { describe, expect, it } from 'vitest';
import { unlockPath } from '../../../src/start/path.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// new-run.sav: nothing unlocked, at phase 0. v12-tier1.sav: the six HUB upgrades, Base Building
// and one more Tier 1 milestone done. Phase 1 takes 50 Smart Plating: assemblers (Part Assembly)
// making reinforced plates and rotors from plates, rods and screws, laid out with splitters,
// mergers and lifts (Logistics) on foundations (Base Building).
const path = (name: 'new-run' | 'v12-tier1', target?: Parameters<typeof unlockPath>[3]) =>
  unlockPath(fixtureSave(name), sampleCatalog(), sampleWorld(), target);
const names = (p: ReturnType<typeof unlockPath>): string[] => p.steps.map((s) => s.displayName);

describe('the unlock path', () => {
  it('runs from a new run to phase 1 through the six HUB upgrades, then only the milestones phase 1 needs', () => {
    const p = path('new-run');
    expect(p.target).toEqual({ kind: 'phase', phase: 1 });
    expect(p.blocked).toEqual([]);
    expect(names(p)).toEqual([
      'HUB Upgrade 1',
      'HUB Upgrade 2',
      'HUB Upgrade 3',
      'HUB Upgrade 4',
      'HUB Upgrade 5',
      'HUB Upgrade 6',
      'Base Building',
      'Logistics',
      'Part Assembly',
    ]);
  });

  it('leaves out what is already unlocked', () => {
    expect(names(path('v12-tier1'))).toEqual(['Logistics', 'Part Assembly']);
  });

  it('holds no step it could do without: each unlocks something the target needs, or comes before one that does', () => {
    const p = path('new-run');
    for (const step of p.steps) {
      const needed = step.why.some((w) => !w.startsWith('needed before '));
      const before = step.why
        .filter((w) => w.startsWith('needed before '))
        .every((w) => names(p).includes(w.slice('needed before '.length)));
      expect([step.displayName, needed || before]).toEqual([step.displayName, true]);
    }
    expect(p.steps.find((s) => s.displayName === 'Part Assembly')?.why).toEqual(
      expect.arrayContaining(['Smart Plating', 'Rotor', 'Assembler']),
    );
  });

  it('gives each step its kind, tier and cost', () => {
    const logistics = path('v12-tier1').steps[0];
    expect(logistics).toMatchObject({ kind: 'milestone', tier: 1 });
    expect(logistics?.cost).toEqual([
      { item: 'Desc_IronPlate_C', amount: 150 },
      { item: 'Desc_IronRod_C', amount: 150 },
      { item: 'Desc_Wire_C', amount: 300 },
    ]);
    expect(path('new-run').steps[0]?.kind).toBe('HUB upgrade');
  });

  it('puts what lines are laid with before what they make, and a phase delivery before the tiers it opens', () => {
    const p = path('v12-tier1', { kind: 'phase', phase: 2 });
    expect(p.blocked).toEqual([]);
    const at = (name: string): number => names(p).indexOf(name);
    expect(at('Logistics')).toBeLessThan(at('Part Assembly'));
    const delivery = p.steps.find((s) => s.kind === 'phase delivery');
    expect(delivery?.displayName).toBe('Space elevator phase 1');
    expect(delivery?.cost).toEqual([{ item: 'Desc_SpaceElevatorPart_1_C', amount: 50 }]);
    for (const step of p.steps.filter((s) => s.kind === 'milestone' && s.tier > 2)) {
      expect(at(step.displayName)).toBeGreaterThan(at('Space elevator phase 1'));
    }
  });

  it('names what cannot be reached without pipes', () => {
    const p = path('v12-tier1', { kind: 'part', item: 'Desc_Rubber_C', ratePerMin: 10 });
    expect(p.blocked).toEqual(['Rubber is made only with fluids, and the builder lays no pipes.']);
  });
});
