/** What a work must have in it (plan-2.1.md K190): a line each on the slip, told to the staff as a list to check, and ticked off by the user on the result card. Pure. */
export const MUSTS = 10;
export const MUST_CHARS = 120;
export const cleanMusts = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((m): m is string => typeof m === 'string').map((m) => [...m.replace(/\s+/g, ' ').trim()].slice(0, MUST_CHARS).join('')).filter(Boolean))].slice(0, MUSTS);
/** The points in what was said about a finished work (plan-2.1.md K307): numbered or dotted ones, or else its lines. None when it is all one thing. */
export function pointsIn(ask: string): string[] {
  const lines = ask.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const mark = /^(?:\(?\d{1,2}[.\u3001)\uFF09](?!(?<=[.\uFF0E])\d)|[-*\u2022\u00B7])\s*/;
  const marked = lines.filter((l) => mark.test(l)).map((l) => l.replace(mark, ''));
  // A line that leads up to the rest is not a point of its own.
  const points = (marked.length > 1 ? marked : lines.filter((l) => !/[:\uFF1A]$/.test(l))).filter(Boolean);
  return points.length > 1 ? points.slice(0, 20).map((p) => [...p].slice(0, 200).join('')) : [];
}
export const mustsStep = (musts: readonly string[]): string[] => (musts.length ? [
  'The work must have each of these in it. Before finishing, check them one by one against the finished files, and fix what is missing:',
  ...musts.map((m, i) => `${i + 1}. ${m}`),
  'If one of them cannot be done, or would mean making something up, leave it out and say which one and why in your final reply.',
] : []);
