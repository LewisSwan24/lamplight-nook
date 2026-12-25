import { CHRONICLE_PARTS, type ChronicleEntry, type ChroniclePart } from './chronicle';
import type { Desk } from './desk';
import { didNotes } from './did';
import { focusByDay } from './focus';
import type { WorkIcon } from './growth';

/**
 * One week looked back on (plan-2.1.md K20): what the shop finished and changed, how long the user worked with the focus
 * clock, the notes ticked off, and what came into the town's record. Monday to Sunday. Put together from what is already
 * kept; only the user's own words about a week are new (`desk.weeks`). Pure.
 */
export const WEEK_CHARS = 1000;
export type WeekWords = { /** Its Monday. */ week: string; words: string };

const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayAt = (t: number) => new Date(t).toISOString().slice(0, 10);
/** The Monday of the week `day` is in, and the day `by` weeks from a Monday. */
export const mondayOf = (day: string) => dayAt(at(day) - ((new Date(at(day)).getUTCDay() + 6) % 7) * DAY_MS);
export const weeksFrom = (monday: string, by: number) => dayAt(at(monday) + by * 7 * DAY_MS);

export const readWeeks = (v: unknown): WeekWords[] =>
  (Array.isArray(v) ? v : []).flatMap((w): WeekWords[] =>
    w && /^\d{4}-\d{2}-\d{2}$/.test(w.week) && typeof w.words === 'string' && w.words.trim() ? [{ week: w.week, words: [...w.words.trim()].slice(0, WEEK_CHARS).join('') }] : []);

type Made = { id: string; title: string; date: string; icon: WorkIcon; costUsd?: number };
type Changed = { title: string; asks?: { ask: string; date: string }[]; result: string };
export type Week = {
  from: string;
  to: string;
  made: Made[];
  /** Changes asked for in works, each with what was asked. */
  changed: { title: string; ask: string }[];
  costUsd: number;
  focus: { day: string; minutes: number }[];
  minutes: number;
  ticked: string[];
  town: { part: ChroniclePart; n: number }[];
  words: string;
};

export function weekly(monday: string, { works, commissions, desk, record }: { works: readonly Made[]; commissions: readonly Changed[]; desk: Desk; record: { id: ChroniclePart; entries: ChronicleEntry[] }[] }): Week {
  const to = dayAt(at(monday) + 6 * DAY_MS);
  const here = (day: string | null | undefined) => !!day && day >= monday && day <= to;
  const made = works.filter((w) => here(w.date)).reverse();
  const focus = focusByDay(desk.focus, to, 7);
  return {
    from: monday, to, made,
    changed: commissions.flatMap((c) => (c.result === 'done' ? (c.asks ?? []).filter((a) => here(a.date)).map((a) => ({ title: c.title, ask: a.ask })) : [])),
    costUsd: made.reduce((n, w) => n + (w.costUsd ?? 0), 0),
    focus, minutes: focus.reduce((n, d) => n + d.minutes, 0),
    ticked: didNotes(desk, here),
    town: CHRONICLE_PARTS.flatMap((part) => {
      const n = record.find((p) => p.id === part)?.entries.filter((e) => here(e.date)).length ?? 0;
      return n && part !== 'review' ? [{ part, n }] : [];
    }),
    words: desk.weeks.find((w) => w.week === monday)?.words ?? '',
  };
}
