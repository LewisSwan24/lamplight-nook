/** The score board for a game round a table (plan-2.1.md K173), under `desk.scores`. Pure. */
export type Scores = { who: string[]; rounds: number[][]; /** The fewest points win. */ low: boolean };
export const PLAYERS = 8;
export const PLAYER_CHARS = 12;
export const ROUNDS = 100;
const point = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(-99_999, Math.min(99_999, Math.round(v * 10) / 10)) : 0);
export const readScores = (v: unknown): Scores => {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Scores>;
  const who = (Array.isArray(s.who) ? s.who : []).filter((w): w is string => typeof w === 'string' && !!w.trim()).map((w) => [...w.trim()].slice(0, PLAYER_CHARS).join('')).slice(0, PLAYERS);
  return { who, rounds: who.length ? (Array.isArray(s.rounds) ? s.rounds : []).filter(Array.isArray).slice(0, ROUNDS).map((r) => who.map((_, i) => point(r[i]))) : [], low: s.low === true };
};
export const totals = (s: Scores) => s.who.map((_, i) => Math.round(s.rounds.reduce((n, r) => n + r[i], 0) * 10) / 10);
/** The places of those in front, more than one when they are level; nobody before the first round. */
export const ahead = (s: Scores): number[] => {
  if (!s.rounds.length) return [];
  const t = totals(s);
  const best = s.low ? Math.min(...t) : Math.max(...t);
  return t.flatMap((n, i) => (n === best ? [i] : []));
};
