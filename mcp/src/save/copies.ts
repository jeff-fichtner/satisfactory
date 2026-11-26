/**
 * How the builder names the saves it writes: `<session>_ai_<n>.sav` on disk and `<session> AI <n>`
 * in the header, which is what the game's load menu shows. A copy keeps the save time of the save
 * it was built on, so the load menu lists it beside that save.
 */

/** The file name of the builder's copy number `n` of a session. */
export function copyFileName(session: string, n: number): string {
  return `${session}_ai_${String(n)}.sav`;
}

/** The save name (shown in the load menu) of the builder's copy number `n` of a session. */
export function copySaveName(session: string, n: number): string {
  return `${session} AI ${String(n)}`;
}

/** Whether a file name is one the builder gives its copies. */
export function isCopyFileName(fileName: string): boolean {
  return /_ai_\d+\.sav$/i.test(fileName);
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * The lowest copy number above every number a session's copies already use, counting both file
 * names and save names, so a new copy never shares either with an earlier one.
 */
export function nextCopyNumber(session: string, fileNames: string[], saveNames: string[]): number {
  const s = escape(session);
  const byFile = new RegExp(`^${s}_ai_(\\d+)\\.sav$`, 'i');
  const bySave = new RegExp(`^${s} AI (\\d+)$`, 'i');
  let highest = 0;
  for (const name of fileNames) highest = Math.max(highest, Number(byFile.exec(name)?.[1] ?? 0));
  for (const name of saveNames) highest = Math.max(highest, Number(bySave.exec(name)?.[1] ?? 0));
  return highest + 1;
}
