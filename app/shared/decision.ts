import type { DecisionRequest } from './types';

/** An answer in the user's own words when none of the options fits (plan-2.1.md K193): sent as a choice of this shape, for a question only. */
const OWN = 'own:';
export const OWN_CHARS = 500;
export const ownAnswer = (words: string): string => OWN + words.trim();
/** The words of such an answer; null for any other choice, or with nothing in it. */
export const ownWords = (choice: string): string | null => (choice.startsWith(OWN) ? [...choice.slice(OWN.length).trim()].slice(0, OWN_CHARS).join('') || null : null);

/**
 * Esc is not an answer the user picked: "not now" on permissions, and on questions "you decide",
 * which the notebook doesn't keep as the user's choice.
 */
export function escapeChoice(req: Pick<DecisionRequest, 'options' | 'defaultId'>): string {
  const ids = req.options.map((o) => o.id);
  return ids.includes('deny') ? 'deny' : ids.includes('delegate') ? 'delegate' : req.defaultId;
}
