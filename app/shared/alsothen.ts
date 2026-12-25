import type { Desk } from './desk';
import { spread } from './gauges';
import { isIn } from './purse';

/** The small daily things between two days (plan-2.1.md K395), for the week, the month and the year alike, out of what is kept. Pure. */
export type AlsoThen = {
  habits: { name: string; n: number }[]; gauges: { name: string; unit: string; n: number; mean: number; from: number; to: number }[];
  aims: { name: string; unit: string; /** Hundredths. */ n: number }[]; water: { days: number; full: number } | null; chores: number;
  books: string[]; films: number; out: number; in: number; moods: number[];
};
export function alsoThen(desk: Desk, from: string, to: string): AlsoThen {
  const here = (d: string | undefined | null): d is string => !!d && d >= from && d <= to;
  const drunk = Object.entries(desk.water.days).filter(([d]) => here(d));
  const spent = desk.purse.filter((l) => here(l.day));
  return {
    habits: desk.habits.map((h) => ({ name: h.name, n: h.done.filter(here).length })).filter((h) => h.n),
    gauges: desk.gauges.flatMap((g) => { const l = g.list.filter((m) => here(m.day)); const s = spread(l.map((m) => m.v)); return s ? [{ name: g.name, unit: g.unit, n: l.length, mean: s.mean, from: l[0].v, to: l.at(-1)!.v }] : []; }),
    aims: desk.aims.map((a) => ({ name: a.name, unit: a.unit, n: a.log.reduce((n, l) => n + (here(l.day) ? l.n : 0), 0) })).filter((a) => a.n > 0),
    water: drunk.length ? { days: drunk.length, full: drunk.filter(([, n]) => n >= desk.water.goal).length } : null,
    chores: desk.chores.reduce((n, c) => n + c.done.filter(here).length, 0),
    books: desk.reading.filter((b) => here(b.done)).map((b) => b.title), films: Object.values(desk.films).filter(here).length,
    out: spent.reduce((n, l) => n + (isIn(l.kind) ? 0 : l.sum), 0), in: spent.reduce((n, l) => n + (isIn(l.kind) ? l.sum : 0), 0),
    moods: [1, 2, 3, 4].map((m) => Object.entries(desk.moods).filter(([d, x]) => here(d) && x === m).length),
  };
}
