/**
 * Sudoku (plan-2.1.md K111): a grid as 81 digits, 0 for empty. Made here, each with one answer only, and kept half done
 * under `desk.sudoku` with the time spent and the small numbers written in. Pure.
 */
export const SUDOKU_LEVELS = [1, 2, 3, 4] as const;
export type SudokuLevel = (typeof SUDOKU_LEVELS)[number];
/** How many numbers are given at each level. */
const GIVEN: Record<SudokuLevel, number> = { 1: 44, 2: 36, 3: 31, 4: 27 };
export type SudokuGame = { level: SudokuLevel; start: string; now: string; /** Small numbers, a bit for each, by square. */ marks: number[]; secs: number };
export type Sudoku = { game?: SudokuGame; done: Partial<Record<SudokuLevel, { n: number; best: number }>> };

const ALL = 0x1ff;
const bits = (m: number) => { let n = 0; for (let x = m; x; x &= x - 1) n++; return n; };
const boxOf = (i: number) => Math.floor(i / 27) * 3 + Math.floor((i % 9) / 3);
/** The squares that share a row, a column or a box with this one. */
export const PEERS: readonly (readonly number[])[] = Array.from({ length: 81 }, (_, i) => Array.from({ length: 81 }, (_, j) => j)
  .filter((j) => j !== i && (Math.floor(i / 9) === Math.floor(j / 9) || i % 9 === j % 9 || boxOf(i) === boxOf(j))));

/** Fills the grid in place, trying each square's numbers in the order `order` gives; stops at the `most`th answer. Returns how many it found. */
function solve(g: number[], most: number, order: (m: number[]) => number[] = (m) => m): number {
  const row = Array<number>(9).fill(0);
  const col = Array<number>(9).fill(0);
  const box = Array<number>(9).fill(0);
  g.forEach((v, i) => { if (v) { const b = 1 << (v - 1); row[Math.floor(i / 9)] |= b; col[i % 9] |= b; box[boxOf(i)] |= b; } });
  let found = 0;
  const go = (): boolean => {
    let at = -1;
    let free = 0;
    let least = 10;
    for (let i = 0; i < 81 && least > 1; i++) {
      if (g[i]) continue;
      const m = ALL & ~(row[Math.floor(i / 9)] | col[i % 9] | box[boxOf(i)]);
      const n = bits(m);
      if (n < least) { least = n; at = i; free = m; }
    }
    if (at < 0) return ++found >= most;
    const [r, c, b] = [Math.floor(at / 9), at % 9, boxOf(at)];
    for (const v of order([1, 2, 3, 4, 5, 6, 7, 8, 9].filter((x) => free & (1 << (x - 1))))) {
      const bit = 1 << (v - 1);
      g[at] = v; row[r] |= bit; col[c] |= bit; box[b] |= bit;
      if (go()) return true;
      g[at] = 0; row[r] ^= bit; col[c] ^= bit; box[b] ^= bit;
    }
    return false;
  };
  go();
  return found;
}

export function newSudoku(level: SudokuLevel, random: () => number = Math.random): SudokuGame {
  const mix = (list: number[]) => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; };
  const g = Array<number>(81).fill(0);
  solve(g, 1, mix);
  let left = 81;
  // Taken out one by one for as long as there is still one answer only.
  for (const i of mix(Array.from({ length: 81 }, (_, n) => n))) {
    if (left <= GIVEN[level]) break;
    const was = g[i];
    g[i] = 0;
    if (solve([...g], 2) === 1) left--;
    else g[i] = was;
  }
  const start = g.join('');
  return { level, start, now: start, marks: Array<number>(81).fill(0), secs: 0 };
}
/** The one answer to a grid as it was given. */
export function answerTo(start: string): string {
  const g = [...start].map(Number);
  solve(g, 1);
  return g.join('');
}
/** Squares with the same number as one they share a row, a column or a box with. */
export const clashes = (now: string): Set<number> => new Set([...now].flatMap((v, i) => (v !== '0' && PEERS[i].some((p) => now[p] === v) ? [i] : [])));
export const isSolved = (now: string) => !now.includes('0') && !clashes(now).size;

const GRID = /^[0-9]{81}$/;
export function readGame(v: unknown): SudokuGame | undefined {
  const g = (v && typeof v === 'object' ? v : {}) as Partial<SudokuGame>;
  const level = SUDOKU_LEVELS.find((l) => l === g.level);
  if (!level || !GRID.test(g.start ?? '') || !GRID.test(g.now ?? '') || [...g.start!].some((x, i) => x !== '0' && g.now![i] !== x)) return undefined;
  const marks = Array.from({ length: 81 }, (_, i) => (Array.isArray(g.marks) && Number.isInteger(g.marks[i]) ? g.marks[i] & ALL : 0));
  return { level, start: g.start!, now: g.now!, marks, secs: Number.isFinite(g.secs) && g.secs! > 0 ? Math.round(g.secs!) : 0 };
}
export function readSudoku(v: unknown): Sudoku {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Sudoku>;
  const game = readGame(s.game);
  return {
    ...(game ? { game } : {}),
    done: Object.fromEntries(SUDOKU_LEVELS.flatMap((l) => { const d = s.done?.[l]; return d && Number.isInteger(d.n) && d.n > 0 && Number.isFinite(d.best) && d.best > 0 ? [[l, { n: d.n, best: d.best }]] : []; })),
  };
}
/** Put down for later, or, once it is right, counted and cleared away. */
export function keptSudoku(s: Sudoku, v: unknown): Sudoku | null {
  const game = readGame(v);
  if (!game) return v === null ? { done: s.done } : null;
  if (!isSolved(game.now)) return { ...s, game };
  const old = s.done[game.level];
  const secs = Math.max(1, game.secs);
  return { done: { ...s.done, [game.level]: { n: (old?.n ?? 0) + 1, best: Math.min(old?.best ?? Infinity, secs) } } };
}
