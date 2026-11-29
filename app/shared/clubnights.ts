/**
 * The evenings you sat in at the book club (plan-2.0.md J42): a Friday each, the book that night and how you answered
 * when asked whether you had read it. Kept for the town record. Pure.
 */

/** The book club meets on Fridays (Sunday is 0). */
export const CLUB_DAY = 5;
export const CLUB_ANSWERS = ['read', 'half', 'not'] as const;
export type ClubAnswer = (typeof CLUB_ANSWERS)[number];
export type ClubNight = { day: string; book: string | null; answer: ClubAnswer };
/** A year of Fridays. */
export const NIGHTS_KEPT = 52;

const isFriday = (day: string) => new Date(`${day}T12:00`).getDay() === CLUB_DAY;

/** The log with one more evening, or null if it is not a Friday, the answer is not one, or that evening is in already. */
export function withNight(log: readonly ClubNight[], night: ClubNight): ClubNight[] | null {
  if (!isFriday(night.day) || !CLUB_ANSWERS.includes(night.answer) || log.some((n) => n.day === night.day)) return null;
  return [...log, { day: night.day, book: night.book, answer: night.answer }].slice(-NIGHTS_KEPT);
}

/** The log read back from the shop's file: only whole evenings. */
export function readNights(v: unknown): ClubNight[] {
  if (!Array.isArray(v)) return [];
  return v.filter((n): n is ClubNight => !!n && typeof n.day === 'string' && CLUB_ANSWERS.includes(n.answer) && (n.book === null || typeof n.book === 'string'))
    .map((n) => ({ day: n.day, book: n.book, answer: n.answer }));
}
