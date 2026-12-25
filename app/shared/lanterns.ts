/**
 * Lanterns on the river (plan-2.1.md K36): of an evening you write a wish, light a lantern and set it on the water, one a
 * night. Two weeks later it is back at the dock, and asks how the wish went: it came true, it goes out again for another
 * two weeks, or it is let go. Pure: the lanterns as kept (`TownDays.lanterns`), and which one is back.
 */
export const LANTERN_KINDS = ['lantern', 'moonlantern'] as const;
export type LanternKind = (typeof LANTERN_KINDS)[number];
export const WISH_CHARS = 80;
export const BACK_DAYS = 14;
const MAX = 200;
export const LANTERN_ANSWERS = ['true', 'again', 'go'] as const;
export type LanternAnswer = (typeof LANTERN_ANSWERS)[number];
/** `day` it was first set out, `back` when it comes back next; `end` when it was over and how. */
export type Lantern = { day: string; kind: LanternKind; wish: string; back: string; end?: { day: string; how: 'true' | 'go' } };

const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const later = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + BACK_DAYS * 86_400_000).toISOString().slice(0, 10);

export const readLanterns = (raw: unknown): Lantern[] => (Array.isArray(raw) ? raw : []).flatMap((l): Lantern[] => {
  if (!dayOk(l?.day) || !dayOk(l.back) || typeof l.wish !== 'string' || !l.wish.trim()) return [];
  const end = dayOk(l.end?.day) && (l.end.how === 'true' || l.end.how === 'go') ? { day: l.end.day, how: l.end.how as 'true' | 'go' } : undefined;
  return [{ day: l.day, kind: LANTERN_KINDS.includes(l.kind) ? l.kind : 'lantern', wish: [...l.wish.trim()].slice(0, WISH_CHARS).join(''), back: l.back, ...(end ? { end } : {}) }];
}).slice(-MAX);

export const floatedOn = (list: readonly Lantern[], day: string) => list.find((l) => l.day === day);
/** The one that has been back longest and not answered. */
export const lanternBack = (list: readonly Lantern[], today: string) => list.find((l) => !l.end && l.back <= today) ?? null;

/** One set out tonight, or null when tonight's is out already or the paper is empty. */
export function floatLantern(list: readonly Lantern[], kind: unknown, wish: unknown, today: string): Lantern[] | null {
  if (floatedOn(list, today)) return null;
  const next = readLanterns([...list, { day: today, kind, wish, back: later(today) }]);
  return next.some((l) => l.day === today) ? next : null;
}

export function answerLantern(list: readonly Lantern[], day: string, answer: unknown, today: string): Lantern[] | null {
  const l = list.find((x) => x.day === day && !x.end && x.back <= today);
  if (!l || !LANTERN_ANSWERS.includes(answer as LanternAnswer)) return null;
  return list.map((x) => (x !== l ? x : answer === 'again' ? { ...x, back: later(today) } : { ...x, end: { day: today, how: answer as 'true' | 'go' } }));
}
