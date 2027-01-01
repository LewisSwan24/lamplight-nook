/** The things in the shop used most (plan-2.1.md K182): those the user put in front, and the last ones opened. Under `desk.tools`, by the finder's ids. Pure. */
export type Tools = { pins: string[]; last: string[]; /** Everything opened at least once (plan-2.1.md K314), and whether something new is to be named each day. */ tried: string[]; quiet?: true };
export const PINS = 9;
const LAST = 8;
const TRIED = 300;
const ids = (v: unknown, most: number) => [...new Set((Array.isArray(v) ? v : []).filter((x): x is string => typeof x === 'string' && /^\w{1,24}$/.test(x)))].slice(0, most);
export const readTools = (v: unknown): Tools => { const t = (v && typeof v === 'object' ? v : {}) as Partial<Tools>; const last = ids(t.last, LAST); const pins = ids(t.pins, PINS); return { pins, last, tried: ids([...(Array.isArray(t.tried) ? t.tried : []), ...pins, ...last], TRIED), ...(t.quiet === true ? { quiet: true as const } : {}) }; };
/** One of those never opened, another each day (plan-2.1.md K314); `skip` for the next. Null once all have been, or when it is not wanted. */
export function toTry(t: Tools, all: readonly string[], day: string, skip = 0): string | null {
  const left = all.filter((id) => !t.tried.includes(id));
  if (t.quiet || !left.length) return null;
  const n = [...day].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return left[(n + skip) % left.length];
}
export const opened = (t: Tools, id: string): Tools => readTools({ ...t, last: [id, ...t.last.filter((x) => x !== id)], tried: [...t.tried, id] });
export const pinned = (t: Tools, id: string): Tools | null => (t.pins.includes(id) ? { ...t, pins: t.pins.filter((x) => x !== id) } : t.pins.length < PINS ? readTools({ ...t, pins: [...t.pins, id] }) : null);
/** In front of the rest: what was put there, then what was opened last. */
export const inFront = (t: Tools): string[] => [...new Set([...t.pins, ...t.last])];
/** What anybody can use on their first day: work for the staff, the day, a note, the accounts, a picture, a walk. */
export const FIRST = ['order', 'today', 'notes', 'purse', 'picture', 'street'] as const;
/** The first page: what is in front, and until a few things are, those to begin with. */
export const frontPage = (t: Tools): string[] => { const own = inFront(t); return t.pins.length ? own : [...new Set([...own, ...FIRST])].slice(0, Math.max(own.length, FIRST.length)); };
