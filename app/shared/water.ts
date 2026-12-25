/** Glasses of water a day (plan-2.1.md K158), under `desk.water`: how many are meant, and how many there were by the day. Pure. */
export type Water = { goal: number; days: Record<string, number> };
export const GLASSES_MOST = 20;
const KEPT = 4000;
export const readWater = (v: unknown): Water => {
  const w = (v && typeof v === 'object' ? v : {}) as Partial<Water>;
  const ok = (n: unknown): n is number => Number.isInteger(n) && (n as number) > 0 && (n as number) <= GLASSES_MOST;
  const days = Object.entries(w.days && typeof w.days === 'object' ? w.days : {}).filter(([d, n]) => /^\d{4}-\d{2}-\d{2}$/.test(d) && ok(n)).sort(([a], [b]) => (a < b ? -1 : 1)).slice(-KEPT);
  return { goal: ok(w.goal) ? w.goal : 6, days: Object.fromEntries(days) };
};
export const lastWeek = (w: Water, today: string) => Array.from({ length: 7 }, (_, i) => { const day = new Date(Date.parse(`${today}T00:00:00Z`) - (6 - i) * 86_400_000).toISOString().slice(0, 10); return { day, n: w.days[day] ?? 0 }; });
