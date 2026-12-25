/** Small things done every day, or on some days of the week (plan-2.1.md K84): ticked off a day at a time. Pure. */
import { momentOf, timeOk } from './when';

export type Habit = { /** The time to be told at, on its days (plan-2.1.md K131). */ at?: string; id: string; name: string; /** The days of the week it is for, 0 for Monday; all seven for every day. */ on: number[]; /** The days it was done, the oldest first. */ done: string[] };
export const MAX_HABITS = 12;
export const HABIT_CHARS = 40;
const DAY_MS = 86_400_000;
const KEPT = 5000;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const weekday = (day: string) => (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
const back = (day: string, n = 1) => new Date(Date.parse(`${day}T00:00:00Z`) - n * DAY_MS).toISOString().slice(0, 10);

export function readHabits(v: unknown): Habit[] {
  return (Array.isArray(v) ? v : []).flatMap((h): Habit[] => {
    const name = typeof h?.name === 'string' ? [...h.name.trim()].slice(0, HABIT_CHARS).join('') : '';
    const on = [...new Set((Array.isArray(h?.on) ? h.on : []).filter((d: unknown) => Number.isInteger(d) && (d as number) >= 0 && (d as number) < 7) as number[])].sort();
    if (!name || !on.length || !/^b\d{1,16}$/.test(String(h.id))) return [];
    return [{ id: h.id, name, on, ...(timeOk(h.at) ? { at: h.at } : {}), done: ([...new Set((Array.isArray(h.done) ? h.done : []).filter(dayOk))] as string[]).sort().slice(-KEPT) }];
  }).slice(0, MAX_HABITS);
}
export const habitsOn = (list: readonly Habit[], day: string): Habit[] => list.filter((h) => h.on.includes(weekday(day)));
export const tickHabit = (h: Habit, day: string, done: boolean): Habit => ({ ...h, done: [...h.done.filter((d) => d !== day), ...(done ? [day] : [])].sort() });

/** The ones whose time has come since the last look, on one of their days and not done yet. */
export const habitsRinging = (list: readonly Habit[], from: number, to: number, today: string): Habit[] =>
  habitsOn(list, today).filter((h) => { const t = h.at && !h.done.includes(today) ? momentOf(today, h.at) : NaN; return t > from && t <= to; });

/** How many of its days in a row it was done, up to today; today only counts once it is done. */
export function habitRun(h: Habit, today: string): number {
  const did = new Set(h.done);
  let day = today;
  if (!did.has(day)) day = back(day);
  let n = 0;
  for (;; day = back(day)) {
    if (!h.on.includes(weekday(day))) { if (did.has(day)) n++; continue; }
    if (!did.has(day)) return n;
    n++;
  }
}
/** The last four weeks, from a Monday: done, missed, not one of its days, or still to come. */
export function habitWeeks(h: Habit, today: string, weeks = 4): { day: string; state: 'done' | 'missed' | 'off' | 'later' }[] {
  const from = back(today, weekday(today) + (weeks - 1) * 7);
  const did = new Set(h.done);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const day = back(from, -i);
    return { day, state: did.has(day) ? 'done' : day > today || day === today ? 'later' : h.on.includes(weekday(day)) ? 'missed' : 'off' };
  });
}
