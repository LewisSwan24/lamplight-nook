/** Hours worked for somebody (D9), and what they come to at so much an hour. Under `desk.worktime`. Sums in hundredths. Pure. */
export type Work = { /** w<time> */ id: string; who: string; what?: string; day: string; minutes: number };
export type Worktime = { list: Work[]; /** Begun and not over: the clock runs on with the shop closed. */ going?: { who: string; what?: string; from: number }; /** What an hour costs, by name. */ rates: Record<string, number>; /** Hours somebody paid for beforehand (D38), by name, each time they did. */ paid?: Record<string, Paid[]> };
export type Paid = { day: string; minutes: number };
const PAID_LONGEST = 1000 * 60;
const readPaid = (v: unknown): Paid[] => (Array.isArray(v) ? v : []).filter((p): p is Paid => dayOk(p?.day) && Number.isInteger(p.minutes) && p.minutes > 0 && p.minutes <= PAID_LONGEST).map(({ day, minutes }) => ({ day, minutes })).slice(-200);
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
  const paid = Object.entries(t.paid && typeof t.paid === 'object' ? t.paid : {}).map(([k, p]) => [k, readPaid(p)] as const).filter(([k, p]) => k && words(k, WORK_WHO) === k && p.length).slice(0, 300);
  return {
    ...(paid.length ? { paid: Object.fromEntries(paid) } : {}),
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
const theirs = (t: Worktime, who: string) => t.list.filter((w) => w.who === who).sort((a, b) => a.day.localeCompare(b.day));
const sumOf = (all: readonly { minutes: number }[]) => all.reduce((n, x) => n + x.minutes, 0);
const since = (paid: readonly Paid[]) => paid.map((p) => p.day).sort()[0];
/** Those who paid for hours beforehand, and what is left of them: all that was worked from the first day they did comes off. Below nothing, it was more than they paid for. */
export const paidFor = (t: Worktime): { who: string; paid: number; used: number; left: number }[] => Object.entries(t.paid ?? {}).map(([who, p]) => { const [paid, used] = [sumOf(p), sumOf(theirs(t, who).filter((w) => w.day >= since(p)))]; return { who, paid, used, left: paid - used }; });
/** Of each piece of work for one who paid beforehand, the minutes still to be paid for; null for anybody else. */
export function beyond(t: Worktime, who: string): Map<string, number> | null {
  const p = t.paid?.[who];
  if (!p) return null;
  let left = sumOf(p);
  return new Map(theirs(t, who).map((w) => {
    const off = w.day < since(p) ? 0 : Math.min(left, w.minutes);
    left -= off;
    return [w.id, w.minutes - off];
  }));
}
/** Somebody worked for in the last two weeks whose hours do not reach for another time like the last. */
export function paidLow(t: Worktime, today: string): { who: string; left: number } | null {
  const from = new Date(Date.parse(`${today}T00:00:00Z`) - 14 * 86_400_000).toISOString().slice(0, 10);
  return paidFor(t).filter((p) => { const last = theirs(t, p.who).at(-1); return last && last.day >= from && p.left < last.minutes; }).sort((a, b) => a.left - b.left)[0] ?? null;
}
/** Each one's hours and what they come to, the most first. The sum is of the hours as they are written on the bill, so that anybody can check it.
 * With `t`, what was paid for beforehand is not on the bill again: `bill` is the minutes that are. */
export function byWho(list: readonly Work[], rates: Readonly<Record<string, number>>, t?: Worktime): { who: string; minutes: number; bill?: number; sum: number | null }[] {
  const by = new Map<string, number>();
  for (const w of list) by.set(w.who, (by.get(w.who) ?? 0) + w.minutes);
  return [...by].map(([who, minutes]) => {
    const over = t && beyond(t, who);
    const bill = over ? list.reduce((n, w) => n + (w.who === who ? over.get(w.id) ?? 0 : 0), 0) : minutes;
    return { who, minutes, ...(over ? { bill } : {}), sum: rates[who] ? Math.round(hoursOf(bill) * rates[who]) : null };
  }).sort((a, b) => b.minutes - a.minutes);
}
const cell = (c: string) => `"${(/^[\s=+@-]/.test(c) ? `'${c}` : c).replaceAll('"', '""')}"`;
export const workCsv = (list: readonly Work[], heads: readonly string[]): string => [heads, ...list.map((w) => [w.day, w.who, w.what ?? '', String(hoursOf(w.minutes))])].map((r) => r.map(cell).join(',')).join('\r\n');
