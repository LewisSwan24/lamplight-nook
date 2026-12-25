import { didNotes } from './did';
import { focusByDay } from './focus';
import type { Desk } from './desk';
import type { WorkIcon } from './growth';

/**
 * A month on a page (plan-2.1.md K34): what was made each day, the changes asked for, the notes ticked off and still to
 * come, the minutes of focus, and a few words of one's own for the day. Pure. Days are YYYY-MM-DD, months YYYY-MM.
 */
export const DAY_CHARS = 600;
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayAt = (t: number) => new Date(t).toISOString().slice(0, 10);

export const monthsFrom = (month: string, by: number) => {
  const [y, m] = month.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7);
};

export const readDays = (v: unknown): Record<string, string> => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})
  .flatMap(([day, words]) => (/^\d{4}-\d{2}-\d{2}$/.test(day) && typeof words === 'string' && words.trim() ? [[day, [...words.trim()].slice(0, DAY_CHARS).join('')]] : [])));

type Made = { id: string; title: string; date: string; icon: WorkIcon };
type Changed = { title: string; asks?: { ask: string; date: string }[]; result: string };
export type MonthDay = { day: string; inMonth: boolean; made: Made[]; changed: { title: string; ask: string }[]; ticked: string[]; due: string[]; /** Regular and booked jobs of that day (K281). */ coming: { time: string; title: string }[]; minutes: number; words: string; /** How it was (K107), 0 when not said. */ mood: number };

/** Whole weeks from Monday that hold the month. */
export function monthly(month: string, { works, commissions, desk, coming = [] }: { coming?: readonly { day: string; time: string; title: string }[]; works: readonly Made[]; commissions: readonly Changed[]; desk: Desk }): MonthDay[] {
  const first = at(`${month}-01`);
  const last = at(`${monthsFrom(month, 1)}-01`) - DAY_MS;
  const from = first - ((new Date(first).getUTCDay() + 6) % 7) * DAY_MS;
  const to = last + ((7 - new Date(last).getUTCDay()) % 7) * DAY_MS;
  const n = Math.round((to - from) / DAY_MS) + 1;
  const focus = new Map(focusByDay(desk.focus, dayAt(to), n).map((d) => [d.day, d.minutes]));
  return Array.from({ length: n }, (_, i) => {
    const day = dayAt(from + i * DAY_MS);
    return {
      day, inMonth: day.startsWith(month),
      made: works.filter((w) => w.date === day),
      changed: commissions.flatMap((c) => (c.result === 'done' ? (c.asks ?? []).filter((a) => a.date === day).map((a) => ({ title: c.title, ask: a.ask })) : [])),
      ticked: didNotes(desk, (x) => x === day),
      due: desk.notes.filter((x) => !x.done && x.due === day).map((x) => x.text),
      coming: coming.filter((x) => x.day === day),
      minutes: focus.get(day) ?? 0,
      words: desk.days[day] ?? '',
      mood: desk.moods[day] ?? 0,
    };
  });
}
