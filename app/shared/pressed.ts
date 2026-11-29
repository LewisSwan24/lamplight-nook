import { bouquetLook, onTable, type Bouquet } from './bouquet';
import { daysBetween, FLOWER_IDS, shelfOn, stageOf, type FlowerId, type FlowerSale } from './flowers';

/**
 * Pressed flowers (plan-2.0.md J40). Once every stem of the bunch on the big table at home has wilted, it can be
 * pressed: one of each kind goes into the town's record and the bunch leaves the table. Fern presses one from her stand
 * for you too, at most once a week, when a kind there is wilting that day. The record keeps each kind's first day and
 * how many times since. Pure.
 */

export type Pressed = { id: FlowerId; date: string; n: number };

/** Fern gives one at most this often. */
export const GIFT_EVERY_DAYS = 7;

/** The record with one more of each of `flowers` pressed on `day`: a kind twice in one go counts once. */
export function pressInto(log: readonly Pressed[], flowers: readonly FlowerId[], day: string): Pressed[] {
  let out = [...log];
  for (const id of new Set(flowers)) {
    const had = out.find((p) => p.id === id);
    out = had ? out.map((p) => (p.id === id ? { ...p, n: p.n + 1 } : p)) : [...out, { id, date: day, n: 1 }];
  }
  return out;
}

/** The record read back from the shop's file: only whole entries of kinds there are. */
export function readPressed(v: unknown): Pressed[] {
  if (!Array.isArray(v)) return [];
  return v.filter((p): p is Pressed => !!p && FLOWER_IDS.includes(p.id) && typeof p.date === 'string' && Number.isInteger(p.n) && p.n > 0)
    .map((p) => ({ id: p.id, date: p.date, n: p.n }));
}

/** The bunch at home can be pressed on `day`: it is still on the table and every stem has wilted. */
export const pressable = (b: Bouquet | undefined, day: string): b is Bouquet => !!onTable(b, day) && bouquetLook(b!, day) === 'wilted';

/** The kinds in a bunch, once each. */
export const kindsOf = (b: Pick<Bouquet, 'stems'>): FlowerId[] => [...new Set(b.stems.map((s) => s.flower))];

/** Fern may give one on `day`: she has not in the last week. */
export const giftDue = (last: string | undefined, day: string): boolean => !last || daysBetween(last, day) >= GIFT_EVERY_DAYS;

/** The kind Fern presses for you on `day`: the first on her stand wilting that day and not sold, or none. */
export function giftFlower(day: string, sales: readonly FlowerSale[]): FlowerId | null {
  const vase = shelfOn(day, sales).find((v) => v.bunch && !v.soldTo && stageOf(v.bunch, day) === 'wilting');
  return vase?.bunch?.flower ?? null;
}
