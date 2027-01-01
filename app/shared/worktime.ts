/** Hours worked for somebody (D9), and what they come to at so much an hour. Under `desk.worktime`. Sums in hundredths. Pure. */
export type Work = { /** w<time> */ id: string; who: string; what?: string; day: string; minutes: number };
export type Worktime = { list: Work[]; /** Begun and not over: the clock runs on with the shop closed. */ going?: { who: string; what?: string; from: number }; /** What an hour costs, by name. */ rates: Record<string, number> };
export const [WORK_MOST, WORK_WHO, WORK_WHAT, WORK_LONGEST] = [5000, 30, 80, 24 * 60];
export const emptyWorktime = (): Worktime => ({ list: [], rates: {} });
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export function readWork(v: unknown): Omit<Work, 'id'> | null {
  const w = (v && typeof v === 'object' ? v : {}) as Partial<Work>;
  const [who, what, minutes] = [words(w.who, WORK_WHO), words(w.what, WORK_WHAT), typeof w.minutes === 'number' ? Math.round(w.minutes) : 0];
  return who && dayOk(w.day) && minutes > 0 && minutes <= WORK_LONGEST ? { who, ...(what ? { what } : {}), day: w.day, minutes } : null;
}
export function readWorktime(v: unknown): Worktime {
  const t = (v && typeof v === 'object' ? v : {}) as Partial<Worktime>;
  const g = t.going;
  const who = words(g?.who, WORK_WHO);
  const what = words(g?.what, WORK_WHAT);
  return {
    list: (Array.isArray(t.list) ? t.list : []).flatMap((x): Work[] => { const w = readWork(x); return w && /^w\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...w }] : []; }).slice(-WORK_MOST),
    ...(g && who && Number.isFinite(g.from) && g.from > 0 ? { going: { who, ...(what ? { what } : {}), from: g.from } } : {}),
    rates: Object.fromEntries(Object.entries(t.rates && typeof t.rates === 'object' ? t.rates : {}).filter(([k, n]) => words(k, WORK_WHO) === k && k && Number.isInteger(n) && n > 0 && n <= 1e8).slice(0, 300)),
  };
}
/** The clock stopped, on the day it was begun: to the nearest minute, one at least and a day at most. */
export const stopped = (g: NonNullable<Worktime['going']>, now: number, dayOf: (at: number) => string): Omit<Work, 'id'> => ({ who: g.who, ...(g.what ? { what: g.what } : {}), day: dayOf(g.from), minutes: Math.min(WORK_LONGEST, Math.max(1, Math.round((now - g.from) / 60_000))) });
export const inMonth = (list: readonly Work[], month: string): Work[] => list.filter((w) => w.day.startsWith(`${month}-`)).sort((a, b) => a.day.localeCompare(b.day));
/** Hours to two places, as they are put on a bill. */
export const hoursOf = (minutes: number): number => Math.round((minutes / 60) * 100) / 100;
/** Each one's hours and what they come to, the most first. The sum is of the hours as they are written on the bill, so that anybody can check it. */
export function byWho(list: readonly Work[], rates: Readonly<Record<string, number>>): { who: string; minutes: number; sum: number | null }[] {
  const by = new Map<string, number>();
  for (const w of list) by.set(w.who, (by.get(w.who) ?? 0) + w.minutes);
  return [...by].map(([who, minutes]) => ({ who, minutes, sum: rates[who] ? Math.round(hoursOf(minutes) * rates[who]) : null })).sort((a, b) => b.minutes - a.minutes);
}
const cell = (c: string) => `"${(/^[\s=+@-]/.test(c) ? `'${c}` : c).replaceAll('"', '""')}"`;
export const workCsv = (list: readonly Work[], heads: readonly string[]): string => [heads, ...list.map((w) => [w.day, w.who, w.what ?? '', String(hoursOf(w.minutes))])].map((r) => r.map(cell).join(',')).join('\r\n');
