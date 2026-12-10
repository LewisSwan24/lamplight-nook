import { HOURS, shopState, type HoursShop } from '../../shared/hours';
import type { Teller } from '../../shared/stories';
import { LANES } from './crowd';
import type { Stroll } from './strolls';
import { doorOf } from './town';
import type { Sky } from './weather';

/**
 * Lunch at the bakery (plan-2.0.md J18): as their shop stops for lunch, the postman, Fern and Uncle Page each walk from
 * their door to the bakery's, and as it ends they walk back, arriving as the shop opens again. Their lunches are set
 * apart so only one is on the street at a time. Pure and set by the clock, as the strolls are (strolls.ts); StreetScene
 * draws whoever it is. Not on the shop's day off, nor while they wait at their door with a story to tell.
 */
export const LUNCHERS: readonly { who: Teller; room: HoursShop; from: number; to: number }[] = (
  [['postman', 'post'], ['florist', 'flowershop'], ['bookseller', 'bookshop']] as const
).map(([who, room]) => ({ who, room, from: doorOf(room).x, to: doorOf('bakery').x }));

/** Pixels per second: a little brisker than a stroll, they are hungry. */
const SPEED = 36;

export const lunchWalkMs = (l: { from: number; to: number }): number => (Math.abs(l.to - l.from) / SPEED) * 1000;

/** Who is walking to or from lunch at `date`, and where; null when nobody is. */
export function lunchAt(date: Date, at: { sky: Sky; away: readonly Teller[] }): Stroll | null {
  const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const ms = date.getTime() - dayStart;
  for (const l of LUNCHERS) {
    const lunch = HOURS[l.room].lunch!;
    if (at.away.includes(l.who) || shopState(l.room, date) === 'rest') continue;
    const took = lunchWalkMs(l);
    const out = ms - lunch[0] * 3_600_000;
    const back = ms - (lunch[1] * 3_600_000 - took);
    const [from, to, into] = out >= 0 && out < took ? [l.from, l.to, out] : back >= 0 && back < took ? [l.to, l.from, back] : [null, null, 0];
    if (from === null || to === null) continue;
    return { who: l.who, x: from + (to - from) * (into / took), y: LANES[0], dir: to > from ? 1 : -1 };
  }
  return null;
}
