import { BOOK_IDS, bookOf, CUBBIES, PER_CUBBY, type BookId, type Cubby, type Topic } from './books';
import { addDays, BUYERS, CLOSES, daysBetween, nextBuyer, OPENS, type FlowerSale } from './flowers';
import type { GuestId } from './types';

/**
 * Neighbours in the river street's shops (plan-2.0.md J33). Now and then one comes into the bookshop, has a word with
 * Uncle Page and buys a book off the shelf, one to their taste if there is one; that copy is gone from its cubby until
 * another comes in RESTOCK_DAYS later. With nothing on the shelf for them, they browse and go. In the flower shop, once
 * the day's flowers are sold (J12), an old neighbour still drops in now and then for a word with Fern. Who comes is set
 * by the day and the visits so far, the same on every computer. Pure.
 */
export const BOOK_BUYERS = ['granny', 'student', 'mechanic', 'baker', 'postman', 'florist'] as const satisfies readonly GuestId[];
export type BookBuyer = (typeof BOOK_BUYERS)[number];
/** What each likes to read, first choice first. */
export const TASTES: Record<BookBuyer, readonly Topic[]> = {
  granny: ['history', 'poetry', 'philosophy'],
  student: ['science', 'novels', 'philosophy'],
  mechanic: ['travel', 'science'],
  baker: ['food', 'children', 'novels'],
  postman: ['travel', 'nature', 'poetry'],
  florist: ['nature', 'art', 'poetry'],
};
export const BOOK_OPENS = 9;
export const BOOK_CLOSES = 19;
export const BOOK_VISITS_A_DAY = 3;
/** A sold book's copy is back on the shelf this many days later. */
export const RESTOCK_DAYS = 3;
/** Visits are kept for a week: long enough to count today's and to know what is off the shelf. */
export const SALES_KEPT = 7;
/** At most this many drop in on Fern a day, once her flowers are sold. */
export const DROP_INS_A_DAY = 2;

/** Who came into the bookshop on `day`, and the book they bought, or null if they only looked. */
export type BookSale = { day: string; who: BookBuyer; book: BookId | null };

/** A small number from a day and a count, the same everywhere. */
function hash(day: string, n: number): number {
  let h = n * 40503 + 17;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0;
  h ^= h >>> 15;
  return ((Math.imul(h, 2246822519) >>> 0) ^ (h >>> 13)) >>> 0;
}

/** The books sold and not yet replaced on `day`. */
export const offShelf = (sales: readonly BookSale[], day: string): Set<BookId> =>
  new Set(sales.filter((s) => s.book && daysBetween(s.day, day) < RESTOCK_DAYS).map((s) => s.book!));
export const restockOn = (sale: BookSale): string => addDays(sale.day, RESTOCK_DAYS);

/**
 * The next neighbour into the bookshop and the book they buy (null: they browse): while it is open, up to
 * BOOK_VISITS_A_DAY a day, someone who has not been in today. Never the book at home (`lent`) or one sold and not back.
 * The books Uncle Page has just collected (`first`, plan-2.0.md J37) are looked through first.
 */
export function nextBookVisit(at: { day: string; hour: number }, sales: readonly BookSale[], cubbies: readonly Cubby[], lent: BookId | null, first: readonly BookId[] = []): { who: BookBuyer; book: BookId | null } | null {
  if (at.hour < BOOK_OPENS || at.hour >= BOOK_CLOSES) return null;
  const today = sales.filter((s) => s.day === at.day);
  if (today.length >= BOOK_VISITS_A_DAY) return null;
  const came = new Set(today.map((s) => s.who));
  const waiting = BOOK_BUYERS.filter((b) => !came.has(b));
  const who = waiting[hash(at.day, today.length) % waiting.length];
  const gone = offShelf(sales, at.day);
  const all = cubbies.slice(0, CUBBIES).flatMap((c) => c.books.slice(0, PER_CUBBY)).filter((b) => b !== lent && !gone.has(b));
  const fresh = all.filter((b) => first.includes(b));
  const there = fresh.length ? fresh : all;
  const liked = TASTES[who].map((t) => there.filter((b) => bookOf(b).topic === t)).find((l) => l.length) ?? [];
  const from = liked.length ? liked : there;
  return { who, book: from.length ? from[hash(at.day, today.length + 7) % from.length] : null };
}

/** The visits after one more, those older than a week let go of. */
export const withBookSale = (sales: readonly BookSale[], sale: BookSale): BookSale[] =>
  [...sales, sale].filter((s) => daysBetween(s.day, sale.day) < SALES_KEPT);

/** The visits read back from the shop's file: each kept only if it is whole. */
export function readBookSales(v: unknown): BookSale[] {
  if (!Array.isArray(v)) return [];
  return v.filter((s): s is BookSale => !!s && typeof s.day === 'string' && BOOK_BUYERS.includes(s.who) && (s.book === null || BOOK_IDS.includes(s.book)))
    .map((s) => ({ day: s.day, who: s.who, book: s.book }));
}

/**
 * Someone dropping in on Fern for a word (null: nobody): only while the shop is open and nobody will come for flowers
 * any more today, up to DROP_INS_A_DAY, someone who has not bought or dropped in today. `dropped`: who has, today.
 */
export function nextDropIn(at: { day: string; hour: number }, sales: readonly FlowerSale[], dropped: readonly GuestId[]): GuestId | null {
  if (at.hour < OPENS || at.hour >= CLOSES || dropped.length >= DROP_INS_A_DAY || nextBuyer(at, sales)) return null;
  const bought = new Set(sales.filter((s) => s.day === at.day).map((s) => s.who));
  const free = BUYERS.filter((b) => !bought.has(b) && !dropped.includes(b));
  return free.length ? free[hash(at.day, 11 + dropped.length) % free.length] : null;
}
