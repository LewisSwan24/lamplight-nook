/** Two or more choices held side by side (plan-2.1.md K152): what matters, how much, and how each does. Under `desk.weighs`. Pure. */
export type Weigh = { /** j<time> */ id: string; name: string; options: string[]; points: { name: string; /** How much it matters, 1 to 3. */ weight: number; /** 0 to 5 for each option, in order. */ marks: number[] }[] };
export const WEIGHS_MAX = 30;
export const WEIGH_CHARS = 30;
export const OPTIONS_MAX = 5;
export const POINTS_MAX = 12;
const text = (v: unknown) => (typeof v === 'string' ? [...v.trim()].slice(0, WEIGH_CHARS).join('') : '');
const within = (v: unknown, low: number, high: number, or: number) => (Number.isInteger(v) && (v as number) >= low && (v as number) <= high ? (v as number) : or);
export function readWeigh(v: unknown): Weigh | null {
  const w = (v && typeof v === 'object' ? v : {}) as Partial<Weigh>;
  const name = text(w.name);
  const options = (Array.isArray(w.options) ? w.options : []).map(text).slice(0, OPTIONS_MAX);
  if (!name || !/^j\d{1,16}$/.test(String(w.id)) || options.length < 2 || options.some((o) => !o)) return null;
  return { id: w.id!, name, options, points: (Array.isArray(w.points) ? w.points : []).flatMap((p) => { const n = text(p?.name); return n ? [{ name: n, weight: within(p.weight, 1, 3, 2), marks: options.map((_, i) => within(p.marks?.[i], 0, 5, 0)) }] : []; }).slice(0, POINTS_MAX) };
}
export const readWeighs = (v: unknown): Weigh[] => (Array.isArray(v) ? v : []).flatMap((x) => readWeigh(x) ?? []).slice(0, WEIGHS_MAX);
/** What each comes to out of a hundred, and the best; none is best while they are level. */
export function weighed(w: Weigh): { sums: number[]; best: number | null } {
  const most = w.points.reduce((n, p) => n + p.weight * 5, 0);
  const raw = w.options.map((_, i) => w.points.reduce((n, p) => n + p.weight * p.marks[i], 0));
  const top = Math.max(...raw);
  return { sums: raw.map((r) => (most ? Math.round((r / most) * 100) : 0)), best: top > 0 && raw.filter((r) => r === top).length === 1 ? raw.indexOf(top) : null };
}
/** Which single thing, if it did not matter at all, would let another one win: what the choice hangs on. */
export function hangsOn(w: Weigh): string[] {
  const { best } = weighed(w);
  return best === null ? [] : w.points.filter((_, i) => weighed({ ...w, points: w.points.filter((_, n) => n !== i) }).best !== best).map((p) => p.name);
}
