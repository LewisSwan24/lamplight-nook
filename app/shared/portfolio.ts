/**
 * Several works bound into one book (plan-2.1.md K13): a title, a word at the front, and the works in an order of the
 * user's own with a few words each. Kept on the desk as it was last put together, and saved as one web page
 * (main/portfolio.ts). Pure.
 */
export type Portfolio = { title: string; by: string; intro: string; works: { id: string; words: string }[] };
export const PORTFOLIO_MAX = 40;
export const PORTFOLIO_TITLE = 60;
export const PORTFOLIO_WORDS = 400;

const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.replace(/\r\n?/g, '\n').trim()].slice(0, max).join('') : '');

export function readPortfolio(v: unknown): Portfolio | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const p = v as Record<string, unknown>;
  const seen = new Set<string>();
  const works = (Array.isArray(p.works) ? p.works : []).flatMap((w): Portfolio['works'] => {
    if (typeof w?.id !== 'string' || !/^c\d+$/.test(w.id) || seen.has(w.id)) return [];
    seen.add(w.id);
    return [{ id: w.id, words: text(w.words, PORTFOLIO_WORDS) }];
  }).slice(0, PORTFOLIO_MAX);
  return { title: text(p.title, PORTFOLIO_TITLE), by: text(p.by, PORTFOLIO_TITLE), intro: text(p.intro, PORTFOLIO_WORDS), works };
}
