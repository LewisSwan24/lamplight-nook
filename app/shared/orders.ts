import { addDays, BUYERS, FLOWERS, inSeason, seasonOfDay, type FlowerId } from './flowers';
import { holidayOn } from './holidays';
import type { GuestId } from './types';

/**
 * The flower shop's festival orders (plan-2.0.md J38). The day before the lantern festival, mid-autumn and Christmas,
 * three neighbours leave an order each on Fern's worktable: two kinds of flower in season, so many stems of each. You
 * make each up to its slip; on the festival's first day whoever's was made comes in for it, and the slip goes up on the
 * shop's wall. Pure: which days, whose orders and what is on them, and the record kept (`TownDays.orders`).
 */

export const ORDER_HOLIDAYS = ['lantern', 'mid_autumn', 'christmas'] as const;
export type OrderHoliday = (typeof ORDER_HOLIDAYS)[number];
export const ORDERS_A_EVE = 3;
/** How many slips are kept, and how many fit on the wall under the flower cards. */
export const ORDERS_KEPT = 12;
export const WALL_SLIPS = 6;

export type Stem = { flower: FlowerId; n: number };
export type Order = { who: GuestId; holiday: OrderHoliday; stems: Stem[] };
/** An order made up: the eve it was for and whose, the day it was made, and the day it was collected. */
export type OrderRecord = { eve: string; who: GuestId; made: string; taken?: string };

const dateOf = (day: string) => new Date(`${day}T12:00:00`);

/** Which festival `day` is the eve of, if one of the three: the day before its first day. */
export function eveOf(day: string): OrderHoliday | null {
  const tomorrow = holidayOn(dateOf(addDays(day, 1)));
  return ORDER_HOLIDAYS.find((h) => h === tomorrow && holidayOn(dateOf(day)) !== h) ?? null;
}

/** A little generator seeded by the day, so every computer has the same orders. */
function seeded(day: string): () => number {
  let h = 2166136261;
  for (const c of `orders-${day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    return (h ^ (h >>> 16)) >>> 0;
  };
}

/** The orders on `day`'s worktable: none unless it is an eve. */
export function ordersOn(day: string): Order[] {
  const holiday = eveOf(day);
  if (!holiday) return [];
  const next = seeded(day);
  const pick = <T>(from: T[]): T => from.splice(next() % from.length, 1)[0];
  const who = [...BUYERS];
  const season = seasonOfDay(day);
  return Array.from({ length: ORDERS_A_EVE }, () => {
    const kinds = FLOWERS.filter((f) => inSeason(f, season)).map((f) => f.id as FlowerId);
    const a = 1 + (next() % 3);
    const lo = Math.max(1, 3 - a);
    const b = lo + (next() % (Math.min(3, 5 - a) - lo + 1));
    return { who: pick(who), holiday, stems: [{ flower: pick(kinds), n: a }, { flower: pick(kinds), n: b }] };
  });
}

/** Whether the stems picked are the slip's exactly: the same kinds, as many of each. */
export function matches(order: Order, picked: readonly FlowerId[]): boolean {
  if (picked.length !== order.stems.reduce((n, s) => n + s.n, 0)) return false;
  return order.stems.every((s) => picked.filter((f) => f === s.flower).length === s.n);
}

/** The order a record was for. */
export const orderOf = (rec: OrderRecord): Order | undefined => ordersOn(rec.eve).find((o) => o.who === rec.who);

/** The record as kept; anything that is not one is let go. */
export function readOrders(raw: unknown): OrderRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((r): r is OrderRecord => !!r && typeof r === 'object' && typeof r.eve === 'string' && typeof r.made === 'string'
    && BUYERS.includes(r.who) && (r.taken === undefined || typeof r.taken === 'string'));
}

/** `who`'s order on `day` made up; null if there is none of theirs today or it is made already. */
export function withMade(recs: readonly OrderRecord[], day: string, who: GuestId): OrderRecord[] | null {
  if (!ordersOn(day).some((o) => o.who === who) || recs.some((r) => r.eve === day && r.who === who)) return null;
  return [...recs, { eve: day, who, made: day }].slice(-ORDERS_KEPT);
}

/** The orders made yesterday for collecting on `day`, the festival's first day, not collected yet. */
export const dueOn = (recs: readonly OrderRecord[], day: string): OrderRecord[] =>
  recs.filter((r) => !r.taken && r.eve === addDays(day, -1));

/** `who` has collected theirs on `day`; null if nothing of theirs is due. */
export function withTaken(recs: readonly OrderRecord[], day: string, who: GuestId): OrderRecord[] | null {
  if (!dueOn(recs, day).some((r) => r.who === who)) return null;
  return recs.map((r) => (!r.taken && r.who === who && r.eve === addDays(day, -1) ? { ...r, taken: day } : r));
}

/** The slips on the wall: those collected, newest first, as many as fit. */
export const onWall = (recs: readonly OrderRecord[]): OrderRecord[] =>
  recs.filter((r) => r.taken).map((r, i) => ({ r, i })).sort((a, b) => b.r.taken!.localeCompare(a.r.taken!) || b.i - a.i)
    .map(({ r }) => r).slice(0, WALL_SLIPS);
