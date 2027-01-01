/** What finding pairs face down left (plan-2.1.md K87, put away in D46): the fewest turns for each size, and the games finished. Pure. */
export const PAIR_SIZES = [6, 10, 15] as const;
export type PairSize = (typeof PAIR_SIZES)[number];
export type Pairs = { best: Partial<Record<PairSize, number>>; played: number };
export function readPairs(raw: unknown): Pairs {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Pairs>;
  const best = Object.fromEntries(PAIR_SIZES.flatMap((s) => { const n = (p.best as Record<string, unknown> | undefined)?.[s]; return Number.isInteger(n) && (n as number) >= s ? [[s, n]] : []; }));
  return { best, played: Number.isInteger(p.played) && p.played! > 0 ? p.played! : 0 };
}
