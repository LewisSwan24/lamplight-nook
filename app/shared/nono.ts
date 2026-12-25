/**
 * Squares to fill by the numbers at the edge (plan-2.1.md K133): each number is a run of filled squares in its row or
 * column. Every picture is made here, mirrored left and right, and kept only if it comes out line by line, so there is
 * one answer and never a guess. In the desk (`desk.nono`). Pure.
 */
export const NONO_SIZES = [5, 10, 15] as const;
export type NonoSize = (typeof NONO_SIZES)[number];
export type NonoGame = { size: NonoSize; /** The answer, row by row: 1 filled, 0 not. */ pic: string; /** What is on the paper: 1 filled, 2 crossed out, 0 not yet. */ now: string; secs: number };
export type Nono = { game?: NonoGame; done: Partial<Record<NonoSize, { n: number; best: number }>> };

/** The runs in a line; [0] for a line with none. */
export const runsIn = (line: string): number[] => { const r = (line.match(/1+/g) ?? []).map((x) => x.length); return r.length ? r : [0]; };
export const rowOf = (s: string, size: number, i: number) => s.slice(i * size, (i + 1) * size);
export const colOf = (s: string, size: number, i: number) => Array.from({ length: size }, (_, y) => s[y * size + i]).join('');
const same = (a: readonly number[], b: readonly number[]) => a.length === b.length && a.every((v, i) => v === b[i]);
/** Which rows and columns have the runs they should. */
export const linesRight = (g: Pick<NonoGame, 'size' | 'pic' | 'now'>) => ({
  rows: Array.from({ length: g.size }, (_, i) => same(runsIn(rowOf(g.now, g.size, i)), runsIn(rowOf(g.pic, g.size, i)))),
  cols: Array.from({ length: g.size }, (_, i) => same(runsIn(colOf(g.now, g.size, i)), runsIn(colOf(g.pic, g.size, i)))),
});
export const nonoDone = (g: Pick<NonoGame, 'size' | 'pic' | 'now'>) => { const r = linesRight(g); return [...r.rows, ...r.cols].every(Boolean); };

/** What is certain in a line: -1 for not known, else 0 or 1. Null when nothing fits. */
function settle(line: readonly number[], runs: readonly number[]): number[] | null {
  const n = line.length;
  const blocks = runs[0] === 0 ? [] : runs;
  // from[i][k]: the squares from i on can hold the blocks from k on.
  const fits = (i: number, len: number) => i + len <= n && !line.slice(i, i + len).includes(0) && line[i + len] !== 1;
  const from = Array.from({ length: n + 2 }, () => new Array<boolean>(blocks.length + 1).fill(false));
  from[n][blocks.length] = from[n + 1][blocks.length] = true;
  for (let i = n - 1; i >= 0; i--) for (let k = blocks.length; k >= 0; k--)
    from[i][k] = (line[i] !== 1 && from[i + 1][k]) || (k < blocks.length && fits(i, blocks[k]) && from[i + blocks[k] + 1][k + 1]);
  if (!from[0][0]) return null;
  const can = Array.from({ length: n }, () => [false, false]);
  const seen = new Set<number>();
  const walk = (i: number, k: number) => {
    if (i >= n || seen.has(i * 100 + k)) return;
    seen.add(i * 100 + k);
    if (line[i] !== 1 && from[i + 1][k]) { can[i][0] = true; walk(i + 1, k); }
    if (k < blocks.length && fits(i, blocks[k]) && from[i + blocks[k] + 1][k + 1]) {
      for (let j = i; j < i + blocks[k]; j++) can[j][1] = true;
      if (i + blocks[k] < n) can[i + blocks[k]][0] = true;
      walk(i + blocks[k] + 1, k + 1);
    }
  };
  walk(0, 0);
  return can.map(([no, yes]) => (no && yes ? -1 : yes ? 1 : 0));
}
/** Whether the numbers alone lead to the whole picture, a line at a time. */
export function comesOut(pic: string, size: number): boolean {
  const grid = new Array<number>(size * size).fill(-1);
  const rows = Array.from({ length: size }, (_, i) => runsIn(rowOf(pic, size, i)));
  const cols = Array.from({ length: size }, (_, i) => runsIn(colOf(pic, size, i)));
  for (let moved = true; moved;) {
    moved = false;
    for (let l = 0; l < size * 2; l++) {
      const at = (j: number) => (l < size ? l * size + j : j * size + l - size);
      const now = Array.from({ length: size }, (_, j) => grid[at(j)]);
      if (!now.includes(-1)) continue;
      const next = settle(now, l < size ? rows[l] : cols[l - size]);
      if (!next) return false;
      next.forEach((v, j) => { if (v !== now[j]) { grid[at(j)] = v; moved = true; } });
    }
  }
  return !grid.includes(-1);
}

/** A new picture: a scatter of squares drawn together into shapes, mirrored, until one comes out. */
export function newNono(size: NonoSize, rand: () => number = Math.random): NonoGame {
  for (;;) {
    const half = Math.ceil(size / 2);
    let g = Array.from({ length: size }, () => Array.from({ length: half }, () => (rand() < 0.56 ? 1 : 0)));
    const see = (y: number, x: number) => (y < 0 || y >= size || x < 0 ? 0 : g[y][x < half ? x : size - 1 - x] ?? 0);
    // Each square goes with most of its neighbours, now and then not.
    if (size > 5) g = g.map((row, y) => row.map((v, x) => { const n = see(y - 1, x) + see(y + 1, x) + see(y, x - 1) + see(y, x + 1); return rand() < 0.12 ? v : n + v >= 3 ? 1 : 0; }));
    const pic = g.map((r) => { const left = r.join(''); return left + [...left.slice(0, Math.floor(size / 2))].reverse().join(''); }).join('');
    const full = [...pic].filter((c) => c === '1').length / pic.length;
    const empty = Array.from({ length: size }, (_, i) => rowOf(pic, size, i)).filter((r) => !r.includes('1')).length;
    if (full < 0.4 || full > 0.75 || empty > size / 5 || !comesOut(pic, size)) continue;
    return { size, pic, now: '0'.repeat(size * size), secs: 0 };
  }
}
const readGame = (v: unknown): NonoGame | null => {
  const g = (v && typeof v === 'object' ? v : {}) as Partial<NonoGame>;
  const size = NONO_SIZES.find((s) => s === g.size);
  const all = size && new RegExp(`^[012]{${size * size}}$`);
  return size && all && typeof g.pic === 'string' && all.test(g.pic) && !g.pic.includes('2') && typeof g.now === 'string' && all.test(g.now)
    ? { size, pic: g.pic, now: g.now, secs: Number.isFinite(g.secs) ? Math.min(359_999, Math.max(0, Math.round(g.secs!))) : 0 } : null;
};
export function readNono(v: unknown): Nono {
  const n = (v && typeof v === 'object' ? v : {}) as Partial<Nono>;
  const game = readGame(n.game);
  const done: Nono['done'] = {};
  for (const s of NONO_SIZES) { const d = n.done?.[s]; if (d && Number.isInteger(d.n) && d.n > 0 && Number.isInteger(d.best) && d.best > 0) done[s] = { n: d.n, best: d.best }; }
  return { ...(game ? { game } : {}), done };
}
/** Put down for later, or, once it is right, counted and cleared away. */
export function keptNono(s: Nono, v: unknown): Nono | null {
  const game = readGame(v);
  if (!game) return v === null ? { done: s.done } : null;
  if (!nonoDone(game)) return { ...s, game };
  const old = s.done[game.size];
  const secs = Math.max(1, game.secs);
  return { done: { ...s.done, [game.size]: { n: (old?.n ?? 0) + 1, best: Math.min(old?.best ?? Infinity, secs) } } };
}
