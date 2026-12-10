import { HOLIDAYS, type Holiday } from './holidays';
import { GUESTS, type GuestId } from './types';

/**
 * The shop's guestbook (plan-2.0.md J47): a book on the home shop's counter. A neighbour who comes in, or whose kind of
 * work the shop has just finished, writes one line in it that day, from their own handful (ui.guestbook.lines); in a
 * festival's days the first line they write is for the festival (ui.guestbook.holidays). Pure: who may write, which
 * line, and the book by day. main/memory.ts keeps it, ui/guestbook.ts shows it, ui/chronicle.ts has a page of it.
 */
export type GuestbookEntry = { day: string; who: GuestId; n: number; holiday?: Holiday };

/** How many lines each neighbour has to write from, and each festival. */
export const GUESTBOOK_LINES = 4;
export const HOLIDAY_LINES = 3;
/** A festival line written within this many days is this festival's, not a year ago's. */
const FESTIVAL_DAYS = 40;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
const isGuest = (who: unknown): who is GuestId => (GUESTS as readonly unknown[]).includes(who);
const sound = (e: unknown): e is GuestbookEntry => {
  const x = e as GuestbookEntry;
  if (!x || typeof x !== 'object' || !DAY.test(String(x.day)) || !isGuest(x.who) || !Number.isInteger(x.n)) return false;
  if (x.holiday === undefined) return x.n >= 0 && x.n < GUESTBOOK_LINES;
  return HOLIDAYS.includes(x.holiday) && x.n >= 0 && x.n < HOLIDAY_LINES;
};

export function readGuestbook(raw: unknown): GuestbookEntry[] {
  return Array.isArray(raw) ? raw.filter(sound).map(({ day, who, n, holiday }) => (holiday ? { day, who, n, holiday } : { day, who, n })) : [];
}

export const signedToday = (book: readonly GuestbookEntry[], who: GuestId, day: string) => book.some((e) => e.who === who && e.day === day);

/** A small number from a name, so each neighbour starts their handful at a different line. */
const seed = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const daysBetween = (a: string, b: string) => (Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000;

/**
 * The line `who` writes on `day`: the festival's, if it is one and they have not written for it yet; otherwise the next of
 * their own, going round them all before one comes again.
 */
export function lineFor(book: readonly GuestbookEntry[], who: GuestId, day: string, holiday: Holiday | null): { n: number; holiday?: Holiday } {
  const mine = book.filter((e) => e.who === who);
  if (holiday && !mine.some((e) => e.holiday === holiday && daysBetween(e.day, day) < FESTIVAL_DAYS)) {
    return { n: seed(who + holiday) % HOLIDAY_LINES, holiday };
  }
  const own = mine.filter((e) => !e.holiday).length;
  return { n: (seed(who) + own) % GUESTBOOK_LINES };
}

/** The book with `who`'s line for `day` written in, or null if they have written today or cannot. */
export function sign(book: readonly GuestbookEntry[], who: GuestId, day: string, holiday: Holiday | null): GuestbookEntry[] | null {
  if (!isGuest(who) || !DAY.test(day) || signedToday(book, who, day)) return null;
  return [...book, { day, who, ...lineFor(book, who, day, holiday) }];
}

/** The book a day to a page, the oldest first and the newest last. */
export function guestbookPages(book: readonly GuestbookEntry[]): { day: string; entries: GuestbookEntry[] }[] {
  const days = [...new Set(book.map((e) => e.day))].sort();
  return days.map((day) => ({ day, entries: book.filter((e) => e.day === day) }));
}
