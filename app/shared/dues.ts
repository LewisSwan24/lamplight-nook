import { monthsOn } from './later';

/** What has to be paid again and again, and what runs out one day (plan-2.1.md K374), under `desk.bills`. Pure. */
export const DUE_EVERY = ['week', 'month', 'quarter', 'half', 'year'] as const;
export type DueEvery = (typeof DUE_EVERY)[number];
export const DUE_BEFORE = [0, 1, 3, 7, 14, 30, 60, 90] as const;
export type Due = {
  /** u<time> */ id: string; text: string; /** The next day it is due, or the day it runs out. */ day: string;
  /** Only for what is paid again. */ every?: DueEvery; /** The day of the month it began with, so that the 31st comes back after a short month. */ on?: number;
  /** In hundredths. */ sum?: number; /** Told from so many days before. */ before: number;
};
export const [DUES_MOST, DUE_CHARS] = [200, 60];
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export function readDue(v: unknown): Omit<Due, 'id'> | null {
  const d = (v && typeof v === 'object' ? v : {}) as Partial<Due>;
  const text = typeof d.text === 'string' ? [...d.text.replace(/\s+/g, ' ').trim()].slice(0, DUE_CHARS).join('') : '';
  if (!text || !dayOk(d.day)) return null;
  const every = DUE_EVERY.find((e) => e === d.every);
  return { text, day: d.day, before: DUE_BEFORE.find((b) => b === d.before) ?? 3, ...(every ? { every, on: Number.isInteger(d.on) && d.on! >= 1 && d.on! <= 31 ? d.on : Number(d.day.slice(8)) } : {}), ...(Number.isInteger(d.sum) && d.sum! > 0 && d.sum! <= 1e9 ? { sum: d.sum } : {}) };
}
export const readBills = (v: unknown): Due[] => (Array.isArray(v) ? v : []).flatMap((x): Due[] => { const d = readDue(x); return d && /^u\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...d }] : []; }).slice(0, DUES_MOST);
const MONTHS: Record<Exclude<DueEvery, 'week'>, number> = { month: 1, quarter: 3, half: 6, year: 12 };
export function nextDay(d: Pick<Due, 'day' | 'every' | 'on'>): string {
  if (d.every === 'week') return new Date(Date.parse(`${d.day}T00:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10);
  const to = monthsOn(`${d.day.slice(0, 8)}01`, MONTHS[d.every!]);
  const last = Number(monthsOn(`${to.slice(0, 8)}01`, 1) && new Date(Date.UTC(Number(to.slice(0, 4)), Number(to.slice(5, 7)), 0)).getUTCDate());
  return `${to.slice(0, 8)}${String(Math.min(d.on ?? Number(d.day.slice(8)), last)).padStart(2, '0')}`;
}
/** Paid: it moves on to the next time after the one that was due. */
export const paid = (all: readonly Due[], id: string): Due[] => all.map((d) => (d.id === id && d.every ? { ...d, day: nextDay(d) } : d));
export const daysTo = (day: string, today: string) => Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
export const dueSoon = (all: readonly Due[], today: string): Due[] => all.filter((d) => daysTo(d.day, today) <= d.before).sort((a, b) => a.day.localeCompare(b.day));
/** What all of it comes to in an ordinary month and in a year, in hundredths. */
export function inAll(all: readonly Due[]): { month: number; year: number } {
  const year = all.reduce((n, d) => n + (d.sum && d.every ? d.sum * (d.every === 'week' ? 52 : 12 / MONTHS[d.every]) : 0), 0);
  return { month: Math.round(year / 12), year: Math.round(year) };
}
