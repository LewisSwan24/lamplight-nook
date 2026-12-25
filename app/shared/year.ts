import type { Desk } from './desk';
import { didAll } from './did';

/** A year in squares (plan-2.1.md K79): each day's works, focus or things ticked off, in weeks from Monday. Pure. */
export const YEAR_OF = ['works', 'focus', 'ticked', 'mood'] as const;
export type YearOf = (typeof YEAR_OF)[number];
export type YearDay = { day: string; n: number; /** 0 for nothing, then 1 to 4 against the year's busiest days. */ level: number };
const DAY_MS = 86_400_000;
const WEEKS = 53;

type Changed = { asks?: { date: string }[]; result: string };
export function yearOf(of: YearOf, today: string, { works, commissions, desk }: { works: readonly { date: string }[]; commissions: readonly Changed[]; desk: Desk }): YearDay[] {
  const by = new Map<string, number>();
  const add = (day: string | undefined, n = 1) => { if (day) by.set(day, (by.get(day) ?? 0) + n); };
  if (of === 'works') {
    for (const w of works) add(w.date);
    for (const c of commissions) if (c.result === 'done') for (const a of c.asks ?? []) add(a.date);
  } else if (of === 'mood') for (const [d, m] of Object.entries(desk.moods)) add(d, m);
  else if (of === 'focus') for (const e of desk.focus) add(e.day, e.minutes);
  else {
    for (const d of didAll(desk)) add(d.day);
  }
  const end = Date.parse(`${today}T00:00:00Z`);
  const from = end - ((new Date(end).getUTCDay() + 6) % 7) * DAY_MS - (WEEKS - 1) * 7 * DAY_MS;
  const days = Array.from({ length: Math.round((end - from) / DAY_MS) + 1 }, (_, i) => new Date(from + i * DAY_MS).toISOString().slice(0, 10));
  // Against the quarters of the days with anything on them, so that one great day does not make the rest look empty.
  const some = days.map((d) => by.get(d) ?? 0).filter(Boolean).sort((a, b) => a - b);
  const marks = [0.25, 0.5, 0.75].map((q) => some[Math.floor(some.length * q)] ?? 0);
  return days.map((day) => { const n = by.get(day) ?? 0; return { day, n, level: of === 'mood' ? n : n ? 1 + marks.filter((m) => n > m).length : 0 }; });
}
/** The figures under it: all of them together, the days with any, the best day, and the longest run of days. */
export function yearSums(days: readonly YearDay[]) {
  let run = 0;
  let longest = 0;
  for (const d of days) { run = d.n ? run + 1 : 0; longest = Math.max(longest, run); }
  const best = days.reduce((a, b) => (b.n > a.n ? b : a), days[0]);
  return { all: days.reduce((n, d) => n + d.n, 0), days: days.filter((d) => d.n).length, best, longest };
}
