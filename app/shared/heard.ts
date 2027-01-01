/** Words of a line that are known, taken out one after the other (D34): what is left over is what was not understood, and then nobody guesses. Pure. */
export type Heard = { left: string };
const latin = (s: string) => /^[a-z]/i.test(s);
const escaped = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** The names that stand in it, the longest first, each taken out: "维生素D" is not "维生素". An English one ends where the word does. */
export function namesIn(h: Heard, names: readonly string[]): string[] {
  const found: string[] = [];
  for (const name of [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length)) {
    const re = new RegExp(latin(name) ? `(?<![a-z])${escaped(name)}(?![a-z])` : escaped(name), 'i');
    if (!re.test(h.left)) continue;
    h.left = h.left.replace(re, '\u0001');
    found.push(name);
  }
  return found;
}
export function takeOut(h: Heard, words: RegExp): boolean { const next = h.left.replace(words, '\u0001'); const had = next !== h.left; h.left = next; return had; }
/** Two names told as a pair, "妈妈和爸爸", "mum and dad"; in "妈妈吃了爸爸的药" they are not. */
export const pairedIn = (line: string, names: readonly string[]): boolean => { const one = `(?:${names.map(escaped).join('|')})`; return new RegExp(`${one}(?:\\s*(?:和|跟|、|,|，|&|\\band\\b|)\\s*${one}){${names.length - 1}}`, 'i').test(line); };
/** What nobody understood, or nothing. */
export const unheard = (h: Heard): string => h.left.replace(/[\u0001\s,，。.!！?？:：、'’~～]+/g, ' ').trim();
/** The one name a piece of a word can only be: "妈" where there is one "妈妈". */
export const partOf = (piece: string, names: readonly string[]): string | null => { const low = piece.toLowerCase(); const all = [...new Set(names)].filter((n) => n.toLowerCase().includes(low)); return low.length >= (latin(low) ? 3 : 1) && all.length === 1 ? all[0] : null; };

const PARTS: [RegExp, (at: string) => boolean][] = [
  [/今早|早上|早晨|上午|\b(?:this |in the )?morning(?:'s)?\b/i, (at) => at < '12:00'], [/中午|\b(?:at )?noon\b|\blunchtime\b/i, (at) => at >= '11:00' && at < '14:30'],
  [/下午|\b(?:this |in the )?afternoon(?:'s)?\b/i, (at) => at >= '12:00' && at < '18:00'], [/今晚|晚上|睡前|傍晚|\b(?:this |in the )?evening(?:'s)?\b|\btonight(?:'s)?\b/i, (at) => at >= '17:00'],
];
/** Which part of the day it speaks of; every hour where it says none. */
export function partIn(h: Heard): ((at: string) => boolean) | null { const p = PARTS.find(([re]) => re.test(h.left)); if (p) takeOut(h, p[0]); return p ? p[1] : null; }
