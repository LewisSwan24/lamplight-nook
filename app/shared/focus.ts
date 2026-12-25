/**
 * A stretch of time to work in (plan-2.1.md K11): set for so many minutes with a word on what it is for, the shop keeps
 * its voice down until it is over, and what was done with it is written down by the day. In the notebook file, under
 * `desk`: the clock running (`clock`) and the stretches kept (`focus`). Pure.
 */
export const FOCUS_MINUTES = [15, 25, 45, 60, 90] as const;
export const FOCUS_MIN = 5;
export const FOCUS_MAX = 180;
export const FOCUS_CHARS = 60;
/** How many stretches are kept: more than a year of several a day, the oldest going first. */
export const FOCUS_KEPT = 1500;

/** Rounds (plan-2.1.md K102): so many stretches with a rest between them; `left` counts the stretches still to begin. */
export type Rounds = { work: number; rest: number; left: number };
export const ROUND_COUNTS = [1, 2, 3, 4, 6] as const;
export const RESTS = [5, 10, 15] as const;
const readRounds = (v: unknown): Rounds | undefined => {
  const r = v as Partial<Rounds> | undefined;
  const work = cleanMinutes(r?.work);
  return work !== null && RESTS.some((x) => x === r?.rest) && Number.isInteger(r?.left) && r!.left! >= 0 && r!.left! < 6 ? { work, rest: r!.rest!, left: r!.left! } : undefined;
};
/** What follows a clock that ran out: a rest, the next stretch, or nothing. */
export function nextClock(c: FocusClock, now: number): FocusClock | undefined {
  if (!c.rounds?.left) return undefined;
  const { resting, note, ...rest } = c;
  const kept = { ...rest, ...(note ? { note } : {}), from: now };
  return resting ? { ...kept, minutes: c.rounds.work, rounds: { ...c.rounds, left: c.rounds.left - 1 } } : { ...kept, minutes: c.rounds.rest, resting: true };
}

export type FocusClock = { from: number; minutes: number; what?: string; /** The note it was set from, ticked off if asked at the end. */ note?: string; rounds?: Rounds; /** A rest between two stretches: nothing of it is written down. */ resting?: true };
/** One stretch done: the day, when it began (HH:MM), how long it really was, and whether it ran its whole time. */
export type FocusEntry = { day: string; at: string; minutes: number; what?: string; whole: boolean };

const words = (v: unknown) => (typeof v === 'string' ? [...v.trim()].slice(0, FOCUS_CHARS).join('') : '');
export const cleanMinutes = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(FOCUS_MAX, Math.max(FOCUS_MIN, v))) : null);

export function readClock(v: unknown): FocusClock | undefined {
  const c = v as Partial<FocusClock> | undefined;
  const minutes = cleanMinutes(c?.minutes);
  if (typeof c?.from !== 'number' || !Number.isFinite(c.from) || minutes === null) return undefined;
  const what = words(c.what);
  const rounds = readRounds(c.rounds);
  return { from: c.from, minutes, ...(what ? { what } : {}), ...(typeof c.note === 'string' ? { note: c.note } : {}), ...(rounds ? { rounds } : {}), ...(c.resting === true ? { resting: true as const } : {}) };
}
export const readFocus = (v: unknown): FocusEntry[] =>
  (Array.isArray(v) ? v : []).flatMap((e): FocusEntry[] => {
    if (!e || !/^\d{4}-\d{2}-\d{2}$/.test(e.day) || !/^\d{2}:\d{2}$/.test(e.at) || !Number.isInteger(e.minutes) || e.minutes < 1) return [];
    const what = words(e.what);
    return [{ day: e.day, at: e.at, minutes: e.minutes, whole: e.whole === true, ...(what ? { what } : {}) }];
  });

export const startClock = (now: number, minutes: unknown, what: unknown, note: unknown, count: unknown = 1, rest: unknown = 5): FocusClock | null => {
  const m = cleanMinutes(minutes);
  return m === null ? null : readClock({ from: now, minutes: m, what: words(what), ...(typeof note === 'string' ? { note } : {}), ...(Number(count) > 1 ? { rounds: { work: m, rest, left: Number(count) - 1 } } : {}) } as FocusClock) ?? null;
};
export const endsAt = (c: FocusClock) => c.from + c.minutes * 60_000;
export const leftMs = (c: FocusClock, now: number) => Math.max(0, endsAt(c) - now);

/** The stretch a clock stands for if it stops at `now`; null when it was not a minute long. */
export function stretchOf(c: FocusClock, now: number): FocusEntry | null {
  const minutes = Math.min(c.minutes, Math.floor((now - c.from) / 60_000));
  if (minutes < 1 || c.resting) return null;
  const d = new Date(c.from);
  const two = (n: number) => String(n).padStart(2, '0');
  return { day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`, at: `${two(d.getHours())}:${two(d.getMinutes())}`, minutes, whole: minutes >= c.minutes, ...(c.what ? { what: c.what } : {}) };
}

/** The day's goal in minutes (plan-2.1.md K68), 0 for none. */
export const FOCUS_GOALS = [0, 30, 60, 90, 120, 180, 240] as const;
export const cleanGoal = (v: unknown): number => FOCUS_GOALS.find((g) => g === v) ?? 0;
/** Days in a row the goal was reached, up to today (which counts once it is, and breaks nothing before), and the longest ever. */
export function streaks(list: readonly FocusEntry[], goal: number, today: string): { now: number; best: number } {
  if (!goal) return { now: 0, best: 0 };
  const by = new Map<string, number>();
  for (const e of list) by.set(e.day, (by.get(e.day) ?? 0) + e.minutes);
  const reached = (day: string) => (by.get(day) ?? 0) >= goal;
  const before = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const back = (from: string) => { let n = 0; for (let d = from; reached(d); d = before(d)) n++; return n; };
  return { now: back(reached(today) ? today : before(today)), best: Math.max(0, ...[...by.keys()].filter(reached).map(back)) };
}

/** Minutes by the day over the last `days` days up to `today`, the oldest first. */
export function focusByDay(list: readonly FocusEntry[], today: string, days: number): { day: string; minutes: number }[] {
  const t = Date.parse(`${today}T00:00:00Z`);
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(t - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10);
    return { day, minutes: list.reduce((n, e) => n + (e.day === day ? e.minutes : 0), 0) };
  });
}
