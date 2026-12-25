import { neighbourBirthday } from './birthdays';
import { CHRONICLE_PARTS, type ChronicleEntry, type ChroniclePart } from './chronicle';
import { festivalOn, holidayOn, type Holiday } from './holidays';
import { fullOn } from './moon';
import type { GuestId } from './types';

/** The street's own weekly paper (plan-2.1.md K334): put together from what the shop already keeps, every Monday for the week before. Pure. */
const DAY = 86_400_000;
export const plus = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) + n * DAY).toISOString().slice(0, 10);
/** The Monday of the week a day is in. */
export const mondayOf = (day: string) => plus(day, -((new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7));
const week = (monday: string) => Math.round((Date.parse(`${monday}T00:00:00Z`) - 4 * DAY) / (7 * DAY));
/** Which of a list is in this issue: they come round in turn, so nothing is printed two weeks running. */
export const inTurn = <T,>(list: readonly T[], monday: string, n = 1): T[] => Array.from({ length: Math.min(n, list.length) }, (_, i) => list[(week(monday) * n + i) % list.length]);

export type Coming = { day: string; holiday?: Holiday; birthday?: GuestId; moon?: true; concert?: true };
export type Issue = {
  monday: string; n: number;
  works: { title: string; date: string }[];
  /** The chapter of the street's own story told that week, the last of them. */
  chapter: { part: 'year' | 'band' | 'path' | 'ferry' | 'cinema'; who: string; n: number } | null;
  holiday: Holiday | null;
  town: { part: ChroniclePart; entry: ChronicleEntry }[];
  coming: Coming[];
};
const STORY = ['cinema', 'ferry', 'path', 'band', 'year'] as const;
/** What is not news: pictures of what is told anyway, and the review of the year. */
const LEFT: readonly ChroniclePart[] = ['album', 'review', 'postcards', 'holidays', ...STORY];

export function issue(monday: string, first: string, { works, record, concerts }: { works: readonly { title: string; date: string }[]; record: { id: ChroniclePart; entries: ChronicleEntry[] }[]; /** Whether the band plays on Saturdays. */ concerts: boolean }): Issue {
  const end = plus(monday, 6);
  const here = (d: string | null) => d !== null && d >= monday && d <= end;
  const local = (d: string) => new Date(`${d}T12:00:00`);
  const told = STORY.flatMap((part) => (record.find((p) => p.id === part)?.entries ?? []).filter((e) => here(e.date)).map((e) => ({ part, who: e.who!, n: e.n!, date: e.date! }))).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.n - a.n))[0];
  const days = Array.from({ length: 7 }, (_, i) => plus(monday, i));
  const next = Array.from({ length: 7 }, (_, i) => plus(monday, i + 7));
  return {
    monday, n: Math.max(1, Math.round((Date.parse(monday) - Date.parse(mondayOf(first))) / (7 * DAY)) + 1),
    works: works.filter((w) => here(w.date)).map(({ title, date }) => ({ title, date })),
    chapter: told ? { part: told.part, who: told.who, n: told.n } : null,
    holiday: days.map((d) => festivalOn(local(d))).find((h) => h !== null) ?? null,
    town: CHRONICLE_PARTS.filter((id) => !LEFT.includes(id)).flatMap((id) => (record.find((p) => p.id === id)?.entries ?? []).filter((e) => here(e.date)).map((entry) => ({ part: id, entry }))),
    coming: next.flatMap((day): Coming[] => {
      const holiday = holidayOn(local(day));
      const birthday = neighbourBirthday(day);
      return [...(holiday && holiday !== holidayOn(local(plus(day, -1))) ? [{ day, holiday }] : []), ...(birthday ? [{ day, birthday }] : []), ...(fullOn(local(day)) ? [{ day, moon: true as const }] : []), ...(concerts && local(day).getDay() === 6 ? [{ day, concert: true as const }] : [])];
    }),
  };
}
