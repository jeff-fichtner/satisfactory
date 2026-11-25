import { describe, expect, it } from 'vitest';
import { buildModel } from '../../../src/save/model.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';

// Counts were read from the fixtures with the parser directly; recipes and clock speeds from
// the buildings' saved properties.
describe('buildModel', () => {
  it('counts every placed thing by type, combining lightweight instances with placed objects', () => {
    const model = buildModel(fixtureSave('mid'), sampleCatalog());
    const count = (className: string): number | undefined =>
      model.counts.find((c) => c.className === className)?.count;
    expect(count('Build_SmelterMk1_C')).toBe(24);
    expect(count('Build_ConstructorMk1_C')).toBe(57);
    expect(count('Build_Foundation_8x4_01_C')).toBe(875 + 56);
    expect(count('Build_ConveyorBeltMk1_C')).toBeGreaterThan(0);
  });

  it('gives counts display names from the game data', () => {
    const model = buildModel(fixtureSave('mid'), sampleCatalog());
    expect(model.counts.find((c) => c.className === 'Build_SmelterMk1_C')?.displayName).toBe('Smelter');
  });

  it('reads each production building with recipe, clock speed, amplification, idle state and position', () => {
    const model = buildModel(fixtureSave('early-later'), sampleCatalog());
    const assemblers = model.buildings.filter((b) => b.className === 'Build_AssemblerMk1_C');
    expect(assemblers.map((b) => [b.recipe, Math.round(b.clockSpeed * 100)]).sort()).toEqual([
      ['Recipe_IronPlateReinforced_C', 80],
      ['Recipe_ModularFrame_C', 250],
      ['Recipe_Rotor_C', 72],
    ]);
    const first = assemblers[0];
    expect(first?.kind).toBe('manufacturer');
    expect(first?.amplification).toBe(1);
    expect(first?.idle).toBe(false);
    expect(typeof first?.position.x).toBe('number');
  });

  it('marks a building with no recipe as idle', () => {
    const model = buildModel(fixtureSave('mid'), sampleCatalog());
    const noRecipe = model.buildings.filter((b) => b.kind === 'manufacturer' && b.recipe === undefined);
    expect(noRecipe.length).toBeGreaterThan(0);
    expect(noRecipe.every((b) => b.idle && b.idleReason === 'no recipe')).toBe(true);
  });

  it('marks a paused building as idle and reads somersloop amplification', () => {
    const model = buildModel(fixtureSave('mid'), sampleCatalog());
    expect(model.buildings.some((b) => b.idleReason === 'paused')).toBe(true);
    expect(model.buildings.some((b) => b.amplification === 2)).toBe(true);
  });

  it('reads extractors with the node they sit on and generators with their fuel', () => {
    const model = buildModel(fixtureSave('early-later'), sampleCatalog());
    const miners = model.buildings.filter((b) => b.className === 'Build_MinerMk1_C');
    expect(miners).toHaveLength(14);
    expect(miners.every((m) => m.kind === 'extractor' && m.extractsFrom?.includes('BP_ResourceNode'))).toBe(
      true,
    );
    // 12 coal generators: 8 burning coal, 4 never fuelled.
    const coal = model.buildings.filter((b) => b.className === 'Build_GeneratorCoal_C');
    expect(coal.filter((g) => g.fuel === 'Desc_Coal_C')).toHaveLength(8);
    expect(coal.filter((g) => g.idleReason === 'no fuel')).toHaveLength(4);
  });
});
