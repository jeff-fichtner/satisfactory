import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { renderPng } from '../build/preview.js';
import { renderMapSvg, type MapView } from '../map/render.js';
import { buildScene, mapCategories, type MapCategory, type MapRequest } from '../map/scene.js';
import type { ToolContext } from './context.js';
import { fail, ok, okWithImages } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const options = {
  save: saveArg,
  region: z
    .union([
      z.object({ centre: z.object({ x: z.number(), y: z.number() }), size: z.number().positive() }),
      z.object({ around: z.string(), size: z.number().positive() }),
    ])
    .optional()
    .describe('A centre (metres) and size in metres, or the area round a building (object name).'),
  heightRange: z.object({ min: z.number(), max: z.number() }).optional().describe('Metres.'),
  floor: z.number().int().min(1).optional().describe('A floor by number, lowest first.'),
  categories: z.array(z.enum(mapCategories as [MapCategory, ...MapCategory[]])).optional(),
  highlight: z
    .object({ type: z.string().optional(), recipe: z.string().optional(), item: z.string().optional() })
    .optional(),
};

const round = (n: number): number => Math.round(n * 10) / 10;

export function registerMapTools(server: McpServer, ctx: ToolContext): void {
  const sceneFor = async (args: MapRequest & { save?: string | undefined }) => {
    const loaded = await loadSave(ctx, args.save);
    const world = ctx.world.has(loaded.ref.buildVersion)
      ? ctx.world.forBuild(loaded.ref.buildVersion)
      : undefined;
    return { loaded, world, scene: buildScene(loaded.save, ctx.catalog, world, args) };
  };

  server.registerTool(
    'map_image',
    {
      title: 'Map image',
      description:
        'A map of a save, top-down with north up or seen from one side (north, south, east or west) so floors stack and lifts show between them, with a scale bar: buildings and foundations as footprints coloured by category, belts and power lines, and resource nodes, crash sites and collectibles marked (filled when free, hollow when taken). Can keep to a region, a height range or one floor, show only some categories, and outline in red the buildings of a type, running a recipe, or making an item. Also says which floors the save has.',
      inputSchema: {
        ...options,
        view: z
          .enum(['top', 'side-north', 'side-south', 'side-east', 'side-west'])
          .optional()
          .describe('Top-down (default), or seen from one side.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ view, ...args }) => {
      try {
        const { loaded, world, scene } = await sceneFor(args);
        const chosen: MapView = view ?? 'top';
        const png = renderPng(renderMapSvg(scene, { title: loaded.ref.saveName, view: chosen }));
        const span = {
          x: round((scene.area.maxX - scene.area.minX) / 100),
          y: round((scene.area.maxY - scene.area.minY) / 100),
        };
        return okWithImages(
          `${String(scene.items.length)} things and ${String(scene.lines.length)} belts and wires over ${String(span.x)} by ${String(span.y)} m.${world === undefined ? ' No world data for this build: footprints are approximate and nodes are not shown.' : ''}`,
          {
            span,
            floors: scene.floors.map((f) => round(f / 100)),
            highlighted: scene.items.filter((i) => i.highlight).length,
          },
          loaded.ref,
          [png],
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'map_data',
    {
      title: 'Map data',
      description:
        'The positions behind a map, in metres: each building, foundation and marker with its category, footprint, height and whether it is highlighted (up to 2000, nearest the middle first), and the floors. Takes the same options as map_image.',
      inputSchema: options,
      annotations: { readOnlyHint: true },
    },
    async (args) => {
      try {
        const { loaded, scene } = await sceneFor(args);
        const mx = (scene.area.minX + scene.area.maxX) / 2;
        const my = (scene.area.minY + scene.area.maxY) / 2;
        const items = [...scene.items]
          .sort(
            (a, b) =>
              Math.hypot((a.area.minX + a.area.maxX) / 2 - mx, (a.area.minY + a.area.maxY) / 2 - my) -
              Math.hypot((b.area.minX + b.area.maxX) / 2 - mx, (b.area.minY + b.area.maxY) / 2 - my),
          )
          .slice(0, 2000)
          .map((i) => ({
            id: i.id.slice(i.id.lastIndexOf('.') + 1),
            type: ctx.catalog.displayName(i.className),
            category: i.category,
            from: { x: round(i.area.minX / 100), y: round(i.area.minY / 100) },
            to: { x: round(i.area.maxX / 100), y: round(i.area.maxY / 100) },
            z: round(i.z / 100),
            ...(i.highlight ? { highlight: true } : {}),
            ...(i.state === undefined ? {} : { state: i.state }),
          }));
        return ok(
          `${String(scene.items.length)} things on the map${scene.items.length > items.length ? `, ${String(items.length)} listed` : ''}.`,
          { floors: scene.floors.map((f) => round(f / 100)), items },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
