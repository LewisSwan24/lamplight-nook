import type { CommissionMemo } from './types';

/** What this kind of work came to before (plan-2.1.md K30): the middle one of the last few, from the user's own shop only. Pure. */
export type Estimate = { n: number; usd: number | null; minutes: number | null };
const LAST = 12;
/** Fewer than this says nothing yet. */
const ENOUGH = 2;
const middle = (list: number[]): number | null => {
  if (list.length < ENOUGH) return null;
  const s = [...list].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

export function estimate(done: readonly CommissionMemo[], template: string | undefined): Estimate | null {
  const like = done.filter((c) => c.result === 'done' && !c.form?.demo && c.form?.template === template).slice(-LAST);
  const usd = middle(like.flatMap((c) => (c.costUsd ? [c.costUsd] : [])));
  // The first round only: changes come later, if at all.
  const seconds = middle(like.flatMap((c) => { const r = c.rounds?.find((x) => !x.failure); return r ? [r.seconds] : []; }));
  return usd === null && seconds === null ? null : { n: like.length, usd, minutes: seconds === null ? null : Math.max(1, Math.round(seconds / 60)) };
}
