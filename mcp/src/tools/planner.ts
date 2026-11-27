import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { unlocksOf } from '../build/unlocks.js';
import { planProductionLp } from '../planner/planner.js';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';
import { loadSave, saveArg } from './save-arg.js';

const round = (n: number, places = 3): number => Math.round(n * 10 ** places) / 10 ** places;

export function registerPlannerTools(server: McpServer, ctx: ToolContext): void {
  const name = (c: string): string => ctx.catalog.displayName(c);
  const find = <T extends { className: string; displayName: string }>(
    list: Iterable<T>,
    asked: string,
    kind: string,
  ): string => {
    const wanted = asked.toLowerCase();
    const hit = [...list].find(
      (i) => i.className.toLowerCase() === wanted || i.displayName.toLowerCase() === wanted,
    );
    if (hit === undefined) throw new Error(`"${asked}" is not ${kind} in the game data.`);
    return hit.className;
  };

  server.registerTool(
    'plan_production',
    {
      title: 'Plan production',
      description:
        "Plans how to make one or more items at rates (or quantities over a time), from the game's recipes alone: each recipe used with its machines and the clock speed they run at, the raw resources a minute, what is made beyond the targets, and the power drawn. Recipes are chosen as a whole (shared parts made once) to use the fewest raw resources by default, or the fewest machines or least power. Uses every machine recipe in the game data, alternates included, unless limited to what a save has unlocked; recipes can be required or avoided. A target nothing allowed can make names what would unlock it.",
      inputSchema: {
        targets: z
          .array(
            z.object({
              item: z.string().describe('An item, by class or display name.'),
              ratePerMin: z.number().positive().optional(),
              quantity: z.number().positive().optional(),
              minutes: z.number().positive().optional(),
            }),
          )
          .min(1)
          .max(50),
        goal: z
          .enum(['raw', 'machines', 'power'])
          .optional()
          .describe('What to minimise; default raw resources.'),
        unlockedIn: saveArg.describe('Limit recipes to what this save has unlocked; default every recipe.'),
        use: z.array(z.string()).max(50).optional().describe('Recipes to use for what they make.'),
        avoid: z.array(z.string()).max(50).optional().describe('Recipes to leave out.'),
      },
      annotations: { readOnlyHint: true },
    },
    async ({ targets, goal, unlockedIn, use, avoid }) => {
      try {
        const loaded = unlockedIn === undefined ? undefined : await loadSave(ctx, unlockedIn);
        const plan = await planProductionLp(ctx.catalog, {
          targets: targets.map((t) => ({ ...t, item: find(ctx.catalog.items.values(), t.item, 'an item') })),
          goal,
          unlocks: loaded === undefined ? undefined : unlocksOf(loaded.save, ctx.catalog),
          use: use?.map((r) => find(ctx.catalog.recipes.values(), r, 'a recipe')),
          avoid: avoid?.map((r) => find(ctx.catalog.recipes.values(), r, 'a recipe')),
        });
        const data = {
          recipeSet:
            loaded === undefined
              ? 'every recipe in the game data'
              : `what ${loaded.ref.saveName} has unlocked`,
          recipes: plan.recipes.map((r) => ({
            recipe: name(r.recipe),
            machine: name(r.machine),
            machines: r.machines,
            clockPercent: round(r.clockSpeed * 100, 2),
            powerMW: round(r.powerMW, 2),
          })),
          rawPerMin: plan.raw.map((r) => ({ item: name(r.item), amount: round(r.amount) })),
          surplusPerMin: plan.surplus.map((r) => ({ item: name(r.item), amount: round(r.amount) })),
          powerMW: round(plan.powerMW, 2),
          blocked: plan.blocked.map((b) => ({ item: name(b.item), unlockedBy: b.unlockedBy.map(name) })),
        };
        const summary =
          plan.blocked.length > 0
            ? `Cannot make ${data.blocked.map((b) => `${b.item} (unlocked by ${b.unlockedBy.join(' or ') || 'nothing'})`).join(', ')}.`
            : `${String(plan.recipes.reduce((s, r) => s + r.machines, 0))} machines, ${String(data.powerMW)} MW, using ${data.recipeSet}.`;
        return loaded === undefined ? ok(summary, data) : ok(summary, data, loaded.ref);
      } catch (error) {
        return fail(error);
      }
    },
  );
}
