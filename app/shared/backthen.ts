/**
 * What was made on this day some time ago (plan-2.1.md K100): years back first, then half a year, a hundred days and a
 * month. One a day at most. Pure.
 */
export type BackThen<T> = { work: T; ago: { years: number } | { days: 100 } | { months: 1 | 6 } };
/** What the user wrote about this day in another year, or half a year or a month ago (plan-2.1.md K154). */
export function wroteThen(days: Readonly<Record<string, string>>, today: string): { day: string; words: string; ago: { years: number } | { months: 1 | 6 } } | null {
  const then = backThen(Object.keys(days).map((date) => ({ date })), today);
  // A hundred days is a thing for works: nobody counts a diary so.
  return then && !('days' in then.ago) ? { day: then.work.date, words: days[then.work.date], ago: then.ago } : null;
}
const pad = (n: number) => String(n).padStart(2, '0');
export function backThen<T extends { date: string; away?: boolean; star?: boolean }>(works: readonly T[], today: string): BackThen<T> | null {
  const [y, m, d] = today.split('-').map(Number);
  /** The same day so many months back; none when that month has no such day. */
  const months = (n: number) => { const at = new Date(Date.UTC(y, m - 1 - n, d)); return at.getUTCDate() === d ? at.toISOString().slice(0, 10) : ''; };
  const on = (day: string) => { const made = works.filter((w) => w.date === day && !w.away); return made.find((w) => w.star) ?? made[0]; };
  for (let years = 1; years <= 20; years++) { const work = on(`${y - years}-${pad(m)}-${pad(d)}`); if (work) return { work, ago: { years } }; }
  const half = on(months(6));
  if (half) return { work: half, ago: { months: 6 } };
  const hundred = on(new Date(Date.UTC(y, m - 1, d - 100)).toISOString().slice(0, 10));
  if (hundred) return { work: hundred, ago: { days: 100 } };
  const month = on(months(1));
  return month ? { work: month, ago: { months: 1 } } : null;
}
