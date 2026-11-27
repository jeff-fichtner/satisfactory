import { Resvg } from '@resvg/resvg-js';
import type { Box } from './geometry.js';
import { placePoint, type QuarterTurn } from './geometry.js';
import type { Vec3 } from './props.js';

/**
 * Pictures of a layout before it is built: a top view (north up, east right) and a side view
 * (looking north, east right, up up), each drawing every planned building's boxes with its name
 * and its belt ports, over the buildings already standing nearby in grey and the 8 m foundation
 * grid. The same layout always gives the same picture.
 */

export interface PreviewBuilding {
  ref: string;
  boxes: Box[];
  position: Vec3;
  yaw: QuarterTurn;
  ports: { position: Vec3; direction: 'in' | 'out' | 'any' | 'snap' | null }[];
}

export interface PreviewInput {
  buildings: PreviewBuilding[];
  /** Boxes of buildings already in the save near the layout. */
  existing: Box[];
  /** Boxes of the layout's foundations, walls and roof. */
  structures: Box[];
  /** Belts, as points along them; ones that curve freely rather than turning square are drawn dashed. */
  belts: { points: Vec3[]; curved: boolean }[];
  /** Walkways kept clear, drawn as dashed green lanes. */
  walkways?: Box[];
}

const width = 900;
const height = 640;
const margin = 60;
const grid = 800;

interface Frame {
  minU: number;
  minV: number;
  scale: number;
  u: (p: Vec3) => number;
  v: (p: Vec3) => number;
}

function frame(boxes: Box[], u: (p: Vec3) => number, v: (p: Vec3) => number, vUp: boolean): Frame {
  const us = boxes.flatMap((b) => [u(b.min), u(b.max)]);
  const vs = boxes.flatMap((b) => [v(b.min), v(b.max)]);
  const minU = Math.min(...us) - 400;
  const maxU = Math.max(...us) + 400;
  const minV = Math.min(...vs) - 400;
  const maxV = Math.max(...vs) + 400;
  const scale = Math.min((width - 2 * margin) / (maxU - minU), (height - 2 * margin) / (maxV - minV));
  return {
    minU,
    minV,
    scale,
    u: (p) => margin + (u(p) - minU) * scale,
    v: vUp ? (p) => height - margin - (v(p) - minV) * scale : (p) => margin + (v(p) - minV) * scale,
  };
}

const escape = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fixed = (n: number): string => n.toFixed(1);

function rect(f: Frame, box: Box, fill: string, stroke: string): string {
  const x1 = f.u(box.min);
  const x2 = f.u(box.max);
  const y1 = f.v(box.min);
  const y2 = f.v(box.max);
  return `<rect x="${fixed(Math.min(x1, x2))}" y="${fixed(Math.min(y1, y2))}" width="${fixed(Math.abs(x2 - x1))}" height="${fixed(Math.abs(y2 - y1))}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`;
}

function view(
  title: string,
  input: PreviewInput,
  u: (p: Vec3) => number,
  v: (p: Vec3) => number,
  vUp: boolean,
): string {
  const all = [...input.buildings.flatMap((b) => b.boxes), ...input.structures, ...input.existing];
  const f = frame(
    all.length > 0 ? all : [{ min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } }],
    u,
    v,
    vUp,
  );
  const parts: string[] = [`<rect width="${String(width)}" height="${String(height)}" fill="#ffffff"/>`];

  const firstLine = (n: number): number => Math.ceil(n / grid) * grid;
  const spanU = (width - 2 * margin) / f.scale + f.minU;
  const spanV = (height - 2 * margin) / f.scale + f.minV;
  for (let g = firstLine(f.minU); g <= spanU; g += grid) {
    const x = margin + (g - f.minU) * f.scale;
    parts.push(
      `<line x1="${fixed(x)}" y1="${String(margin)}" x2="${fixed(x)}" y2="${String(height - margin)}" stroke="#eeeeee"/>`,
    );
  }
  for (let g = firstLine(f.minV); g <= spanV; g += grid) {
    const y = vUp ? height - margin - (g - f.minV) * f.scale : margin + (g - f.minV) * f.scale;
    parts.push(
      `<line x1="${String(margin)}" y1="${fixed(y)}" x2="${String(width - margin)}" y2="${fixed(y)}" stroke="#eeeeee"/>`,
    );
  }

  for (const box of input.existing) parts.push(rect(f, box, '#d9d9d9', '#a6a6a6'));
  for (const box of input.structures) parts.push(rect(f, box, '#efe6d8', '#b7a58a'));
  for (const box of input.walkways ?? []) {
    parts.push(rect(f, box, '#e6f4ea', '#34a853').replace('/>', ' stroke-dasharray="4 3"/>'));
  }
  for (const belt of input.belts) {
    const dash = belt.curved ? ' stroke-dasharray="6 4"' : '';
    const points = belt.points.map((p) => `${fixed(f.u(p))},${fixed(f.v(p))}`).join(' ');
    parts.push(`<polyline points="${points}" fill="none" stroke="#4a5568" stroke-width="3"${dash}/>`);
  }
  for (const b of input.buildings) {
    for (const box of b.boxes) parts.push(rect(f, box, '#cfe2f3', '#2b6cb0'));
    for (const port of b.ports) {
      const at = placePoint(b.position, b.yaw, port.position);
      const colour = port.direction === 'out' ? '#dd6b20' : '#2f855a';
      parts.push(`<circle cx="${fixed(f.u(at))}" cy="${fixed(f.v(at))}" r="4" fill="${colour}"/>`);
    }
    const top = b.boxes[0];
    if (top !== undefined) {
      const cx = (f.u(top.min) + f.u(top.max)) / 2;
      const cy = (f.v(top.min) + f.v(top.max)) / 2;
      parts.push(
        `<text x="${fixed(cx)}" y="${fixed(cy)}" font-size="12" text-anchor="middle" fill="#1a202c">${escape(b.ref)}</text>`,
      );
    }
  }
  parts.push(`<text x="${String(margin)}" y="30" font-size="16" fill="#1a202c">${escape(title)}</text>`);
  parts.push(
    `<text x="${String(width - margin)}" y="30" font-size="12" text-anchor="end" fill="#4a5568">grid 8 m · green in, orange out · sand floors and walls · grey already built</text>`,
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" font-family="sans-serif">${parts.join('')}</svg>`;
}

/** The top and side views as SVG. */
export function previewSvg(input: PreviewInput): { top: string; side: string } {
  return {
    top: view(
      'Top view (north up)',
      input,
      (p) => p.x,
      (p) => p.y,
      false,
    ),
    side: view(
      'Side view (looking north)',
      input,
      (p) => p.x,
      (p) => p.z,
      true,
    ),
  };
}

/** Renders an SVG to PNG. */
export function renderPng(svg: string): Buffer {
  return new Resvg(svg, { font: { loadSystemFonts: true, defaultFontFamily: 'Arial' } }).render().asPng();
}
