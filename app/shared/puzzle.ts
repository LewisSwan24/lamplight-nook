/**
 * A picture cut into tiles with one left out, to be slid back together (plan-2.1.md K55). Pure: the tiles as a list, tile
 * `n - 1` the empty place, and what a slide does. Mixed by sliding from the finished picture, so it can always be done.
 */
export const SIZES = [3, 4, 5] as const;
export type Size = (typeof SIZES)[number];
export type Puzzles = Partial<Record<Size, { done: number; best: number }>>;

export function readPuzzles(raw: unknown): Puzzles {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, { done?: unknown; best?: unknown } | undefined>;
  const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;
  return Object.fromEntries(SIZES.flatMap((s) => { const x = p[s]; return x && whole(x.done) && whole(x.best) ? [[s, { done: x.done, best: x.best }]] : []; }));
}
export function solvedOne(p: Puzzles, size: unknown, moves: unknown): Puzzles | null {
  if (!SIZES.includes(size as Size) || !Number.isInteger(moves) || (moves as number) < 1) return null;
  const old = p[size as Size];
  return { ...p, [size as Size]: { done: (old?.done ?? 0) + 1, best: Math.min(old?.best ?? Infinity, moves as number) } };
}

export const inOrder = (size: Size) => Array.from({ length: size * size }, (_, i) => i);
export const isDone = (tiles: readonly number[]) => tiles.every((t, i) => t === i);
/** The tiles after the one at `at` is slid, with any between it and the gap; null when it is not in line with the gap. */
export function slide(tiles: readonly number[], size: Size, at: number): number[] | null {
  const gap = tiles.indexOf(tiles.length - 1);
  const [gx, gy, x, y] = [gap % size, Math.floor(gap / size), at % size, Math.floor(at / size)];
  if (at === gap || (gx !== x && gy !== y)) return null;
  const by = gx === x ? (y < gy ? -size : size) : x < gx ? -1 : 1;
  const next = [...tiles];
  for (let i = gap; i !== at; i += by) [next[i], next[i + by]] = [next[i + by], next[i]];
  return next;
}
/** Mixed with so many slides, never straight back. */
export function mixed(size: Size, random: () => number = Math.random): number[] {
  let tiles = inOrder(size);
  let before = -1;
  for (let i = 0; i < size * size * 12 || isDone(tiles); i++) {
    const gap = tiles.indexOf(tiles.length - 1);
    const beside = [gap - size, gap + size, gap % size ? gap - 1 : -1, gap % size < size - 1 ? gap + 1 : -1].filter((p) => p >= 0 && p < tiles.length && p !== before);
    const at = beside[Math.floor(random() * beside.length)];
    tiles = slide(tiles, size, at)!;
    before = gap;
  }
  return tiles;
}
