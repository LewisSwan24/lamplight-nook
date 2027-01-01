/** The moon as it really is on a day (plan-2.1.md K165). Pure. */
const DAY_MS = 86_400_000;
const MONTH = 29.530588861;
/** The mean new moon of 6 January 2000, 14:20 UTC, which the count starts from. */
const FIRST = Date.UTC(2000, 0, 6, 14, 20, 38);
const sin = (deg: number) => Math.sin(deg * Math.PI / 180);
/**
 * When the moon is new (a whole `k`) or full (a half): the mean month, put right by the largest terms of Meeus,
 * Astronomical Algorithms, chapter 49. The mean alone is out by up to fourteen hours, enough to name the wrong day; this by minutes.
 */
function truly(k: number): number {
  const full = k % 1 !== 0;
  const sun = 2.5534 + 29.1053567 * k;
  const moon = 201.5643 + 385.81693528 * k;
  const node = 160.7108 + 390.67050284 * k;
  const off = (full ? -0.40614 : -0.4072) * sin(moon) + (full ? 0.17302 : 0.17241) * sin(sun) + 0.0161 * sin(2 * moon) + 0.0104 * sin(2 * node) + 0.0074 * sin(moon - sun) - 0.0051 * sin(moon + sun);
  return FIRST + (MONTH * k + off) * DAY_MS;
}
/** The new moon `now` comes after, by its count. */
const since = (now: number): number => { let k = Math.floor((now - FIRST) / DAY_MS / MONTH) + 1; while (truly(k) > now) k--; return k; };
/** How far through its month, 0 to 1: 0 is new, a half is full. */
export const moonAt = (now: number): number => {
  const k = since(now);
  const [from, full, to] = [truly(k), truly(k + 0.5), truly(k + 1)];
  return now < full ? (now - from) / (full - from) / 2 : 0.5 + (now - full) / (to - full) / 2;
};
export const PHASES = ['new', 'crescent', 'firstQuarter', 'gibbous', 'full', 'waning', 'lastQuarter', 'old'] as const;
export type Phase = (typeof PHASES)[number];
export const phaseOf = (now: number): Phase => PHASES[Math.floor(moonAt(now) * 8 + 0.5) % 8];
/** When it is next full, or next new. */
export const nextMoon = (now: number, what: 'full' | 'new'): Date => {
  const k = since(now);
  return new Date(what === 'new' ? truly(k + 1) : truly(k + 0.5) > now ? truly(k + 0.5) : truly(k + 1.5));
};
/** Whether the evening of a day is the one nearest the full moon. */
export const fullOn = (day: Date): boolean => { const noon = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 12).getTime(); const d = nextMoon(noon, 'full').getTime() - noon; return d < DAY_MS; };
/** Whether a square of a disc `r` across from its middle is lit, as seen from the north: the light grows from the right. */
export function lit(at: number, r: number, dx: number, dy: number): boolean {
  const w = Math.sqrt(Math.max(0, r * r - dy * dy));
  const edge = Math.cos(2 * Math.PI * at) * w;
  return at < 0.5 ? dx > edge : dx < -edge;
}
