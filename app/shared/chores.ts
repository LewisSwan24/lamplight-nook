/** Things that want doing every so many days (plan-2.1.md K156): counted from the last time, not from the calendar. Under `desk.chores`. Pure. */
export type Chore = { /** u<time> */ id: string; name: string; every: number; /** The days it was done, the oldest first. */ done: string[]; added: string };
export const CHORES_MAX = 60;
export const CHORE_CHARS = 40;
export const EVERY_MOST = 730;
const KEPT = 60;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(at(v));
export function readChore(v: unknown): Chore | null {
  const c = (v && typeof v === 'object' ? v : {}) as Partial<Chore>;
  const name = typeof c.name === 'string' ? [...c.name.trim()].slice(0, CHORE_CHARS).join('') : '';
  if (!name || !/^u\d{1,16}$/.test(String(c.id)) || !Number.isInteger(c.every) || c.every! < 1 || c.every! > EVERY_MOST || !dayOk(c.added)) return null;
  return { id: c.id!, name, every: c.every!, added: c.added, done: [...new Set((Array.isArray(c.done) ? c.done : []).filter(dayOk))].sort().slice(-KEPT) };
}
export const readChores = (v: unknown): Chore[] => (Array.isArray(v) ? v : []).flatMap((x) => readChore(x) ?? []).slice(0, CHORES_MAX);
/** Days until it wants doing again; 0 today, less than 0 late. Never done, it wants doing on the day it was written down. */
export const dueIn = (c: Chore, today: string) => { const last = c.done[c.done.length - 1]; return Math.round(((last ? at(last) + c.every * 86_400_000 : at(c.added)) - at(today)) / 86_400_000); };
export const choresInOrder = (all: readonly Chore[], today: string) => [...all].sort((a, b) => dueIn(a, today) - dueIn(b, today));
/** How often it was really done, in days, once there is enough to tell. */
export const usually = (c: Chore): number | null => (c.done.length < 3 ? null : Math.round((at(c.done[c.done.length - 1]) - at(c.done[0])) / 86_400_000 / (c.done.length - 1)));
