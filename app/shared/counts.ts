/**
 * Days counted down to (plan-2.1.md K60): an exam, a birthday, the day something is due. Kept on the desk
 * (`desk.counts`). One that comes every year turns to the next once it is over. Pure.
 */
import { lunarOf, nextLunar } from './lunar';

export const COUNT_CHARS = 30;
export const MAX_COUNTS = 30;
export type CountDay = { id: string; name: string; day: string; yearly?: boolean; /** Every year on the same day of the lunar calendar (plan-2.1.md K382). */ lunar?: true };

const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const real = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(at(v));
const nameOf = (v: unknown) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, COUNT_CHARS).join('') : '');

export const cleanCount = (id: string, c: { name?: unknown; day?: unknown; yearly?: unknown; lunar?: unknown }): CountDay | null => {
  const name = nameOf(c.name);
  return name && real(c.day) ? { id, name, day: c.day, ...(c.yearly === true || c.lunar === true ? { yearly: true } : {}), ...(c.lunar === true ? { lunar: true as const } : {}) } : null;
};
export const readCounts = (raw: unknown): CountDay[] => (Array.isArray(raw) ? raw : [])
  .flatMap((c) => { const x = /^d\d{1,16}$/.test(String(c?.id)) ? cleanCount(c.id, c) : null; return x ? [x] : []; }).slice(0, MAX_COUNTS);

/** The day it falls on next: its own, or for a yearly one the next from today. The 29th of February is the 28th in other years. */
export function nextOf(c: CountDay, today: string): string {
  if (!c.yearly || c.day >= today) return c.day;
  if (c.lunar) return nextLunar(lunarOf(c.day), today);
  const [, m, d] = c.day.split('-').map(Number);
  for (let y = Number(today.slice(0, 4)); ; y++) {
    const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const day = new Date(Date.UTC(y, m - 1, Math.min(d, last))).toISOString().slice(0, 10);
    if (day >= today) return day;
  }
}
export type Counted = CountDay & { next: string; /** Days from today: 0 today, less than 0 over. */ left: number };
/** What is to come, the nearest first, then what is over, the latest first. */
export function counted(list: readonly CountDay[], today: string): Counted[] {
  const all = list.map((c) => { const next = nextOf(c, today); return { ...c, next, left: Math.round((at(next) - at(today)) / DAY_MS) }; });
  return [...all.filter((c) => c.left >= 0).sort((a, b) => a.left - b.left), ...all.filter((c) => c.left < 0).sort((a, b) => b.left - a.left)];
}
