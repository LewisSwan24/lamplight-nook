import { arrange, bouquetGone, readBouquet, type Bouquet } from './bouquet';
import type { FlowerSale } from './flowers';
import type { ActorId } from './types';

/**
 * A bouquet sent to a neighbour (plan-2.0.md J32): made up at the flower shop as one to take home is (J28), then Fern
 * carries it to the shop of one of the three neighbours who keep one, and it stands on their counter, each stem opening
 * and wilting as it would have on the stand, until every stem is over. One sent a day, apart from the one taken home;
 * a new one to the same neighbour replaces theirs. Pure.
 */
export const RECIPIENTS = ['baker', 'postman', 'bookseller'] as const;
export type Recipient = (typeof RECIPIENTS)[number];
/** Whose shop it goes to, and who keeps it there. */
export const GIFT_ROOM = { baker: 'bakery', postman: 'post', bookseller: 'bookshop' } as const satisfies Record<Recipient, string>;
export type GiftRoom = (typeof GIFT_ROOM)[Recipient];
export const KEEPER = { baker: 'guiyi', postman: 'axin', bookseller: 'jianbo' } as const satisfies Record<Recipient, ActorId>;
export const recipientIn = (room: string): Recipient | null => RECIPIENTS.find((r) => GIFT_ROOM[r] === room) ?? null;

/** The bouquet, who it went to, the moment it was sent (for Fern's walk), and whether they have said thank you. */
export type Gift = Bouquet & { to: Recipient; sent: number; thanked?: boolean };

export const sentToday = (gifts: readonly Gift[], day: string): boolean => gifts.some((g) => g.day === day);

/** What stands in their shop on `day`, if anything: the latest sent to them, unless it is over. */
export function giftIn(gifts: readonly Gift[], to: Recipient, day: string): Gift | null {
  const g = giftFor(gifts, to);
  return g && !bouquetGone(g, day) ? g : null;
}
export const giftFor = (gifts: readonly Gift[], to: Recipient): Gift | null => gifts.find((g) => g.to === to) ?? null;

/**
 * The gifts after sending one, or null if it cannot go: one has gone today already, it is to no one with a shop, or the
 * bouquet cannot be made from today's stand. Theirs is replaced, and those whose every stem is over are let go of.
 */
export function sendGift(gifts: readonly Gift[], o: { day: string; sales: readonly FlowerSale[]; flowers: readonly string[]; vase: string; to: string; sent: number }): Gift[] | null {
  if (sentToday(gifts, o.day) || !RECIPIENTS.includes(o.to as Recipient)) return null;
  const made = arrange(o.day, o.sales, o.flowers, o.vase);
  if (!made) return null;
  const kept = gifts.filter((g) => g.to !== o.to && !bouquetGone(g, o.day));
  return [...kept, { ...made, to: o.to as Recipient, sent: o.sent }];
}

/** Their thank-you said: once, the first time one walks in after it came. */
export const thankGift = (gifts: readonly Gift[], to: Recipient): Gift[] => gifts.map((g) => (g.to === to ? { ...g, thanked: true } : g));

/** The gifts read back from the shop's file: each kept only if it is whole, so a damaged one is simply not there. */
export function readGifts(v: unknown): Gift[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((g: Partial<Gift> | null) => {
    const b = readBouquet(g);
    if (!b || !RECIPIENTS.includes(g!.to as Recipient) || typeof g!.sent !== 'number') return [];
    return [{ ...b, to: g!.to!, sent: g!.sent, ...(g!.thanked ? { thanked: true } : {}) }];
  });
}
