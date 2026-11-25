import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import type { ToolContext } from './context.js';
import { fail, ok } from './respond.js';

export function registerSaveTools(server: McpServer, ctx: ToolContext): void {
  server.registerTool(
    'list_saves',
    {
      title: 'List saves',
      description:
        'Lists Satisfactory saves across the configured save folders, newest first, with session, save name, save time and game version. Files that cannot be read are listed with the reason.',
      inputSchema: { session: z.string().optional().describe('Only saves of this session.') },
      annotations: { readOnlyHint: true },
    },
    ({ session }) => {
      try {
        const { saves, unreadable } = ctx.saves.list(session);
        const sessions = [...new Set(saves.map((s) => s.session))];
        return ok(`${saves.length} saves in ${sessions.length} sessions; ${unreadable.length} unreadable.`, {
          saves: saves.map((s) => ({
            session: s.session,
            saveName: s.saveName,
            saveTime: s.saveTime.toISOString(),
            saveVersion: s.saveVersion,
            buildVersion: s.buildVersion,
            playHours: Math.round((s.playSeconds / 3600) * 10) / 10,
          })),
          unreadable: unreadable.map((u) => ({ fileName: u.fileName, reason: u.reason })),
        });
      } catch (error) {
        return fail(error);
      }
    },
  );

  server.registerTool(
    'choose_save',
    {
      title: 'Choose save',
      description:
        'Chooses what later answers come from: a save name stays on that save; a session name, or "latest", follows that session\'s newest save as the game keeps saving.',
      inputSchema: { save: z.string().describe('A save name, a session name, or "latest".') },
      annotations: { readOnlyHint: true },
    },
    ({ save }) => {
      try {
        const ref = ctx.saves.choose(save);
        return ok(
          ref.followMode === 'session'
            ? `Following session "${ref.session}"; newest save is "${ref.saveName}".`
            : `Staying on save "${ref.saveName}".`,
          {},
          ref,
        );
      } catch (error) {
        return fail(error);
      }
    },
  );
}
