import type { Desk } from './desk';
import type { WorkIcon } from './growth';
import { monthSum, type MonthSum } from './monthsum';

/** One year added up (plan-2.1.md K292), month by month, out of what is already kept: nothing of it is saved. Pure. */
type Made = { id: string; title: string; date: string; icon: WorkIcon; star?: boolean };
type Memo = { id: string; title: string; result: string; asks?: { date: string }[]; form?: { template?: string } };
export type YearSum = {
  year: string; months: MonthSum[]; made: number; changed: number; minutes: number; ticked: number; written: number;
  first: Made | null; last: Made | null; starred: Made[]; kinds: { id: string; n: number }[];
  /** The one gone back to most often, and how many times. */ most: { title: string; n: number } | null;
  moods: number[]; books: string[]; people: number;
};

export function yearSum(year: string, today: string, { works, commissions, desk }: { works: readonly Made[]; commissions: readonly Memo[]; desk: Desk }): YearSum {
  const months = Array.from({ length: 12 }, (_, i) => monthSum(`${year}-${String(i + 1).padStart(2, '0')}`, today, { works, commissions, desk }));
  const sum = (f: (m: MonthSum) => number) => months.reduce((n, m) => n + f(m), 0);
  const mine = works.filter((w) => w.date.startsWith(year)).sort((a, b) => a.date.localeCompare(b.date));
  const ids = new Set(mine.map((w) => w.id));
  const kinds = new Map<string, number>();
  for (const c of commissions) if (ids.has(c.id) && c.form?.template) kinds.set(c.form.template, (kinds.get(c.form.template) ?? 0) + 1);
  const most = commissions.map((c) => ({ title: c.title, n: (c.asks ?? []).filter((a) => a.date.startsWith(year)).length })).reduce((a, b) => (b.n > a.n ? b : a), { title: '', n: 0 });
  return {
    year, months, made: mine.length, changed: sum((m) => m.changed), minutes: sum((m) => m.minutes), ticked: sum((m) => m.ticked), written: sum((m) => m.written),
    first: mine[0] ?? null, last: mine.length > 1 ? mine.at(-1)! : null, starred: mine.filter((w) => w.star),
    kinds: [...kinds].map(([id, n]) => ({ id, n })).sort((a, b) => b.n - a.n).slice(0, 5), most: most.n > 1 ? most : null,
    moods: [0, 1, 2, 3].map((i) => sum((m) => m.moods[i])), books: months.flatMap((m) => m.books),
    people: new Set(desk.given.filter((g) => g.day.startsWith(year)).map((g) => g.person)).size,
  };
}
export const emptyYear = (y: YearSum) => !y.made && !y.changed && !y.minutes && !y.ticked && !y.written && !y.books.length && !y.moods.some(Boolean);
