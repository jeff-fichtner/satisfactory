import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { trainRoutes } from '../save/transport.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const round = (n: number): number => Math.round(n * 10) / 10;

export function registerTransportTools(server: McpServer, ctx: ToolContext): void {
  const name = (c: string): string => ctx.catalog.displayName(c);

  server.registerTool(
    'transport_routes',
    {
      title: 'Transport routes',
      description:
        "Each train's route: its timetable stops in order by station name, what its freight platforms load and unload there, its locomotives and wagons and what the wagons hold now, whether it drives itself, and a rate a minute for each item loaded along the route (what the belts into its loading platforms carry, otherwise the platforms' own smoothed loading rate, otherwise unknown). Trucks and drones are not read yet.",
      inputSchema: { save: saveArg },
      annotations: { readOnlyHint: true },
    },
    async ({ save }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const nodes = ctx.world.has(loaded.ref.buildVersion)
          ? ctx.world.forBuild(loaded.ref.buildVersion).nodeLookup
          : undefined;
        const routes = trainRoutes(loaded.save, ctx.catalog, nodes).map((r) => ({
          train: r.id.slice(r.id.lastIndexOf('.') + 1),
          stops: r.stops.map((s) => ({ ...s, loads: s.loads.map(name), unloads: s.unloads.map(name) })),
          vehicles: r.vehicles,
          cargo: r.cargo.map((c) => ({ item: name(c.item), amount: c.amount })),
          selfDriving: r.selfDriving,
          ratePerMin: r.ratePerMin.map((x) => ({
            item: name(x.item),
            rate: x.rate === null ? 'unknown' : round(x.rate),
          })),
        }));
        return ok(
          routes.length === 0
            ? 'No trains in this save.'
            : `${String(routes.length)} trains: ${routes.map((r) => r.stops.map((s) => s.station).join(' → ')).join('; ')}.`,
          { trains: routes },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
