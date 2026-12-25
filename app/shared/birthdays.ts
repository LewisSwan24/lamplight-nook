import type { GuestId } from './types';

/**
 * The neighbours' birthdays (plan-2.1.md K125), known once they have been to the shop. On the day one thing can be given:
 * (the four keepers have the days shared/calendar.ts gives them) good wishes, a small picture of one's own (K115), or bread one has baked (K65). Kept under `shop.town.birthdays`. Pure.
 */
export const BIRTHDAYS: Record<GuestId, string> = {
  baker: '05-18', postman: '10-09', mechanic: '11-21', granny: '02-12', student: '06-18', cook: '08-27', lodger: '01-19', florist: '02-26',
  organizer: '09-13', pupil: '07-04', bookkeeper: '12-08', dad: '03-27', editor: '10-28', mum: '07-22', bookseller: '12-06',
};
export const PRESENTS = ['wish', 'drawing', 'bread'] as const;
export type Present = (typeof PRESENTS)[number];
export type Birthday = { who: GuestId; day: string; gave: Present };
export const readBirthdays = (v: unknown): Birthday[] => (Array.isArray(v) ? v : []).filter((b): b is Birthday => !!b && b.who in BIRTHDAYS && PRESENTS.includes(b.gave) && typeof b.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.day)).map(({ who, day, gave }) => ({ who, day, gave }));
/** Whose it is today; no two share a day. */
export const neighbourBirthday = (day: string): GuestId | null => (Object.keys(BIRTHDAYS) as GuestId[]).find((g) => BIRTHDAYS[g] === day.slice(5)) ?? null;
/** The given, or null: it is not their day, or something was given already. */
export const given = (all: readonly Birthday[], who: string, gave: unknown, day: string): Birthday[] | null =>
  (neighbourBirthday(day) === who && PRESENTS.includes(gave as Present) && !all.some((b) => b.day === day) ? [...all, { who: who as GuestId, day, gave: gave as Present }] : null);
