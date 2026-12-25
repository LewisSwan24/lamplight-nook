/**
 * Five in a row on the bookshop's reading table (plan-2.1.md K23), the old game with two colours of stones: whoever gets
 * five in a line first has won. Pure: the board, who has won, how the neighbours think, and what is kept.
 */
export const SIZE = 13;
export const RIVALS = ['student', 'jianbo', 'granny'] as const;
export type Rival = (typeof RIVALS)[number];
export type Side = 1 | 2;
/** 0 is empty, 1 whoever plays first (dark), 2 the other. */
export type Board = Uint8Array;

/** A game as it went: whom with, whether the user has the dark stones, and every point taken in turn. */
export type Match = { who: Rival; first: boolean; moves: number[]; /** Moves taken back so far. */ back?: number };
export type Played = { who: Rival; day: string; result: 'won' | 'lost' | 'drawn'; moves: number };
export type Table = { now?: Match; played: Played[] };
const KEPT = 300;
/** How often a move can be taken back in one game. */
export const BACK_MAX = 3;

export const boardOf = (moves: readonly number[]): Board => {
  const b = new Uint8Array(SIZE * SIZE);
  moves.forEach((m, i) => { b[m] = i % 2 ? 2 : 1; });
  return b;
};
export const yourSide = (m: Match): Side => (m.first ? 1 : 2);
export const turnOf = (m: Match): Side => (m.moves.length % 2 ? 2 : 1);

/** Every line of five points on the board, and the lines each point is in. */
const FIVES: number[][] = [];
const THROUGH: number[][] = Array.from({ length: SIZE * SIZE }, () => []);
for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
  const [ex, ey] = [x + dx * 4, y + dy * 4];
  if (ex >= SIZE || ey >= SIZE || ey < 0) continue;
  const line = Array.from({ length: 5 }, (_, k) => (y + dy * k) * SIZE + x + dx * k);
  for (const p of line) THROUGH[p].push(FIVES.length);
  FIVES.push(line);
}

/** The five that has won, or null; `full` when nobody can any more. */
export function winner(b: Board): { side: Side; line: number[] } | null {
  for (const line of FIVES) if (b[line[0]] && line.every((p) => b[p] === b[line[0]])) return { side: b[line[0]] as Side, line };
  return null;
}
export const full = (b: Board) => b.every((v) => v !== 0);

const WORTH = [0, 1, 12, 130, 1500, 200_000];
const tally = (b: Board, line: readonly number[], side: Side) => {
  let mine = 0;
  let theirs = 0;
  for (const p of line) if (b[p] === side) mine++; else if (b[p]) theirs++;
  return { mine, theirs };
};
/** What a point is worth to `side`: the fives it builds, and the other's fives it stops. */
function pull(b: Board, p: number, side: Side, guard: number): number {
  let sum = 0;
  for (const i of THROUGH[p]) {
    const { mine, theirs } = tally(b, FIVES[i], side);
    if (!theirs) sum += WORTH[mine + 1];
    if (!mine) sum += WORTH[theirs + 1] * guard;
  }
  return sum;
}
/** How the board stands for `side`. */
function standing(b: Board, side: Side): number {
  let sum = 0;
  for (const line of FIVES) {
    const { mine, theirs } = tally(b, line, side);
    if (mine && !theirs) sum += WORTH[mine];
    else if (theirs && !mine) sum -= WORTH[theirs] * 1.1;
  }
  return sum;
}
/** Points worth thinking about: free ones within two of a stone, the strongest first. */
function likely(b: Board, side: Side, guard: number, most: number): { p: number; v: number }[] {
  const near = new Set<number>();
  for (let p = 0; p < b.length; p++) if (b[p]) {
    const [x, y] = [p % SIZE, Math.floor(p / SIZE)];
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE && !b[ny * SIZE + nx]) near.add(ny * SIZE + nx);
    }
  }
  return [...near].map((p) => ({ p, v: pull(b, p, side, guard) })).sort((x, y) => y.v - x.v).slice(0, most);
}
const other = (s: Side): Side => (s === 1 ? 2 : 1);
/** Looking `deep` moves on, for whoever moves next. */
function search(b: Board, side: Side, deep: number, alpha: number, beta: number): number {
  if (!deep) return standing(b, side);
  let best = -Infinity;
  for (const { p } of likely(b, side, 0.9, 7)) {
    b[p] = side;
    const v = THROUGH[p].some((i) => FIVES[i].every((q) => b[q] === side)) ? 1_000_000 + deep : -search(b, other(side), deep - 1, -beta, -alpha);
    b[p] = 0;
    if (v > best) best = v;
    if (v > alpha) alpha = v;
    if (alpha >= beta) break;
  }
  return best === -Infinity ? 0 : best;
}

/**
 * Where a neighbour plays. Xiaohe looks at their own stones more than at yours and sometimes picks the second best; Uncle
 * Page weighs both and plays the strongest point; Granny Chen thinks four moves on.
 */
export function think(match: Match, random: () => number = Math.random): number {
  const b = boardOf(match.moves);
  const side = turnOf(match);
  const middle = Math.floor(b.length / 2);
  if (!match.moves.length) return middle;
  const points = likely(b, side, match.who === 'student' ? 0.45 : 0.9, match.who === 'granny' ? 9 : 5);
  if (!points.length) return b.findIndex((v) => !v);
  // A five to make, or one to stop, nobody at the table misses; Xiaohe now and then does.
  if (match.who === 'student') return random() < 0.65 ? points[0].p : points[Math.min(points.length - 1, 1 + Math.floor(random() * 3))].p;
  if (match.who === 'jianbo' || points[0].v >= WORTH[5] * 0.9) return points[0].p;
  let best = { p: points[0].p, v: -Infinity };
  for (const { p } of points) {
    b[p] = side;
    const v = -search(b, other(side), 3, -Infinity, -best.v);
    b[p] = 0;
    if (v > best.v) best = { p, v };
  }
  return best.p;
}

/** Whether the last stone made a four, or a three open at both ends: something the other has to answer. */
export function threatens(moves: readonly number[]): boolean {
  const b = boardOf(moves);
  const last = moves.at(-1);
  if (last === undefined) return false;
  const side = b[last] as Side;
  const lines = THROUGH[last].map((i) => tally(b, FIVES[i], side)).filter((t) => !t.theirs);
  return lines.some((t) => t.mine === 4) || lines.filter((t) => t.mine === 3).length >= 2;
}

const DAY = /^\d{4}-\d{2}-\d{2}$/;
function readMatch(v: unknown): Match | undefined {
  const m = v as Partial<Match> | undefined;
  if (!m || !RIVALS.includes(m.who as Rival) || !Array.isArray(m.moves)) return undefined;
  const moves = m.moves.filter((p) => Number.isInteger(p) && p >= 0 && p < SIZE * SIZE);
  if (moves.length !== m.moves.length || new Set(moves).size !== moves.length) return undefined;
  return { who: m.who as Rival, first: m.first !== false, moves, ...(Number.isInteger(m.back) && m.back! > 0 ? { back: Math.min(BACK_MAX, m.back!) } : {}) };
}
export function readTable(v: unknown): Table {
  const t = (v ?? {}) as Partial<Table>;
  const now = readMatch(t.now);
  const played = (Array.isArray(t.played) ? t.played : []).filter((p) => p && RIVALS.includes(p.who) && DAY.test(p.day) && ['won', 'lost', 'drawn'].includes(p.result))
    .map((p) => ({ who: p.who, day: p.day, result: p.result, moves: Number.isInteger(p.moves) ? p.moves : 0 }));
  return { ...(now ? { now } : {}), played: played.slice(-KEPT) };
}
/** The table after a move, or a game cleared away with null: a game that is over goes on the list of those played. */
export function setTable(table: Table, v: unknown, day: string): Table {
  const now = readMatch(v);
  if (!now) return { played: table.played };
  const b = boardOf(now.moves);
  const won = winner(b);
  if (!won && !full(b)) return { now, played: table.played };
  const result = !won ? 'drawn' : won.side === yourSide(now) ? 'won' : 'lost';
  return { played: [...table.played, { who: now.who, day, result, moves: now.moves.length } as Played].slice(-KEPT) };
}
export const scoreWith = (table: Table, who: Rival) => {
  const all = table.played.filter((p) => p.who === who);
  return { all: all.length, won: all.filter((p) => p.result === 'won').length };
};
