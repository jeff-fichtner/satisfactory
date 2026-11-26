import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import type { SaveRef } from '../save/saves.js';

/** The save an answer came from, as shown to Claude. */
export interface SaveLabel {
  session: string;
  saveName: string;
  saveTime: string;
  followMode: SaveRef['followMode'];
}

export function saveLabel(ref: SaveRef): SaveLabel {
  return {
    session: ref.session,
    saveName: ref.saveName,
    saveTime: ref.saveTime.toISOString(),
    followMode: ref.followMode,
  };
}

/**
 * A successful answer: a short summary for Claude to read first, then the data as JSON.
 * Answers that read a save carry which save they came from.
 */
export function ok(summary: string, data: Record<string, unknown>, ref?: SaveRef): CallToolResult {
  const structured = ref === undefined ? data : { save: saveLabel(ref), ...data };
  const header =
    ref === undefined
      ? ''
      : `From save "${ref.saveName}" (${ref.session}, ${ref.saveTime.toISOString()}, ${ref.followMode === 'session' ? 'following newest' : 'pinned'}).\n`;
  return {
    content: [{ type: 'text', text: `${header}${summary}\n\n${JSON.stringify(structured)}` }],
    structuredContent: structured,
  };
}

/** A successful answer with pictures (PNG) after the summary and data. */
export function okWithImages(
  summary: string,
  data: Record<string, unknown>,
  ref: SaveRef,
  images: Buffer[],
): CallToolResult {
  const answer = ok(summary, data, ref);
  return {
    ...answer,
    content: [
      ...answer.content,
      ...images.map((png) => ({
        type: 'image' as const,
        data: png.toString('base64'),
        mimeType: 'image/png',
      })),
    ],
  };
}

/** A failed call, with a message that names the cause. */
export function fail(error: unknown): CallToolResult {
  const message = error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: 'text', text: message }] };
}
