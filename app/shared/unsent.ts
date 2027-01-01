/**
 * What somebody wrote to have changed in a work and has not got in yet (D47): typed on the card it was handed over on and left there, or handed in when the
 * shop could not begin. Kept while the shop is open, a line for each work, so that nothing has to be written twice. Pure.
 */
const words = new Map<string, string>();

export const unsent = (id: string): string => words.get(id) ?? '';
/** As it is typed; nothing left of it, nothing kept. */
export function keepUnsent(id: string, text: string) {
  if (text.trim()) words.set(id, text); else words.delete(id);
}
/** Handed in: gone from here, unless it comes back. */
export const handedIn = (id: string) => { words.delete(id); };
/** What became of a change that was handed in. A round that never began left no recording, and its words come back, unless something newer has been written since. True when they did. */
export function cameBack(id: string, text: string, r: { ok: boolean; recordingPath: string; error?: string }): boolean {
  if (r.ok || r.recordingPath || r.error === 'gone') return false;
  if (!words.has(id)) words.set(id, text);
  return true;
}
