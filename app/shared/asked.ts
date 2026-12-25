/**
 * A question for a neighbour (plan-2.1.md K105): one a day in the whole town, six for each of them, in order (the last three since K339). What was
 * asked stays on their page. In the shop's file, under `shop.town.asked`: the days, by neighbour. Pure.
 */
export const QUESTIONS = 6;
export type Asked = Partial<Record<string, string[]>>;
export function readAsked(raw: unknown): Asked {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(Object.entries(o).flatMap(([who, days]) => {
    const kept = (Array.isArray(days) ? days : []).filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, QUESTIONS);
    return kept.length ? [[who, kept]] : [];
  }));
}
export const askedToday = (a: Asked, today: string) => Object.values(a).some((days) => days!.includes(today));
/** Asked today; null when today's question was asked already, or this neighbour has answered them all. */
export function ask(a: Asked, who: string, today: string): Asked | null {
  const days = a[who] ?? [];
  return askedToday(a, today) || days.length >= QUESTIONS ? null : { ...a, [who]: [...days, today] };
}
