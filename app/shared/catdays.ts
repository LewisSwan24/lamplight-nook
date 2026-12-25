/**
 * What Chestnut did (plan-2.1.md K370): one thing for each day the card is opened, by the weather and the season when there is one
 * for them, and none again before all that fit have been. `desk.catDays` keeps which it was. Pure.
 */
export const CAT_DAYS = { any: 28, rain: 4, snow: 4, summer: 3, autumn: 2, spring: 2 } as const;
export type CatWhen = keyof typeof CAT_DAYS;
export type CatDay = { day: string; when: CatWhen; n: number };
const KEPT = 400;
export const readCatDays = (v: unknown): CatDay[] => (Array.isArray(v) ? v : []).filter((d): d is CatDay => !!d && /^\d{4}-\d{2}-\d{2}$/.test(String(d.day)) && d.when in CAT_DAYS && Number.isInteger(d.n) && d.n >= 0 && d.n < CAT_DAYS[d.when as CatWhen]).map(({ day, when, n }) => ({ day, when, n })).slice(-KEPT);
export function catDayOf(kept: readonly CatDay[], day: string, sky: string, season: string): CatDay | null {
  if (kept.some((d) => d.day === day)) return null;
  const whens: CatWhen[] = sky === 'rain' || sky === 'storm' ? ['rain'] : sky === 'snow' ? ['snow'] : season in CAT_DAYS ? [season as CatWhen] : [];
  const seed = [...day].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  // The weather's own on most wet days; the season's now and then.
  const when: CatWhen = whens.length && seed % 10 < (whens[0] === 'rain' || whens[0] === 'snow' ? 7 : 2) ? whens[0] : 'any';
  const times = Array.from({ length: CAT_DAYS[when] }, (_, n) => kept.filter((d) => d.when === when && d.n === n).length);
  const least = Math.min(...times);
  const can = times.flatMap((t, n) => (t === least ? [n] : []));
  return { day, when, n: can[(seed >>> 7) % can.length] };
}
