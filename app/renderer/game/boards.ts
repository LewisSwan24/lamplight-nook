import { fill } from '../../shared/i18n';
import { daysBetween, shelfOn, type FlowerId } from '../../shared/flowers';
import type { Holiday } from '../../shared/holidays';
import { restockOn, type BookSale } from '../../shared/rivervisits';
import { RIVER } from './town';

/**
 * The little blackboards on the pavement outside the river street's two shops (plan-2.0.md J36). Each keeper chalks a
 * line on theirs for the day: the festival's if it is one, else the flowers that came in today, or the book sold three
 * days ago that is back on the shelf, or a book off the shelf picked for the day. Clicked, the street's note reads it.
 * Pure: where the boards stand and what is on them; StreetScene.ts draws them (scripts/art/boards.py), main.ts says it.
 */

export const BOARDS = ['flowershop', 'bookshop'] as const;
export type BoardShop = (typeof BOARDS)[number];

/** A board's size, and where each stands on the river street's own picture (its top-left): on the pavement. */
export const BOARD = { w: 14, h: 18 } as const;
export const BOARD_AT: Record<BoardShop, { x: number; y: number }> = {
  // Past the flower shop's corner; between the bookshop's flowerpot and the lamp.
  flowershop: { x: 268, y: 112 },
  bookshop: { x: 470, y: 112 },
};

/** Which board is under a point in the town, if any. */
export function boardAt(x: number, y: number): BoardShop | null {
  return BOARDS.find((b) => {
    const at = BOARD_AT[b];
    return x >= RIVER.x + at.x && x < RIVER.x + at.x + BOARD.w && y >= at.y && y < at.y + BOARD.h;
  }) ?? null;
}

/** The kinds of flower that came in on `day`, each once, in the stand's order. */
export function freshOn(day: string): FlowerId[] {
  const came = shelfOn(day, []).flatMap((v) => (v.bunch?.came === day ? [v.bunch.flower] : []));
  return [...new Set(came)];
}

/** The book sold that is back on the shelf on `day` (J33), if any. */
export const backOn = (day: string, sales: readonly BookSale[]): string | null =>
  sales.find((s) => s.book !== null && restockOn(s) === day)?.book ?? null;

/** What a board has to go on for the day. */
export type BoardDay = {
  day: string; holiday: Holiday | null; fresh: FlowerId[]; back: string | null; shelf: readonly string[];
  /** The book club meets tonight (plan-2.0.md J39), and the guide's book if it is known. */
  club?: { title: string | null } | null;
};

/** `ui.boards`: what the note says before the line, and each shop's lines. */
export type BoardStrings = {
  say: Record<BoardShop, string>;
  flowershop: { fresh: string; none: string; holiday: Record<Holiday, string> };
  bookshop: { back: string; pick: string; none: string; club: string; clubAny: string; holiday: Record<Holiday, string> };
};

/** The line chalked on a shop's board for the day. `names` gives each thing's name, `list` joins several. */
export function boardLine(shop: BoardShop, d: BoardDay, S: BoardStrings,
  names: { flower: (id: FlowerId) => string; book: (id: string) => string }, list: (xs: string[]) => string): string {
  if (d.holiday) return S[shop].holiday[d.holiday];
  if (shop === 'flowershop') return d.fresh.length ? fill(S.flowershop.fresh, { flowers: list(d.fresh.map(names.flower)) }) : S.flowershop.none;
  if (d.club) return d.club.title ? fill(S.bookshop.club, { book: d.club.title }) : S.bookshop.clubAny;
  if (d.back) return fill(S.bookshop.back, { book: names.book(d.back) });
  if (!d.shelf.length) return S.bookshop.none;
  // A different one each day, the same all day.
  const n = daysBetween('2000-01-01', d.day);
  return fill(S.bookshop.pick, { book: names.book(d.shelf[((n % d.shelf.length) + d.shelf.length) % d.shelf.length]) });
}
