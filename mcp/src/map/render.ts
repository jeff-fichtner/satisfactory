import type { MapCategory, MapScene } from './scene.js';

/**
 * A map scene drawn top-down as SVG, north up: footprints filled by category, highlighted ones
 * outlined in red, belts and power lines as lines, nodes, crash sites and collectibles as markers
 * (filled when free, hollow when taken), with a scale bar in round metres and a north marker. The
 * same scene always draws the same SVG.
 */

const fills: Record<MapCategory, string> = {
  machines: '#3182ce',
  extractors: '#805ad5',
  generators: '#d69e2e',
  storage: '#38a169',
  logistics: '#718096',
  power: '#ecc94b',
  structures: '#e2d6b5',
  other: '#a0aec0',
  nodes: '#2f855a',
  'crash sites': '#c53030',
  collectibles: '#d53f8c',
};

const order: MapCategory[] = [
  'structures',
  'other',
  'storage',
  'logistics',
  'power',
  'generators',
  'extractors',
  'machines',
  'nodes',
  'crash sites',
  'collectibles',
];

const fixed = (n: number): string => (Math.round(n * 10) / 10).toFixed(1);
const escape = (s: string): string => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The largest round length (1, 2 or 5 times a power of ten metres) no longer than `limit` metres. */
function roundMetres(limit: number): number {
  const power = 10 ** Math.floor(Math.log10(Math.max(limit, 1)));
  return [5, 2, 1].map((m) => m * power).find((v) => v <= limit) ?? power;
}

export function renderMapSvg(scene: MapScene, options: { width?: number; title?: string } = {}): string {
  const width = options.width ?? 1200;
  const margin = 40;
  const { area } = scene;
  const spanX = Math.max(area.maxX - area.minX, 100);
  const spanY = Math.max(area.maxY - area.minY, 100);
  const scale = (width - 2 * margin) / spanX;
  const height = Math.round(spanY * scale + 2 * margin + 30);
  const u = (x: number): number => margin + (x - area.minX) * scale;
  const v = (y: number): number => margin + 30 + (y - area.minY) * scale;
  const parts: string[] = [`<rect width="${String(width)}" height="${String(height)}" fill="#f7fafc"/>`];

  for (const category of order) {
    for (const item of scene.items.filter((i) => i.category === category)) {
      const fill = fills[item.category];
      if (item.state !== undefined) {
        const cx = u((item.area.minX + item.area.maxX) / 2);
        const cy = v((item.area.minY + item.area.maxY) / 2);
        const r = 5;
        const shape =
          item.category === 'crash sites'
            ? `<polygon points="${fixed(cx)},${fixed(cy - r)} ${fixed(cx + r)},${fixed(cy + r)} ${fixed(cx - r)},${fixed(cy + r)}"`
            : `<circle cx="${fixed(cx)}" cy="${fixed(cy)}" r="${String(r)}"`;
        parts.push(
          `${shape} fill="${item.state === 'free' ? fill : 'none'}" stroke="${fill}" stroke-width="1.5"${item.highlight ? ' stroke-dasharray="2 1"' : ''}/>`,
        );
        continue;
      }
      const x = u(item.area.minX);
      const y = v(item.area.minY);
      const w = Math.max((item.area.maxX - item.area.minX) * scale, 1);
      const h = Math.max((item.area.maxY - item.area.minY) * scale, 1);
      parts.push(
        `<rect x="${fixed(x)}" y="${fixed(y)}" width="${fixed(w)}" height="${fixed(h)}" fill="${fill}" fill-opacity="${item.category === 'structures' ? '0.6' : '0.9'}"${item.highlight ? ' stroke="#e53e3e" stroke-width="2"' : ''}/>`,
      );
    }
  }
  for (const line of scene.lines) {
    if (line.points.length < 2) continue;
    const points = line.points.map((p) => `${fixed(u(p.x))},${fixed(v(p.y))}`).join(' ');
    parts.push(
      `<polyline points="${points}" fill="none" stroke="${fills[line.category]}" stroke-width="${line.category === 'power' ? '0.8' : '1.5'}"/>`,
    );
  }

  // Scale bar and north marker.
  const barMetres = roundMetres((width - 2 * margin) / 4 / scale / 100);
  const barPx = barMetres * 100 * scale;
  const y0 = height - 14;
  parts.push(
    `<line x1="${String(margin)}" y1="${String(y0)}" x2="${fixed(margin + barPx)}" y2="${String(y0)}" stroke="#1a202c" stroke-width="2"/>`,
    `<text x="${fixed(margin + barPx + 6)}" y="${String(y0 + 4)}" font-size="12" fill="#1a202c">${String(barMetres)} m</text>`,
    `<polygon points="${String(width - margin)},${String(margin)} ${String(width - margin - 7)},${String(margin + 18)} ${String(width - margin + 7)},${String(margin + 18)}" fill="#1a202c"/>`,
    `<text x="${String(width - margin)}" y="${String(margin + 32)}" font-size="12" text-anchor="middle" fill="#1a202c">N</text>`,
  );
  if (options.title !== undefined)
    parts.push(
      `<text x="${String(margin)}" y="26" font-size="16" fill="#1a202c">${escape(options.title)}</text>`,
    );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" font-family="sans-serif">${parts.join('')}</svg>`;
}
