import { GIFT_ROOM, type Gift, type Recipient } from '../../shared/gift';
import { LANES } from './crowd';
import { doorOf } from './town';

/**
 * Fern taking a bouquet to a neighbour's shop (plan-2.0.md J32): she wraps it for a moment, then walks from the flower
 * shop's door to theirs holding it, carefully, a little slower than a stroll, and back again with her hands empty. It
 * is on their counter from the moment she reaches their door. Pure and set by the clock; StreetScene draws it.
 */
export const WRAP_MS = 6000;
/** Pixels per second, holding the flowers (a stroll is 30, strolls.ts). */
export const CARRY_SPEED = 20;

/** How long the walk to their door takes. */
export const walkThere = (to: Recipient): number => (Math.abs(doorOf(GIFT_ROOM[to]).x - doorOf('flowershop').x) / CARRY_SPEED) * 1000;

/** When it is on their counter. */
export const arrivesAt = (g: Gift): number => g.sent + WRAP_MS + walkThere(g.to);
export const arrived = (g: Gift, now: number): boolean => now >= arrivesAt(g);

export type Delivery = { to: Recipient; x: number; y: number; dir: 1 | -1; carrying: boolean };

/** Fern on the way there or back at `now`, for the gift sent last; null when she is not out with one. */
export function deliveryWalk(gifts: readonly Gift[], now: number): Delivery | null {
  const g = gifts.reduce<Gift | null>((last, g) => (!last || g.sent > last.sent ? g : last), null);
  if (!g) return null;
  const there = walkThere(g.to);
  const into = now - g.sent - WRAP_MS;
  if (into < 0 || into > 2 * there) return null;
  const home = doorOf('flowershop').x;
  const door = doorOf(GIFT_ROOM[g.to]).x;
  const carrying = into <= there;
  const [from, to] = carrying ? [home, door] : [door, home];
  const p = carrying ? into / there : (into - there) / there;
  return { to: g.to, x: from + (to - from) * p, y: LANES[0], dir: to > from ? 1 : -1, carrying };
}
