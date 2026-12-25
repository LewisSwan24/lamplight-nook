/** Lines of a work that are to stay as they are through every round of changes (plan-2.1.md K356), by the work's id. Pure. */
export type FixedLines = Record<string, string[]>;
export const [FIXED_MOST, FIXED_WORKS] = [20, 200];
const flat = (s: string) => s.replace(/[\s\u00A0]+/g, ' ').trim();
export const cleanFixed = (v: unknown): string[] => [...new Set((Array.isArray(v) ? v : []).filter((l): l is string => typeof l === 'string').map((l) => flat(l).slice(0, 1000)).filter(Boolean))].slice(0, FIXED_MOST);
export const readFixed = (v: unknown): FixedLines => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).slice(-FIXED_WORKS).flatMap(([id, l]) => { const lines = cleanFixed(l); return lines.length ? [[id.slice(0, 80), lines]] : []; }));
/** Those that are no longer in it word for word. A line may have been broken in two or joined to another, so all of it is looked through at once. */
export function changedLines(fixed: readonly string[], now: readonly string[]): string[] {
  const bare = (s: string) => s.replace(/[\s\u00A0]+/g, '');
  const all = bare(now.join(''));
  return fixed.filter((l) => !all.includes(bare(l)));
}
export const fixedStep = (fixed: readonly string[] = []): string[] => (fixed.length ? [
  'The user marked these lines of the work as settled. Keep each one word for word, punctuation included, unless what they ask for now is about that very line:',
  ...fixed.map((l) => `- ${l}`),
  'Before finishing, check that each of them is still in the files.',
] : []);
