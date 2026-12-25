/** How the user wants words used in everything the shop writes (plan-2.1.md K200): some never, some always one way. Pure. */
export type Wording = { shun: string[]; terms: { from: string; to: string }[] };
export const WORDS_MOST = 40;
export const WORD_CHARS = 40;
const word = (v: unknown): string => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, WORD_CHARS).join('') : '');

export function readWording(v: unknown): Wording {
  const w = (v && typeof v === 'object' ? v : {}) as { shun?: unknown; terms?: unknown };
  const shun = [...new Set((Array.isArray(w.shun) ? w.shun : []).map(word).filter(Boolean))].slice(0, WORDS_MOST);
  const seen = new Set<string>();
  const terms = (Array.isArray(w.terms) ? w.terms : []).flatMap((t) => {
    const pair = { from: word(t?.from), to: word(t?.to) };
    if (!pair.from || !pair.to || seen.has(pair.from)) return [];
    seen.add(pair.from);
    return [pair];
  }).slice(0, WORDS_MOST);
  return { shun, terms };
}

/** The two boxes as typed: a word to a line, and "this = that" to a line. */
export const wordingOf = (shun: string, terms: string): Wording => readWording({
  shun: shun.split(/[\n,，、]/), terms: terms.split('\n').map((l) => { const at = l.search(/[=＝]/); return at < 0 ? {} : { from: l.slice(0, at), to: l.slice(at + 1) }; }),
});
export const termsText = (w: Wording): string => w.terms.map((t) => `${t.from} = ${t.to}`).join('\n');

/** What the staff are told; nothing when nothing is written down. */
export const wordingNotes = (w: Wording): string[] => [
  ...(w.shun.length ? [`- Words the user does not want in anything written for them: ${w.shun.map((s) => `"${s}"`).join(', ')}. Say it another way, unless it is in a quotation or a name.`] : []),
  ...(w.terms.length ? [`- Always write these the user's way: ${w.terms.map((t) => `"${t.from}" as "${t.to}"`).join('; ')}.`] : []),
];

/** Which of the words are in a text all the same, and how often. A word in Latin letters counts only as a whole word. */
export function shunnedIn(text: string, shun: readonly string[]): { word: string; n: number }[] {
  const low = text.toLowerCase();
  return shun.flatMap((w) => {
    const safe = w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const n = [...low.matchAll(new RegExp(/^[\x20-\x7e]+$/.test(w) ? `(?<![a-z0-9])${safe}(?![a-z0-9])` : safe, 'g'))].length;
    return n ? [{ word: w, n }] : [];
  });
}
