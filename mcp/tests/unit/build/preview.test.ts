import { describe, expect, it } from 'vitest';
import { previewSvg, renderPng, type PreviewInput } from '../../../src/build/preview.js';

const box = (
  x: number,
  y: number,
): { min: { x: number; y: number; z: number }; max: { x: number; y: number; z: number } } => ({
  min: { x: x - 250, y: y - 500, z: 0 },
  max: { x: x + 250, y: y + 500, z: 450 },
});

const input: PreviewInput = {
  buildings: [
    {
      ref: 'Smelter 1',
      boxes: [box(0, 0)],
      position: { x: 0, y: 0, z: 0 },
      yaw: 0,
      ports: [{ position: { x: 0, y: -300, z: 100 }, direction: 'in' }],
    },
    {
      ref: 'Smelter <2>',
      boxes: [box(700, 0)],
      position: { x: 700, y: 0, z: 0 },
      yaw: 0,
      ports: [{ position: { x: 0, y: 200, z: 100 }, direction: 'out' }],
    },
  ],
  existing: [box(-1500, 0)],
  structures: [{ min: { x: -400, y: -400, z: -400 }, max: { x: 1200, y: 400, z: 0 } }],
  belts: [
    {
      points: [
        { x: 0, y: 200, z: 100 },
        { x: 700, y: 200, z: 100 },
      ],
      curved: true,
    },
  ],
};

describe('preview', () => {
  it("draws every building's boxes and name, its ports, and what is already built, from above and from the side", () => {
    const { top, side } = previewSvg(input);
    for (const svg of [top, side]) {
      expect(svg.match(/fill="#cfe2f3"/g)).toHaveLength(2);
      expect(svg.match(/fill="#d9d9d9"/g)).toHaveLength(1);
      expect(svg.match(/fill="#efe6d8"/g)).toHaveLength(1);
      expect(svg.match(/stroke-dasharray/g)).toHaveLength(1);
      expect(svg.match(/<circle /g)).toHaveLength(2);
      expect(svg).toContain('>Smelter 1<');
      expect(svg).toContain('>Smelter &lt;2&gt;<');
    }
  });

  it('renders each view to a PNG, the same picture for the same layout', () => {
    const { top } = previewSvg(input);
    const png = renderPng(top);
    expect(png.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    expect(png.readUInt32BE(16)).toBe(900);
    expect(png.readUInt32BE(20)).toBe(640);
    expect(renderPng(previewSvg(input).top)).toEqual(png);
  });
});
