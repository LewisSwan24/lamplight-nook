/** The people one means to keep up with (plan-2.1.md K136), under `desk.people`. Nothing is sent to anyone. Pure. */
export const EVERY = [0, 7, 14, 30, 90, 180] as const;
export type Person = {
  /** p<time> */ id: string; name: string;
  /** MM-DD. */ born?: string; note?: string;
  /** Days between one time and the next; 0 for no telling. */ every: number;
  /** When they last spoke, and the day they were written down. */ last?: string; added: string;
};
export const PEOPLE_MAX = 200;
export const PERSON_CHARS = 30;
export const PERSON_NOTE = 300;
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(at(v));
const text = (v: unknown, max: number) => (typeof v === 'string' ? [...v.trim()].slice(0, max).join('') : '');

export function readPerson(v: unknown): Person | null {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<Person>;
  const name = text(p.name, PERSON_CHARS);
  if (!name || !/^p\d{1,16}$/.test(String(p.id)) || !dayOk(p.added)) return null;
  const note = text(p.note, PERSON_NOTE);
  return { id: p.id!, name, every: EVERY.find((e) => e === p.every) ?? 0, added: p.added, ...(typeof p.born === 'string' && dayOk(`2000-${p.born}`) ? { born: p.born } : {}), ...(note ? { note } : {}), ...(dayOk(p.last) ? { last: p.last } : {}) };
}
export const readPeople = (v: unknown): Person[] => (Array.isArray(v) ? v : []).flatMap((x) => readPerson(x) ?? []).slice(0, PEOPLE_MAX);

/** Days until their next birthday; the 29th of February is kept on the 28th in other years. */
export function birthdayIn(p: Person, today: string): number | null {
  if (!p.born) return null;
  const [m, d] = p.born.split('-').map(Number);
  for (let y = Number(today.slice(0, 4)); ; y++) {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const left = Math.round((Date.UTC(y, m - 1, Math.min(d, last)) - at(today)) / DAY_MS);
    if (left >= 0) return left;
  }
}
/** Days past the time to be in touch again; less than 0 while there is still time, null when not asked to be told. */
export const overdue = (p: Person, today: string): number | null => (p.every ? Math.round((at(today) - at(p.last ?? p.added)) / DAY_MS) - p.every : null);
/** Birthdays this week, then who has waited longest, then the rest by name. */
export function peopleNow(all: readonly Person[], today: string, locale: string): Person[] {
  const rank = (p: Person) => { const b = birthdayIn(p, today); if (b !== null && b <= 7) return b - 1000; const o = overdue(p, today); return o !== null && o >= 0 ? -Math.min(o, 900) : 1; };
  return [...all].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name, locale));
}
