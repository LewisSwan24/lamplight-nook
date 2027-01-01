import { expect, it } from 'vitest';
import { reckon } from '../app/shared/reckon';

it.each<[string, number | null]>([['1.2万+3000', 15000], ['3万*2', 60000], ['2.5k + 300', 2800], ['1.5亿/3', 50_000_000], ['一万二加三千', 15000],
  ['3.5斤*4.8', 16.8], ['3.5斤×4.8元/斤', 16.8], ['450/4人', 112.5], ['12个*3.5元', 42], ['45 less 20%', 36],
  // Marks with only spaces between them are no sum, and no number in the millions.
  ['88 95 72 60', null], ['88 95 + 3', null], ['1,280 x 3', 3840], ['1\u00A0280 + 20', 1300], ['12 + 3', 15], ['3 (4 + 1)', 15]])('%s', (q, a) => {
  const n = reckon(q);
  if (a === null) expect(n).toBeNull(); else expect(n).toBeCloseTo(a, 9);
});
