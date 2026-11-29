import { dueOn, type BookId, type Loan } from './books';

/**
 * The bookshop's library card (plan-2.0.md J41): every book you have borrowed, newest first, with the day it went home
 * and the day it came back, or the day it is due while it is still out. Uncle Page has a word for the third, sixth and
 * tenth book. Pure, from the loans already kept.
 */

/** The books borrowed that Uncle Page marks with a word. */
export const CARD_MARKS = [3, 6, 10] as const;
export type CardMark = (typeof CARD_MARKS)[number];

export type CardRow = { book: BookId; day: string; back: string | null; due: string | null };

/** A row to each loan, newest first. */
export const cardRows = (loans: readonly Loan[]): CardRow[] =>
  [...loans].reverse().map((l) => ({ book: l.book, day: l.day, back: l.back ?? null, due: l.back ? null : dueOn(l) }));

/** The mark reached when the `count`th book is borrowed, if it is one. */
export const markOn = (count: number): CardMark | null => (CARD_MARKS as readonly number[]).includes(count) ? (count as CardMark) : null;
