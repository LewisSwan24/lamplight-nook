/** Finding pairs face down (plan-2.1.md K87): the fewest turns for each size, and the games finished. Pure. */
export const PAIR_SIZES = [6, 10, 15] as const;
export type PairSize = (typeof PAIR_SIZES)[number];
export type Pairs = { best: Partial<Record<PairSize, number>>; played: number };
export function readPairs(raw: unknown): Pairs {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Partial<Pairs>;
  const best = Object.fromEntries(PAIR_SIZES.flatMap((s) => { const n = (p.best as Record<string, unknown> | undefined)?.[s]; return Number.isInteger(n) && (n as number) >= s ? [[s, n]] : []; }));
  return { best, played: Number.isInteger(p.played) && p.played! > 0 ? p.played! : 0 };
}
export function pairsDone(p: Pairs, size: unknown, turns: unknown): Pairs | null {
  const s = PAIR_SIZES.find((x) => x === size);
  if (!s || !Number.isInteger(turns) || (turns as number) < s || (turns as number) > 9999) return null;
  return { best: { ...p.best, [s]: Math.min(p.best[s] ?? Infinity, turns as number) }, played: p.played + 1 };
}
/** Two of each, laid out by chance. */
export function dealt<T>(kinds: readonly T[], pairs: number, random: () => number = Math.random): T[] {
  const mix = <U>(list: U[]) => { for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
  const some = mix([...kinds]).slice(0, pairs);
  return mix([...some, ...some]);
}
