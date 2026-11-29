/**
 * Uncle Page's old map of the town (plan-2.0.md J29), drawn when the clock on the tower still ran, now in twelve pieces.
 * One more piece turns up for each chapter of the year's story told and each book list made, in a fixed order that
 * starts all over the map. Put together on the bookshop's reading table, piece by piece, each in its own place; once
 * all twelve are in, it goes up on the bookshop's wall. Pure: `town.oldmap` keeps what is placed and the day it was done.
 */
export const MAP_COLS = 4;
export const MAP_ROWS = 3;
export const MAP_PIECES = MAP_COLS * MAP_ROWS;
/** Each piece is this many pixels square in oldmap.png (scripts/art/oldmap.py). */
export const MAP_PIECE = 24;
/** The order the pieces turn up in: the first four in four columns, the first three in three rows. */
export const PIECE_ORDER: readonly number[] = [5, 0, 11, 2, 7, 9, 1, 10, 4, 3, 8, 6];

export type OldMap = { placed: number[]; done?: string };

/** The pieces found so far: one for each chapter told and each book list made. */
export const piecesEarned = (told: number, lists: number): number[] => PIECE_ORDER.slice(0, Math.min(MAP_PIECES, told + lists));

/** The pieces found and not yet on the map, in the order they turned up. */
export const inHand = (map: OldMap, earned: readonly number[]): number[] => earned.filter((p) => !map.placed.includes(p));

export const mapDone = (map: OldMap): boolean => map.placed.length === MAP_PIECES;

/** The map with this piece in its place, and the day it was finished if this was the last; null if it cannot go in. */
export function placePiece(map: OldMap, piece: number, day: string): OldMap | null {
  if (!Number.isInteger(piece) || piece < 0 || piece >= MAP_PIECES || map.placed.includes(piece)) return null;
  const placed = [...map.placed, piece];
  return placed.length === MAP_PIECES ? { placed, done: day } : { placed };
}

/** How it stands, for Uncle Page: a piece to hand, some in and none to hand, all in; or nothing found yet. */
export function mapMoment(map: OldMap, earned: readonly number[]): 'new' | 'part' | 'done' | null {
  if (mapDone(map)) return 'done';
  if (inHand(map, earned).length) return 'new';
  return earned.length ? 'part' : null;
}

/** The map read back from the shop's file: the pieces that are good, each once; nothing there is an empty map. */
export function readOldMap(v: unknown): OldMap {
  const m = v as { placed?: unknown; done?: unknown } | null | undefined;
  const placed = Array.isArray(m?.placed) ? m.placed.filter((p, i, all): p is number => Number.isInteger(p) && p >= 0 && p < MAP_PIECES && all.indexOf(p) === i) : [];
  return placed.length === MAP_PIECES && typeof m?.done === 'string' ? { placed, done: m.done } : { placed };
}
