import { HOLIDAYS, type Holiday } from './holidays';
import type { Teller } from './stories';

/**
 * The night market on the bridge (plan-2.0.md J19). On a festival evening, from five to nine by the shop's clock, four
 * stalls stand on the bridge between the two streets, each kept by a neighbour: paper lanterns, sugar painting, old
 * books and flowers. Once a festival you can take one small thing home. Pure: what is kept (`TownDays.market`) and
 * when; main/memory.ts writes it, the renderer's game/market.ts stands the stalls.
 */
export const STALLS = ['lantern', 'sugar', 'books', 'flowers'] as const;
export type StallId = (typeof STALLS)[number];

/** Granny with her paper lanterns, the mechanic's steady hand with the sugar, Uncle Page and Fern with their own. */
export const STALL_KEEPER: Record<StallId, Teller> = { lantern: 'granny', sugar: 'mechanic', books: 'bookseller', flowers: 'florist' };

/** From five in the evening until nine. */
export const MARKET_HOURS = [17, 21] as const;

export const marketOpen = (holiday: Holiday | null, date: Date): boolean =>
  holiday !== null && date.getHours() >= MARKET_HOURS[0] && date.getHours() < MARKET_HOURS[1];

/** A thing taken home: the day, the festival and the stall it came from. */
export type MarketBuy = { day: string; holiday: Holiday; stall: StallId };

/** What was kept, the well-formed ones only. */
export function readMarket(raw: unknown): MarketBuy[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((b): b is MarketBuy => !!b && typeof b === 'object' && typeof b.day === 'string'
    && (HOLIDAYS as readonly string[]).includes(b.holiday) && (STALLS as readonly string[]).includes(b.stall))
    .map(({ day, holiday, stall }) => ({ day, holiday, stall }));
}

/** One thing a festival: the lanterns' three days are one festival, next year's is another. */
export const canBuy = (list: readonly MarketBuy[], holiday: Holiday, day: string): boolean =>
  !list.some((b) => b.holiday === holiday && b.day.slice(0, 4) === day.slice(0, 4));

/** The list with the thing bought added, or null if one was taken home this festival already. */
export const buyAt = (list: readonly MarketBuy[], stall: StallId, holiday: Holiday, day: string): MarketBuy[] | null =>
  canBuy(list, holiday, day) ? [...list, { day, holiday, stall }] : null;

/** The last thing taken home, which stands on the bookcase. */
export const latestBuy = (list: readonly MarketBuy[]): MarketBuy | null => list.at(-1) ?? null;
