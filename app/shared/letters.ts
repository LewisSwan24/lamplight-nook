/**
 * Letters from Miss Willow (plan-2.1.md K24), who taught the street's children to write and now lives by the sea. One at
 * a time: each is answered with one of three replies, and the next comes a few days later and begins with a word on
 * that reply. The words are in the locales (`ui.letters`); kept are the day and the reply. Pure.
 */
export const LETTERS = 10;
export const REPLIES = 3;
export const WAIT_DAYS = 3;
/** The first come once the old neighbours have begun to write (the year's August); from this one on the bell rings again. */
const FROM_CHAPTER = 8;
const BELL_LETTER = 6;
const BELL_CHAPTER = 12;

export type Answer = { day: string; reply: number };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const readAnswers = (v: unknown): Answer[] =>
  (Array.isArray(v) ? v : []).filter((a) => a && DAY.test(a.day) && Number.isInteger(a.reply) && a.reply >= 0 && a.reply < REPLIES).map((a) => ({ day: a.day, reply: a.reply })).slice(0, LETTERS);

/** Which letter waits for an answer on `today` (0 is the first), with this many chapters of the year told; null when none does. */
export function letterWaiting(answers: readonly Answer[], chapters: number, today: string): number | null {
  const n = answers.length;
  if (n >= LETTERS || chapters < (n >= BELL_LETTER ? BELL_CHAPTER : FROM_CHAPTER)) return null;
  const last = answers.at(-1);
  return !last || (Date.parse(`${today}T00:00:00Z`) - Date.parse(`${last.day}T00:00:00Z`)) / 86_400_000 >= WAIT_DAYS ? n : null;
}
