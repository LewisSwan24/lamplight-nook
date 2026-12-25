/**
 * The short stories of the eight neighbours who had none (plan-2.1.md K359): three parts each, told on their page in the neighbours'
 * book, and a breakfast for the whole street once all of them are told. `desk.nearTales` keeps the day each part was told. Pure.
 */
export const NEAR_TELLERS = ['cook', 'lodger', 'organizer', 'pupil', 'bookkeeper', 'dad', 'editor', 'mum'] as const;
export type NearTeller = (typeof NEAR_TELLERS)[number];
export type NearTales = { told: Partial<Record<NearTeller, string[]>>; /** The day of the breakfast. */ feast?: string };
export const PARTS = 3;
/** Works done together before each part, and days between two parts, of anyone and of the same one. */
const WORKS = [4, 10, 18];
const [DAYS, DAYS_SAME] = [2, 5];
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const between = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);

export function readNearTales(v: unknown): NearTales {
  const t = (v && typeof v === 'object' ? v : {}) as Partial<NearTales>;
  const told = (t.told && typeof t.told === 'object' ? t.told : {}) as Record<string, unknown>;
  return { told: Object.fromEntries(NEAR_TELLERS.flatMap((w) => { const days = (Array.isArray(told[w]) ? (told[w] as unknown[]) : []).filter(dayOk).slice(0, PARTS); return days.length ? [[w, days]] : []; })), ...(dayOk(t.feast) ? { feast: t.feast } : {}) };
}
const last = (t: NearTales) => Object.values(t.told).flat().sort().at(-1);
export const allNear = (t: NearTales): boolean => NEAR_TELLERS.every((w) => (t.told[w]?.length ?? 0) >= PARTS);
/** Whether enough days have gone by for this one to go on. */
const rested = (t: NearTales, who: NearTeller, today: string): boolean => {
  const own = t.told[who] ?? [];
  const any = last(t);
  return own.length < PARTS && (!any || between(any, today) >= DAYS) && (!own.length || between(own.at(-1)!, today) >= DAYS_SAME);
};
/** Who has something to say today: one at a time, whoever has told least first. The organizer's last part waits for everyone else's. */
export function nearReady(t: NearTales, met: readonly string[], works: number, today: string): NearTeller | null {
  const others = NEAR_TELLERS.every((w) => w === 'organizer' || (t.told[w]?.length ?? 0) >= PARTS - 1);
  return NEAR_TELLERS.map((w, i) => ({ w, i, n: t.told[w]?.length ?? 0 })).filter(({ w, n }) => met.includes(w) && works >= WORKS[n] && rested(t, w, today) && (w !== 'organizer' || n < PARTS - 1 || others))
    .sort((a, b) => a.n - b.n || a.i - b.i)[0]?.w ?? null;
}
export const feastReady = (t: NearTales, today: string): boolean => !t.feast && allNear(t) && between(last(t)!, today) >= 1;
export function tellNear(t: NearTales, who: string, today: string): NearTales | null {
  if (who === 'feast') return feastReady(t, today) ? { ...t, feast: today } : null;
  const w = NEAR_TELLERS.find((x) => x === who);
  return w && rested(t, w, today) ? { ...t, told: { ...t.told, [w]: [...(t.told[w] ?? []), today] } } : null;
}
