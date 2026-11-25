import { z } from 'zod';
import type { RawSave } from '../save/parse.js';
import type { SaveRef } from '../save/saves.js';
import type { ToolContext } from './context.js';

/** The optional `save` argument every save-reading tool accepts. */
export const saveArg = z
  .string()
  .optional()
  .describe(
    'A save name, a session name, or "latest". A session or "latest" follows the newest save; a save name stays on that save. Omit to use the save last chosen.',
  );

/** Resolves the `save` argument: choosing when given, otherwise the current choice. */
export function resolveSave(ctx: ToolContext, save: string | undefined): SaveRef {
  return save === undefined ? ctx.saves.current() : ctx.saves.choose(save);
}

/** Resolves and parses the save a tool should answer from. */
export async function loadSave(
  ctx: ToolContext,
  save: string | undefined,
): Promise<{ ref: SaveRef; save: RawSave }> {
  return ctx.saves.load(resolveSave(ctx, save));
}
