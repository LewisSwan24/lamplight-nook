/** The moon as it really is on a day (plan-2.1.md K165). Pure. */
const MONTH = 29.530588853;
const DAY_MS = 86_400_000;
/** A new moon to count from: 6 January 2000, 18:14 UTC. */
const NEW = Date.UTC(2000, 0, 6, 18, 14);
/** How far through its month, 0 to 1: 0 is new, a half is full. */
export const moonAt = (now: number): number => { const m = ((now - NEW) / DAY_MS / MONTH) % 1; return m < 0 ? m + 1 : m; };
export const PHASES = ['new', 'crescent', 'firstQuarter', 'gibbous', 'full', 'waning', 'lastQuarter', 'old'] as const;
export type Phase = (typeof PHASES)[number];
export const phaseOf = (now: number): Phase => PHASES[Math.floor(moonAt(now) * 8 + 0.5) % 8];
/** When it is next full, or next new. */
export const nextMoon = (now: number, what: 'full' | 'new'): Date => { const left = ((what === 'full' ? 0.5 : 1) - moonAt(now) + 1) % 1; return new Date(now + left * MONTH * DAY_MS); };
/** Whether the evening of a day is the one nearest the full moon. */
export const fullOn = (day: Date): boolean => { const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).getTime(); const d = nextMoon(noon, 'full').getTime() - noon; return d < DAY_MS; };
/** Whether a square of a disc `r` across from its middle is lit, as seen from the north: the light grows from the right. */
export function lit(at: number, r: number, dx: number, dy: number): boolean {
  const w = Math.sqrt(Math.max(0, r * r - dy * dy));
  const edge = Math.cos(2 * Math.PI * at) * w;
  return at < 0.5 ? dx > edge : dx < -edge;
}
