import { momentOf, timeOk } from './when';

/**
 * What the label on the box says to take, and whether it has been taken (D4). Copied down by the user: the shop knows nothing of medicine and
 * never says what to do about one that was missed. Under `desk.pills`. Pure.
 */
export type Pill = {
  /** q<time> */ id: string; name: string; /** Whose, where it is not the user's own. */ who?: string; /** As the label has it, "1 片，饭后". */ dose?: string;
  /** At these hours, every day. */ at: string[]; /** The last day of it. */ until?: string;
  /** How many there are, and how many go at a time. */ left?: number; each: number;
  taken: { day: string; /** Which of the hours. */ at: string; /** When it really was. */ when: string }[];
};
export const [PILLS_MOST, PILL_CHARS, DOSE_CHARS, TIMES_MOST, TAKEN_MOST] = [40, 40, 60, 6, 1500];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
const some = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 1e5;
const round = (n: number) => Math.round(n * 100) / 100;
export function readPill(v: unknown): Omit<Pill, 'id'> | null {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<Pill>;
  const [name, who, dose] = [words(p.name, PILL_CHARS), words(p.who, 20), words(p.dose, DOSE_CHARS)];
  const at = [...new Set((Array.isArray(p.at) ? p.at : []).filter(timeOk))].sort().slice(0, TIMES_MOST);
  if (!name || !at.length) return null;
  const taken = (Array.isArray(p.taken) ? p.taken : []).filter((t) => dayOk(t?.day) && timeOk(t.at) && timeOk(t.when)).map((t) => ({ day: t.day, at: t.at, when: t.when })).slice(-TAKEN_MOST);
  return { name, ...(who ? { who } : {}), ...(dose ? { dose } : {}), at, ...(dayOk(p.until) ? { until: p.until } : {}), ...(some(p.left) ? { left: round(p.left) } : {}), each: some(p.each) && p.each > 0 ? round(p.each) : 1, taken };
}
export const readPills = (v: unknown): Pill[] => (Array.isArray(v) ? v : []).flatMap((x): Pill[] => { const p = readPill(x); return p && /^q\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...p }] : []; }).slice(0, PILLS_MOST);

export const goesOn = (p: Pick<Pill, 'until'>, day: string): boolean => !p.until || day <= p.until;
export const takenAt = (p: Pill, day: string, at: string) => p.taken.find((t) => t.day === day && t.at === at);
/** Ticked off with the hour it really was. The same one is never ticked twice: that is what the list is for. */
export function take(p: Pill, day: string, at: string, when: string): Pill | null {
  if (!p.at.includes(at) || takenAt(p, day, at)) return null;
  return { ...p, taken: [...p.taken, { day, at, when }].slice(-TAKEN_MOST), ...(p.left === undefined ? {} : { left: Math.max(0, round(p.left - p.each)) }) };
}
export function untake(p: Pill, day: string, at: string): Pill | null {
  const had = takenAt(p, day, at);
  return had ? { ...p, taken: p.taken.filter((t) => t !== had), ...(p.left === undefined ? {} : { left: round(p.left + p.each) }) } : null;
}
/** Every one of a day, by the hour. */
export const ofDay = (all: readonly Pill[], day: string): { pill: Pill; at: string; when?: string }[] => all.filter((p) => goesOn(p, day)).flatMap((pill) => pill.at.map((at) => { const t = takenAt(pill, day, at); return { pill, at, ...(t ? { when: t.when } : {}) }; })).sort((a, b) => a.at.localeCompare(b.at));
/** Whole days there is enough for; null when nobody said how many there are. */
export const daysLeft = (p: Pill): number | null => (p.left === undefined ? null : Math.floor(round(p.left / p.each) / p.at.length));
/** Enough for less than a week, and for less than it is still to go on. */
export function runsOut(p: Pill, today: string): boolean {
  const days = daysLeft(p);
  const still = p.until ? Math.round((Date.parse(p.until) - Date.parse(today)) / 86_400_000) + 1 : Infinity;
  return days !== null && still > 0 && days < Math.min(7, still);
}
export const pillsRinging = (all: readonly Pill[], from: number, to: number, today: string) => ofDay(all, today).filter((x) => { const t = momentOf(today, x.at); return !x.when && t > from && t <= to; });
export const pillWords = (p: Pick<Pill, 'who' | 'name' | 'dose'>): string => [p.who, p.name, p.dose].filter(Boolean).join(' ');
/** The last days as they really went, for a doctor who asks: a line a day, the ones not ticked left as a dash. */
export function record(p: Pill, today: string, days: number): string[] {
  const all = Array.from({ length: days }, (_, i) => new Date(Date.parse(`${today}T00:00:00Z`) - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10));
  const first = p.taken[0]?.day ?? today;
  return all.filter((d) => d >= first && goesOn(p, d)).map((d) => `${d}  ${p.at.map((at) => takenAt(p, d, at)?.when ?? '\u2013').join('  ')}`);
}
