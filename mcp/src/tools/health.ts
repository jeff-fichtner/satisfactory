import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { beltLines } from '../save/logistics.js';
import { pipeRuns } from '../save/pipes.js';
import { powerGrids } from '../save/power.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const round = (n: number): number => Math.round(n * 10) / 10;
const short = (id: string): string => id.slice(id.lastIndexOf('.') + 1);

export function registerHealthTools(server: McpServer, ctx: ToolContext): void {
  const name = (c: string): string => ctx.catalog.displayName(c);

  server.registerTool(
    'power_grids',
    {
      title: 'Power grids',
      description:
        'Each power grid as the game runs it (circuits joined by switches that are on): its generators and what they supply at their clock speeds (a fuel generator with no fuel supplies nothing), what its machines draw at full clock, its batteries, its headroom before it trips, and whether a fuse has blown; worst first, with totals.',
      inputSchema: { save: saveArg },
      annotations: { readOnlyHint: true },
    },
    async ({ save }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const grids = powerGrids(loaded.save, ctx.catalog).map((g) => {
          const byType = new Map<string, { count: number; capacityMW: number; unfuelled: number }>();
          for (const gen of g.generators) {
            const entry = byType.get(gen.className) ?? { count: 0, capacityMW: 0, unfuelled: 0 };
            entry.count++;
            entry.capacityMW += gen.fuelled ? gen.capacityMW : 0;
            if (!gen.fuelled) entry.unfuelled++;
            byType.set(gen.className, entry);
          }
          return {
            grid: g.id,
            circuits: g.circuits,
            generators: [...byType].map(([c, e]) => ({
              type: name(c),
              ...e,
              capacityMW: round(e.capacityMW),
            })),
            capacityMW: round(g.capacityMW),
            consumptionMW: round(g.consumptionMW),
            headroomMW: round(g.headroomMW),
            consumers: g.consumers,
            batteries: {
              ...g.batteries,
              capacityMWh: round(g.batteries.capacityMWh),
              chargeMWh: round(g.batteries.chargeMWh),
            },
            tripped: g.tripped,
            uncounted: g.uncounted.map(short),
          };
        });
        const totals = {
          capacityMW: round(grids.reduce((s, g) => s + g.capacityMW, 0)),
          consumptionMW: round(grids.reduce((s, g) => s + g.consumptionMW, 0)),
        };
        const short_ = grids.filter((g) => g.headroomMW < 0).length;
        return ok(
          `${String(grids.length)} grids; ${String(short_)} would draw more at full clock than they supply.`,
          { grids, totals },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'bottlenecks',
    {
      title: 'Bottlenecks',
      description:
        "Belts that would carry more than they can: each run of belts and lifts from one building to the next whose planned flow (machines' solid output at their clock speeds, extractors at their node's purity, splitters shared evenly, mergers and storage passed on) is more than its slowest belt or lift carries, with that capacity, the flow, where it runs from and to, and its place. Also how many runs have an unknown flow (fed by a loop, by storage with nothing coming in, or by an extractor on a node the world data lacks). And pipes: each run of pipe whose flow, routed through its network so the most loaded pipe is as low as possible, is still more than its slowest pipe carries.",
      inputSchema: { save: saveArg },
      annotations: { readOnlyHint: true },
    },
    async ({ save }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const nodes = ctx.world.has(loaded.ref.buildVersion)
          ? ctx.world.forBuild(loaded.ref.buildVersion).nodeLookup
          : undefined;
        const lines = beltLines(loaded.save, ctx.catalog, nodes);
        const describe = (b: { building: string; port: string } | null) => {
          if (b === null) return null;
          const object = loaded.save.byInstance(b.building);
          const className =
            object === undefined ? '' : object.typePath.slice(object.typePath.lastIndexOf('.') + 1);
          return `${name(className)} ${short(b.building)}`;
        };
        const overloaded = lines
          .filter((l) => l.overloaded)
          .sort((a, b) => (b.flowPerMin ?? 0) / b.capacityPerMin - (a.flowPerMin ?? 0) / a.capacityPerMin)
          .map((l) => {
            const slowest = loaded.save.byInstance(l.slowest);
            return {
              belt: short(l.id),
              slowest:
                slowest === undefined
                  ? short(l.slowest)
                  : name(slowest.typePath.slice(slowest.typePath.lastIndexOf('.') + 1)),
              capacityPerMin: l.capacityPerMin,
              flowPerMin: round(l.flowPerMin ?? 0),
              from: describe(l.from),
              to: describe(l.to),
              position: {
                x: round(l.position.x / 100),
                y: round(l.position.y / 100),
                z: round(l.position.z / 100),
              },
            };
          });
        const unknown = lines.filter((l) => l.flowPerMin === null).length;
        const pipes = await pipeRuns(loaded.save, ctx.catalog, nodes);
        const overloadedPipes = pipes
          .filter((p) => p.overloaded)
          .sort((a, b) => (b.flowPerMin ?? 0) / b.capacityPerMin - (a.flowPerMin ?? 0) / a.capacityPerMin)
          .map((p) => ({
            pipe: short(p.id),
            capacityPerMin: p.capacityPerMin,
            flowPerMin: round(p.flowPerMin ?? 0),
            position: {
              x: round(p.position.x / 100),
              y: round(p.position.y / 100),
              z: round(p.position.z / 100),
            },
          }));
        return ok(
          `${String(overloaded.length)} of ${String(lines.length)} belt runs and ${String(overloadedPipes.length)} of ${String(pipes.length)} pipe runs would carry more than they can; ${String(unknown)} belt runs have an unknown flow.${nodes === undefined ? ' No world data for this build, so extractors on nodes feed unknown flows.' : ''}`,
          { runs: lines.length, unknown, overloaded, pipeRuns: pipes.length, overloadedPipes },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
