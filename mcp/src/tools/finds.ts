import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { resolvePoint } from '../build/layout.js';
import type { Vec3 } from '../build/props.js';
import { crashSiteStates } from '../save/crash-sites.js';
import { nearestCollectibles, nearestNodes } from '../save/finds.js';
import type { RawSave } from '../save/parse.js';
import { couponShop, sinkOptions, sinkStanding } from '../save/sink.js';
import type { World } from '../world/world.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const offset = z.object({
  x: z.number().describe('Metres east (negative: west).'),
  y: z.number().describe('Metres south (negative: north).'),
  z: z.number().optional().describe('Metres up.'),
});

const near = z
  .union([offset, z.object({ near: z.string(), offset: offset.optional() })])
  .optional()
  .describe(
    'Where to measure from: the player (default), a resource node or building by object name with an offset, or a point in world space (metres, with z).',
  );

const limit = z.number().int().min(1).max(100).optional().describe('How many; default 10.');

const round = (n: number): number => Math.round(n * 10) / 10;
const short = (id: string): string => id.slice(id.lastIndexOf('.') + 1);
const metres = (p: Vec3): Vec3 => ({ x: round(p.x / 100), y: round(p.y / 100), z: round(p.z / 100) });

function from(point: z.infer<typeof near>, raw: RawSave, world: World): Vec3 {
  const at = resolvePoint(point ?? { near: 'player' }, raw, world);
  if (typeof at === 'string') throw new Error(at);
  return at.position;
}

export function registerFindTools(server: McpServer, ctx: ToolContext): void {
  const name = (c: string): string => ctx.catalog.displayName(c);
  const itemOf = (asked: string): string => {
    const wanted = asked.toLowerCase();
    const item = [...ctx.catalog.items.values()].find(
      (i) => i.className.toLowerCase() === wanted || i.displayName.toLowerCase() === wanted,
    );
    if (item === undefined) throw new Error(`"${asked}" is not an item in the game data.`);
    return item.className;
  };

  server.registerTool(
    'crash_sites',
    {
      title: 'Crash sites',
      description:
        'The crash sites nearest a point that the save has not looted: distance, whether there is a hard drive, what opening the pod needs (power, items, nothing, or unknown), and the loot of each source (the pod, its debris and wreckage): the exact items where the save holds the roll, otherwise every bundle with its chance. Opened and looted sites too when asked.',
      inputSchema: {
        save: saveArg,
        near,
        limit,
        includeLooted: z.boolean().optional().describe('Include sites whose hard drive is taken.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, near: point, limit: count, includeLooted }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const sites = crashSiteStates(loaded.save, world, {
          from: from(point, loaded.save, world),
          limit: count,
          includeOpened: includeLooted,
        });
        const amounts = (items: { item: string; amount: number }[]) =>
          items.map((i) => ({ item: name(i.item), amount: i.amount }));
        const data = sites.map((s) => ({
          site: short(s.id),
          distance: round(s.distance),
          position: metres(s.position),
          hardDrive: s.hardDrive,
          opened: s.opened,
          looted: s.looted,
          needs:
            s.requirement.kind === 'power'
              ? { power: s.requirement.powerMW }
              : s.requirement.kind === 'items'
                ? { items: amounts(s.requirement.items ?? []) }
                : s.requirement.kind,
          loot: s.loot.map((l) => ({
            source: short(l.source),
            ...(l.taken ? { taken: true } : {}),
            ...(l.unknown === true ? { unknown: true } : {}),
            ...(l.items === undefined ? {} : { items: amounts(l.items) }),
            ...(l.bundles === undefined
              ? {}
              : {
                  bundles: l.bundles.map((b) => ({ chance: round(b.chance * 100), items: amounts(b.items) })),
                }),
          })),
        }));
        const first = data[0];
        return ok(
          first === undefined
            ? 'No crash sites left to loot.'
            : `${String(data.length)} crash sites, nearest ${first.site} at ${String(first.distance)} m.`,
          { sites: data },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'sink_advice',
    {
      title: 'Sink advice',
      description:
        'The AWESOME Sink: points (standard and DNA), coupons earned, coupons ready to print and coupons held; and what to sink for the most points: what the player holds, and the rolled loot at the nearest unopened crash sites, ranked by points.',
      inputSchema: {
        save: saveArg,
        near,
        limit,
        sites: z
          .number()
          .int()
          .min(0)
          .max(20)
          .optional()
          .describe('Nearest unopened crash sites to count; default 5.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, near: point, limit: count, sites }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const standing = sinkStanding(loaded.save, ctx.catalog);
        const options = sinkOptions(loaded.save, ctx.catalog, world, {
          from: from(point, loaded.save, world),
          limit: count,
          sites,
        }).map((o) => ({
          item: name(o.item),
          amount: o.amount,
          pointsEach: o.pointsEach,
          points: o.points,
          from:
            o.from === 'held'
              ? 'held'
              : `crash site ${short(o.from.crashSite)} (${String(round(o.from.distance))} m)`,
        }));
        return ok(
          `${String(standing.points)} points, ${String(standing.coupons.ready)} coupons ready and ${String(standing.coupons.held)} held.`,
          { standing, options },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'coupon_shop',
    {
      title: 'Coupon shop',
      description:
        'The AWESOME Shop: every item with its price in coupons, cheapest first, marked bought, and whether the coupons given (default: those ready and held) cover it.',
      inputSchema: {
        save: saveArg,
        coupons: z
          .number()
          .int()
          .min(0)
          .optional()
          .describe('Coupons to spend; default those ready and held.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, coupons }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const standing = sinkStanding(loaded.save, ctx.catalog);
        const budget = coupons ?? standing.coupons.ready + standing.coupons.held;
        const shop = couponShop(loaded.save, ctx.catalog).map((s) => ({
          ...s,
          affordable: !s.bought && s.coupons <= budget,
        }));
        return ok(
          `${String(shop.filter((s) => s.affordable).length)} of ${String(shop.length)} shop items within ${String(budget)} coupons.`,
          { coupons: budget, shop },
          loaded.ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'nearest_nodes',
    {
      title: 'Nearest nodes',
      description:
        'The resource nodes nearest a point that no extractor stands on (tapped ones too when asked), with resource, purity and distance.',
      inputSchema: {
        save: saveArg,
        resource: z.string().optional().describe('An ore or other resource, by class or display name.'),
        purity: z.enum(['impure', 'normal', 'pure']).optional(),
        near,
        limit,
        includeTapped: z.boolean().optional(),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, resource, purity, near: point, limit: count, includeTapped }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const nodes = nearestNodes(loaded.save, ctx.catalog, world, {
          from: from(point, loaded.save, world),
          resource: resource === undefined ? undefined : itemOf(resource),
          purity,
          tapped: includeTapped,
          limit: count,
        }).map((n) => ({
          node: short(n.id),
          resource: name(n.resource),
          purity: n.purity,
          tapped: n.tapped,
          distance: round(n.distance),
          position: metres(n.position),
        }));
        return ok(`${String(nodes.length)} nodes.`, { nodes }, loaded.ref);
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'nearest_collectibles',
    {
      title: 'Nearest collectibles',
      description:
        'The somersloops, Mercer spheres and power slugs nearest a point that the save has not collected, with distance.',
      inputSchema: {
        save: saveArg,
        kind: z
          .enum(['somersloop', 'mercer sphere', 'power slug blue', 'power slug yellow', 'power slug purple'])
          .optional(),
        near,
        limit,
      },
      annotations: { readOnlyHint: true },
    },
    async ({ save, kind, near: point, limit: count }) => {
      try {
        const loaded = await loadSave(ctx, save);
        const world = ctx.world.forBuild(loaded.ref.buildVersion);
        const found = nearestCollectibles(loaded.save, world, {
          from: from(point, loaded.save, world),
          kind,
          limit: count,
        }).map((c) => ({
          id: short(c.id),
          kind: c.kind,
          distance: round(c.distance),
          position: metres(c.position),
        }));
        return ok(`${String(found.length)} uncollected.`, { collectibles: found }, loaded.ref);
      } catch (error) {
        return fail(error);
      }
    },
  );
}
