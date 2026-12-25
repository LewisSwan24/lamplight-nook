import type { Desk } from './desk';
import { didNotes } from './did';
import { monthsFrom } from './month';
import { purseMonth } from './purse';
import type { WorkIcon } from './growth';

/** One month added up (plan-2.1.md K134), out of what is already kept: nothing of it is saved. Pure. */
type Made = { id: string; title: string; date: string; icon: WorkIcon };
type Changed = { asks?: { date: string }[]; result: string };
export type MonthSum = {
  month: string; made: Made[]; changed: number; minutes: number; ticked: number; written: number;
  /** How many days were each of the four, from not good to very good. */ moods: number[];
  habits: { name: string; did: number; of: number }[];
  books: string[]; out: number; in: number;
};
const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;

export function monthSum(month: string, today: string, { works, commissions, desk }: { works: readonly Made[]; commissions: readonly Changed[]; desk: Desk }): MonthSum {
  const here = (day: string | null | undefined): day is string => !!day && day.startsWith(month);
  const last = new Date(Date.parse(`${monthsFrom(month, 1)}-01T00:00:00Z`) - 86_400_000).getUTCDate();
  const days = Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`).filter((d) => d <= today);
  const purse = purseMonth(desk.purse, month);
  return {
    month,
    made: works.filter((w) => here(w.date)),
    changed: commissions.reduce((n, c) => n + (c.result === 'done' ? (c.asks ?? []).filter((a) => here(a.date)).length : 0), 0),
    minutes: desk.focus.reduce((n, f) => n + (here(f.day) ? f.minutes : 0), 0),
    ticked: didNotes(desk, here).length,
    written: Object.keys(desk.days).filter(here).length,
    moods: [1, 2, 3, 4].map((m) => Object.entries(desk.moods).filter(([d, x]) => here(d) && x === m).length),
    // A habit counts from the first day it was done: nobody misses what was not begun.
    habits: desk.habits.flatMap((h) => {
      const of = days.filter((d) => h.on.includes(weekday(d)) && h.done.length > 0 && d >= h.done[0]).length;
      return of ? [{ name: h.name, did: Math.min(of, h.done.filter(here).length), of }] : [];
    }),
    books: desk.reading.filter((b) => here(b.done)).map((b) => b.title),
    out: purse.out, in: purse.in,
  };
}
export const emptyMonth = (m: MonthSum) => !m.made.length && !m.changed && !m.minutes && !m.ticked && !m.written && !m.books.length && !m.out && !m.in && !m.habits.length && !m.moods.some(Boolean);
