/** What is for dinner (plan-2.1.md K119): three meals a day, by the day, under `desk.meals`. Pure. */
export const MEALS = 3;
export const MEAL_CHARS = 40;
export type Meals = Record<string, string[]>;
/** Two years and a bit; the oldest days go first. */
const DAYS_KEPT = 4000;
const DAY_MS = 86_400_000;
export function readMeals(v: unknown): Meals {
  const days = Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).flatMap(([day, of]): [string, string[]][] => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Array.isArray(of)) return [];
    const three = Array.from({ length: MEALS }, (_, i) => (typeof of[i] === 'string' ? [...(of[i] as string).trim()].slice(0, MEAL_CHARS).join('') : ''));
    return three.some(Boolean) ? [[day, three]] : [];
  });
  return Object.fromEntries(days.sort(([a], [b]) => (a < b ? -1 : 1)).slice(-DAYS_KEPT));
}
export const setMeal = (all: Meals, day: string, i: number, words: string): Meals => readMeals({ ...all, [day]: Array.from({ length: MEALS }, (_, n) => (n === i ? words : all[day]?.[n] ?? '')) });
/** What is written for a day, each with the name of its meal (plan-2.1.md K429). */
export const mealsOn = (all: Meals, day: string, names: readonly string[]): string[] => (all[day] ?? []).flatMap((m, i) => (m ? [`${names[i]} ${m}`] : []));
export const mondayOf = (day: string) => { const t = Date.parse(`${day}T00:00:00Z`); return new Date(t - ((new Date(t).getUTCDay() + 6) % 7) * DAY_MS).toISOString().slice(0, 10); };
export const weekDays = (monday: string) => Array.from({ length: 7 }, (_, i) => new Date(Date.parse(`${monday}T00:00:00Z`) + i * DAY_MS).toISOString().slice(0, 10));
/** Everything eaten at a meal before, the most often first. */
export function eaten(all: Meals, i: number): string[] {
  const n = new Map<string, number>();
  for (const of of Object.values(all)) if (of[i]) n.set(of[i], (n.get(of[i]) ?? 0) + 1);
  return [...n].sort((a, b) => b[1] - a[1]).map(([w]) => w);
}
/** Something eaten before and not this week, by chance. */
export function another(all: Meals, i: number, week: readonly string[], random: () => number = Math.random): string | null {
  const now = new Set(week.flatMap((d) => all[d] ?? []));
  const some = eaten(all, i).filter((w) => !now.has(w));
  return some.length ? some[Math.floor(random() * some.length)] : null;
}
