/** Letters to oneself (plan-2.1.md K132): sealed the day they are written, and not to be read before the day on them. Under `desk.later`. Pure. */
export type Later = { /** f<time> */ id: string; text: string; day: string; open: string; /** Opened already. */ read?: true };
export const LATER_MAX = 60;
export const LATER_CHARS = 3000;
const real = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export const readLater = (v: unknown): Later[] => (Array.isArray(v) ? v : []).flatMap((l): Later[] => {
  const text = typeof l?.text === 'string' ? l.text.trim().slice(0, LATER_CHARS) : '';
  return text && /^f\d{1,16}$/.test(String(l.id)) && real(l.day) && real(l.open) ? [{ id: l.id, text, day: l.day, open: l.open, ...(l.read === true ? { read: true as const } : {}) }] : [];
}).slice(0, LATER_MAX);
/** The day so many months on; the last of the month when it is shorter. */
export function monthsOn(day: string, months: number): string {
  const [y, m, d] = day.split('-').map(Number);
  const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}
/** Come, and not opened yet. */
export const arrived = (all: readonly Later[], today: string): Later[] => all.filter((l) => !l.read && l.open <= today);
