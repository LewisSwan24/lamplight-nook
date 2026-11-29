/**
 * Feeding the ducks (plan-2.0.md J35). The first time each day you go into the bakery, Auntie Olive gives you a bag of
 * bread crusts, enough for five handfuls; on the river street each click on the water scatters one. What is left
 * yesterday is not kept: a new day, a new bag. Pure: the bag as it is kept (`TownDays.crusts`); main/memory.ts writes it,
 * the renderer's riverlife.ts brings the ducks.
 */

/** Handfuls in a day's bag. */
export const HANDFULS = 5;

/** The day's bag: the day it was given and how many handfuls are left. */
export type Crusts = { day: string; left: number };

/** The bag as kept, or null if there is none or it is not one. */
export function readCrusts(raw: unknown): Crusts | null {
  if (!raw || typeof raw !== 'object') return null;
  const { day, left } = raw as Record<string, unknown>;
  if (typeof day !== 'string' || typeof left !== 'number' || !Number.isInteger(left) || left < 0) return null;
  return { day, left: Math.min(left, HANDFULS) };
}

/** Whether today's bag has been given. */
export const givenToday = (bag: Crusts | null | undefined, today: string): boolean => bag?.day === today;

/** Handfuls left in today's bag: none if it was yesterday's or there is none. */
export const crustsLeft = (bag: Crusts | null | undefined, today: string): number => (givenToday(bag, today) ? bag!.left : 0);

/** Today's bag, full; null if it has been given today already. */
export const giveCrusts = (bag: Crusts | null | undefined, today: string): Crusts | null =>
  givenToday(bag, today) ? null : { day: today, left: HANDFULS };

/** The bag with one handful fewer; null if there is none left today. */
export const scatterCrust = (bag: Crusts | null | undefined, today: string): Crusts | null =>
  crustsLeft(bag, today) > 0 ? { day: today, left: bag!.left - 1 } : null;
