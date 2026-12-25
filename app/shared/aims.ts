/**
 * Something added to bit by bit until there is enough of it (plan-2.1.md K139): kilometres run, pages read, money put by.
 * Under `desk.aims`. Kept in hundredths, so that the sums come out right. Pure.
 */
export type Aim = { /** o<time> */ id: string; name: string; unit: string; /** Hundredths. */ goal: number; /** What was added, the oldest first; a mistake is taken off again with a minus. */ log: { day: string; n: number }[]; /** The day it should be there by. */ by?: string };
export const AIMS_MAX = 30;
export const AIM_CHARS = 30;
export const UNIT_CHARS = 8;
export const AIM_MOST = 1_000_000_000;
const LOG_KEPT = 1500;
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(at(v));
const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');
const whole = (v: unknown): v is number => Number.isInteger(v) && Math.abs(v as number) <= AIM_MOST;

/** When there are too many, the oldest go together into one, so that what was saved up stays the same (plan-2.1.md K478). */
const folded = (log: Aim['log']): Aim['log'] => { const cut = log.length - LOG_KEPT + 1; return cut < 2 ? log : [{ day: log[cut - 1].day, n: log.slice(0, cut).reduce((n, l) => n + l.n, 0) }, ...log.slice(cut)]; };

export function readAim(v: unknown): Aim | null {
  const a = (v && typeof v === 'object' ? v : {}) as Partial<Aim>;
  const name = text(a.name, AIM_CHARS);
  if (!name || !/^o\d{1,16}$/.test(String(a.id)) || !whole(a.goal) || a.goal <= 0) return null;
  return { id: a.id!, name, unit: text(a.unit, UNIT_CHARS), goal: a.goal, log: folded((Array.isArray(a.log) ? a.log : []).filter((l) => l && dayOk(l.day) && whole(l.n) && l.n !== 0).map((l) => ({ day: l.day, n: l.n }))), ...(dayOk(a.by) ? { by: a.by } : {}) };
}
export const readAims = (v: unknown): Aim[] => (Array.isArray(v) ? v : []).flatMap((x) => readAim(x) ?? []).slice(0, AIMS_MAX);
export const soFar = (a: Aim) => Math.max(0, a.log.reduce((n, l) => n + l.n, 0));

/** How it goes: what is there, what is missing, days left and how much a day that takes, and how many days it would take as in the last four weeks. */
export function aimNow(a: Aim, today: string) {
  const sum = soFar(a);
  const left = Math.max(0, a.goal - sum);
  const days = a.by ? Math.round((at(a.by) - at(today)) / DAY_MS) + 1 : null;
  const from = Math.max(at(a.log[0]?.day ?? today), at(today) - 27 * DAY_MS);
  const lately = a.log.reduce((n, l) => n + (at(l.day) >= from ? l.n : 0), 0) / ((at(today) - from) / DAY_MS + 1);
  return { sum, left, done: left === 0, part: Math.min(1, sum / a.goal), days, aDay: days && days > 0 && left ? Math.ceil(left / days) : null, more: left && lately > 0 ? Math.ceil(left / lately) : null };
}
