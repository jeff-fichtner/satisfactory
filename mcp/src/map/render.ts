import type { MapCategory, MapScene } from './scene.js';

/**
 * A map scene drawn as SVG: top-down with north up, or from one side (north, south, east or west)
 * with up up, so floors stack and lifts show between them. Footprints filled by category, the
 * nearer drawn over the farther in a side view; highlighted ones outlined in red; belts and power
 * lines as lines; nodes, crash sites and collectibles as markers (filled when free, hollow when
 * taken); a scale bar in round metres, and a north marker or which way the view looks. The same
 * scene always draws the same SVG.
 */

export type MapView = 'top' | 'side-north' | 'side-south' | 'side-east' | 'side-west';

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

/** How a view maps the world to the picture: across (left to right) and its depth (nearer is larger). */
function axes(view: MapView): {
  across: (p: { x: number; y: number }) => number;
  depth: (p: { x: number; y: number }) => number;
} {
  switch (view) {
    case 'side-south':
      return { across: (p) => p.x, depth: (p) => -p.y };
    case 'side-north':
      return { across: (p) => -p.x, depth: (p) => p.y };
    case 'side-east':
      return { across: (p) => -p.y, depth: (p) => p.x };
    case 'side-west':
      return { across: (p) => p.y, depth: (p) => -p.x };
    default:
      return { across: (p) => p.x, depth: (p) => p.y };
  }
}

const looking: Record<Exclude<MapView, 'top'>, string> = {
  'side-north': 'seen from the north',
  'side-south': 'seen from the south',
  'side-east': 'seen from the east',
  'side-west': 'seen from the west',
};

export function renderMapSvg(
  scene: MapScene,
  options: { width?: number; title?: string; view?: MapView } = {},
): string {
  const view = options.view ?? 'top';
  if (view !== 'top') return renderSide(scene, view, options);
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

/** A scene from one side: across the view and up, the farthest drawn first. */
function renderSide(
  scene: MapScene,
  view: Exclude<MapView, 'top'>,
  options: { width?: number; title?: string },
): string {
  const width = options.width ?? 1200;
  const margin = 40;
  const { across, depth } = axes(view);
  const corners = (a: MapScene['area']) => [
    { x: a.minX, y: a.minY },
    { x: a.maxX, y: a.maxY },
  ];
  const span = corners(scene.area).map(across);
  const left = Math.min(...span);
  const right = Math.max(...span);
  const built = scene.items.filter((i) => i.state === undefined);
  const bottom = built.length > 0 ? Math.min(...built.map((i) => i.z)) : 0;
  const topZ = built.length > 0 ? Math.max(...built.map((i) => i.top)) : 1000;
  const scale = (width - 2 * margin) / Math.max(right - left, 100);
  const height = Math.round(Math.max(topZ - bottom, 100) * scale + 2 * margin + 30);
  const u = (a: number): number => margin + (a - left) * scale;
  const v = (z: number): number => height - margin - (z - bottom) * scale;
  const parts: string[] = [`<rect width="${String(width)}" height="${String(height)}" fill="#f7fafc"/>`];
  const sorted = [...built].sort(
    (a, b) =>
      depth({ x: (a.area.minX + a.area.maxX) / 2, y: (a.area.minY + a.area.maxY) / 2 }) -
        depth({ x: (b.area.minX + b.area.maxX) / 2, y: (b.area.minY + b.area.maxY) / 2 }) ||
      a.id.localeCompare(b.id),
  );
  for (const item of sorted) {
    const xs = corners(item.area).map(across);
    const x = u(Math.min(...xs));
    const w = Math.max((Math.max(...xs) - Math.min(...xs)) * scale, 1);
    const y = v(item.top);
    const h = Math.max((item.top - item.z) * scale, 1);
    parts.push(
      `<rect x="${fixed(x)}" y="${fixed(y)}" width="${fixed(w)}" height="${fixed(h)}" fill="${fills[item.category]}" fill-opacity="0.85" stroke="${item.highlight ? '#e53e3e' : '#2d3748'}" stroke-width="${item.highlight ? '2' : '0.3'}"/>`,
    );
  }
  for (const line of scene.lines) {
    if (line.points.length < 2) continue;
    const points = line.points.map((p) => `${fixed(u(across(p)))},${fixed(v(p.z))}`).join(' ');
    parts.push(
      `<polyline points="${points}" fill="none" stroke="${fills[line.category]}" stroke-width="1.2"/>`,
    );
  }
  const barMetres = roundMetres((width - 2 * margin) / 4 / scale / 100);
  const barPx = barMetres * 100 * scale;
  const y0 = height - 14;
  parts.push(
    `<line x1="${String(margin)}" y1="${String(y0)}" x2="${fixed(margin + barPx)}" y2="${String(y0)}" stroke="#1a202c" stroke-width="2"/>`,
    `<text x="${fixed(margin + barPx + 6)}" y="${String(y0 + 4)}" font-size="12" fill="#1a202c">${String(barMetres)} m</text>`,
    `<text x="${String(width - margin)}" y="26" font-size="12" text-anchor="end" fill="#1a202c">${looking[view]}</text>`,
  );
  if (options.title !== undefined)
    parts.push(
      `<text x="${String(margin)}" y="26" font-size="16" fill="#1a202c">${escape(options.title)}</text>`,
    );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${String(width)}" height="${String(height)}" font-family="sans-serif">${parts.join('')}</svg>`;
}
