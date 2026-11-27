import { describe, expect, it } from 'vitest';
import { renderPng } from '../../../src/build/preview.js';
import { renderMapSvg } from '../../../src/map/render.js';
import { buildScene, type MapScene } from '../../../src/map/scene.js';
import { fixtureSave, sampleCatalog } from '../helpers/data.js';
import { sampleWorld } from '../helpers/world.js';

// mid.sav: bases spread over about 2.3 by 2.4 km, belts, power lines and foundations at several
// heights; the sample world keeps the nodes its extractors stand on.
const mid = () => fixtureSave('mid');
const scene = (request: Parameters<typeof buildScene>[3] = {}) =>
  buildScene(mid(), sampleCatalog(), sampleWorld(), request);

describe('the map scene', () => {
  it('shows everything placed, and marks the nodes the save has tapped', () => {
    const all = scene();
    expect(all.items.length).toBeGreaterThan(1000);
    expect(all.lines.some((l) => l.category === 'logistics')).toBe(true);
    expect(all.lines.some((l) => l.category === 'power')).toBe(true);
    const nodes = all.items.filter((i) => i.category === 'nodes');
    expect(nodes.some((n) => n.state === 'taken')).toBe(true);
  });

  it('keeps to a region round a building, a height range or a floor, and to the categories shown', () => {
    const smelter = mid().byClass('Build_SmelterMk1_C')[0]?.instanceName ?? '';
    const near = scene({ region: { around: smelter, size: 60 } });
    expect(near.items.length).toBeGreaterThan(0);
    expect(near.items.length).toBeLessThan(scene().items.length);
    for (const i of near.items) {
      expect(i.area.maxX >= near.area.minX && i.area.minX <= near.area.maxX).toBe(true);
      expect(i.area.maxY >= near.area.minY && i.area.minY <= near.area.maxY).toBe(true);
    }
    const band = scene({ heightRange: { min: 0, max: 20 } });
    expect(band.items.every((i) => i.z >= 0 && i.z < 2000)).toBe(true);
    const all = scene();
    expect(all.floors.length).toBeGreaterThan(1);
    const first = scene({ floor: 1 });
    expect(first.heightRange?.min).toBe((all.floors[0] ?? 0) - 100);
    expect(() => scene({ floor: all.floors.length + 1 })).toThrow(/floors/);
    expect(scene({ categories: ['machines'] }).items.every((i) => i.category === 'machines')).toBe(true);
  });

  it('highlights buildings by type, recipe or the item they make', () => {
    const byItem = scene({ highlight: { item: 'Iron Plate' } }).items.filter((i) => i.highlight);
    expect(byItem.length).toBeGreaterThan(0);
    expect(byItem.every((i) => i.category === 'machines')).toBe(true);
    const byType = scene({ highlight: { type: 'Smelter' } }).items.filter((i) => i.highlight);
    expect(byType.length).toBe(mid().byClass('Build_SmelterMk1_C').length);
    const byRecipe = scene({ highlight: { recipe: 'Recipe_IronPlate_C' } }).items.filter((i) => i.highlight);
    expect(byRecipe.map((i) => i.id).sort()).toEqual(byItem.map((i) => i.id).sort());
  });
});

describe('the map picture', () => {
  const fixed: MapScene = {
    area: { minX: 0, minY: 0, maxX: 4000, maxY: 2000 },
    heightRange: null,
    floors: [],
    items: [
      {
        id: 'a',
        className: 'Build_SmelterMk1_C',
        category: 'machines',
        area: { minX: 100, minY: 100, maxX: 600, maxY: 1100 },
        z: 0,
        top: 900,
        highlight: true,
      },
      {
        id: 'n',
        className: 'Desc_OreIron_C',
        category: 'nodes',
        area: { minX: 2000, minY: 900, maxX: 2600, maxY: 1500 },
        z: 0,
        top: 600,
        highlight: false,
        state: 'free',
      },
    ],
    lines: [
      {
        id: 'b',
        className: 'Build_ConveyorBeltMk1_C',
        category: 'logistics',
        points: [
          { x: 600, y: 600, z: 0 },
          { x: 2300, y: 1200, z: 0 },
        ],
        highlight: false,
      },
    ],
  };

  it('draws the same SVG for the same scene, with a scale bar and a north marker', () => {
    const svg = renderMapSvg(fixed, { width: 800, title: 'test' });
    expect(renderMapSvg(fixed, { width: 800, title: 'test' })).toBe(svg);
    expect(svg).toContain('stroke="#e53e3e"');
    expect(svg).toMatch(/>\d+ m<\/text>/);
    expect(svg).toContain('>N</text>');
    expect(svg).toContain('<polyline');
  });

  it('draws the scene from each side, looking the way asked, the far side mirrored', () => {
    const south = renderMapSvg(fixed, { view: 'side-south' });
    const north = renderMapSvg(fixed, { view: 'side-north' });
    expect(south).toContain('seen from the south');
    expect(north).toContain('seen from the north');
    expect(south).not.toBe(north);
    expect(renderMapSvg(fixed, { view: 'side-east' })).toContain('seen from the east');
    expect(south).not.toContain('>N</text>');
  });

  it('shows the floors of a multi-floor base stacked in a side view', () => {
    const save = fixtureSave('mid');
    const all = buildScene(save, sampleCatalog(), sampleWorld());
    const [low, high] = all.floors;
    if (low === undefined || high === undefined) throw new Error('fewer than two floors');
    const svg = renderMapSvg(all, { view: 'side-west', width: 600 });
    const tops = [...svg.matchAll(/<rect x="[^"]+" y="([^"]+)"/g)].map((m) => Number(m[1]));
    expect(new Set(tops.map((t) => Math.round(t / 10))).size).toBeGreaterThan(2);
  });

  it('renders to a PNG', () => {
    const png = renderPng(renderMapSvg(fixed));
    expect([...png.subarray(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
  });
});
