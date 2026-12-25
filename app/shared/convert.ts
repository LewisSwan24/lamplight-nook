/** One unit into another (plan-2.1.md K113): each as so many of the first of its kind, temperature apart. Pure. */
export const UNITS = {
  length: { m: 1, km: 1000, cm: 0.01, mm: 0.001, li: 500, chi: 1 / 3, cun: 1 / 30, inch: 0.0254, foot: 0.3048, yard: 0.9144, mile: 1609.344 },
  weight: { g: 1, kg: 1000, t: 1_000_000, jin: 500, liang: 50, oz: 28.349523125, lb: 453.59237 },
  area: { m2: 1, km2: 1_000_000, ha: 10_000, mu: 10_000 / 15, ft2: 0.09290304, acre: 4046.8564224 },
  volume: { ml: 1, l: 1000, m3: 1_000_000, tsp: 5, tbsp: 15, cup: 240, gallon: 3785.411784 },
  speed: { kmh: 1, ms: 3.6, mph: 1.609344, knot: 1.852 },
  data: { mb: 1, kb: 1 / 1024, gb: 1024, tb: 1024 * 1024 },
  heat: { c: 1, f: 1, k: 1 },
} as const;
export type Kind = keyof typeof UNITS;
export const KINDS = Object.keys(UNITS) as Kind[];
export const unitsOf = (kind: Kind) => Object.keys(UNITS[kind]);
const toC = (n: number, u: string) => (u === 'f' ? ((n - 32) * 5) / 9 : u === 'k' ? n - 273.15 : n);
const fromC = (n: number, u: string) => (u === 'f' ? (n * 9) / 5 + 32 : u === 'k' ? n + 273.15 : n);
export function convert(kind: Kind, n: number, from: string, to: string): number {
  const all = UNITS[kind] as Record<string, number>;
  return Number((kind === 'heat' ? fromC(toC(n, from), to) : (n * all[from]) / all[to]).toPrecision(8));
}
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
/** Days from one to the other, and how many of them are weekdays (the first day not counted, the last one counted). */
export function between(from: string, to: string): { days: number; weekdays: number } {
  const [a, b] = [at(from), at(to)].sort((x, y) => x - y);
  const days = Math.round((b - a) / DAY_MS);
  let weekdays = Math.floor(days / 7) * 5;
  for (let i = days - (days % 7) + 1; i <= days; i++) if (new Date(a + i * DAY_MS).getUTCDay() % 6) weekdays++;
  return { days, weekdays };
}
export const daysOn = (from: string, n: number) => new Date(at(from) + n * DAY_MS).toISOString().slice(0, 10);
