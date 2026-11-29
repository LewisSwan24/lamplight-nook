import type { Season } from '../../shared/growth';
import type { Holiday } from '../../shared/holidays';
import { fill } from '../../shared/i18n';
import type { RoomId } from '../../shared/scenes';
import type { Period } from './daytime';
import type { ObjectId } from './objects';
import { dayLine, SKY_LINE } from './riverside';
import type { Sky } from './weather';

/**
 * The things in the flower shop and the bookshop (plan-2.0.md J26): clicked, the keeper says a line, the one that fits
 * the day first, then the plain ones in turn, as on the river street (J15). The globe turns; the buckets, the tables and
 * the plants shake. Since J34 the five shops of the first street too, each kept by one person, with the same eight
 * things in each under the shop's own names. Pure: where each thing is and what it says. main.ts has the keeper say
 * it; CafeScene moves things.
 */
export const OLD_SHOPS = ['print', 'studio', 'workshop', 'bakery', 'post'] as const;
export type OldShop = (typeof OLD_SHOPS)[number];
export type ThingShop = 'flowershop' | 'bookshop' | OldShop;
const OLD_THINGS = ['shelf', 'table', 'corner', 'window', 'clock', 'door', 'plants', 'cup'] as const;
export const SHOP_THINGS = {
  flowershop: ['stand', 'worktable', 'buckets', 'wreath', 'wallshelf', 'window', 'sidewindow', 'clock', 'door', 'plants'],
  bookshop: ['readingtable', 'globe', 'lowshelf', 'wallshelf', 'window', 'sidewindow', 'clock', 'door', 'plants'],
  ...(Object.fromEntries(OLD_SHOPS.map((room) => [room, OLD_THINGS])) as Record<OldShop, typeof OLD_THINGS>),
} as const;
export const isThingShop = (room: RoomId): room is ThingShop => room in SHOP_THINGS;
export type ShopThingId = (typeof SHOP_THINGS)[ThingShop][number];

/** The things only these rooms have a box for: drawn into the room's picture (scripts/art/flowershop.py, bookshop.py). */
export type ExtraId = 'wreath' | 'wallshelf' | 'globe';
export const EXTRA_BOXES: Record<'flowershop' | 'bookshop', { id: ExtraId; x: number; y: number; w: number; h: number }[]> = {
  flowershop: [{ id: 'wreath', x: 130, y: 18, w: 20, h: 20 }, { id: 'wallshelf', x: 150, y: 43, w: 44, h: 14 }],
  // The globe stands at the end of the corner piece (bookshop.py, CORNER), so its box lies over the low shelf's.
  bookshop: [{ id: 'globe', x: 169, y: 142, w: 15, h: 17 }, { id: 'wallshelf', x: 136, y: 31, w: 27, h: 26 }],
};
export const extraBoxes = (room: RoomId) => (room === 'flowershop' || room === 'bookshop' ? EXTRA_BOXES[room] : []);

/**
 * Which thing a box in the room answers for. The bookcase opens its catalogue and the lamp has its switch, as before;
 * the flower stand, which stood in for the home shop's bookshelf and so opened the town's record, is Fern's now.
 */
/** In the first street's shops (J34) the boxes are the same in each: the corner's piece is the workbench's. */
const OLD_THING_OF: Partial<Record<ObjectId, ShopThingId>> = {
  shelf: 'shelf', table: 'table', workbench: 'corner', window: 'window', sidewindow: 'window', clock: 'clock', frontdoor: 'door',
  plant: 'plants', plant2: 'plants', cup: 'cup',
};
const THING_OF: Record<ThingShop, Partial<Record<ObjectId, ShopThingId>>> = {
  ...(Object.fromEntries(OLD_SHOPS.map((room) => [room, OLD_THING_OF])) as Record<OldShop, typeof OLD_THING_OF>),
  flowershop: {
    shelf: 'stand', table: 'worktable', workbench: 'buckets', wreath: 'wreath', wallshelf: 'wallshelf', window: 'window', sidewindow: 'sidewindow',
    clock: 'clock', frontdoor: 'door', plant: 'plants', plant2: 'plants',
  },
  bookshop: {
    table: 'readingtable', workbench: 'lowshelf', globe: 'globe', wallshelf: 'wallshelf', window: 'window', sidewindow: 'sidewindow',
    clock: 'clock', frontdoor: 'door', plant: 'plants', plant2: 'plants',
  },
};
export function shopThing(room: RoomId, id: ObjectId): ShopThingId | null {
  return isThingShop(room) ? THING_OF[room][id] ?? null : null;
}

/** What moves when clicked: the globe goes round once, the rest give a little shake. */
export const THING_MOVES: Partial<Record<ShopThingId, 'spin' | 'wiggle'>> = {
  globe: 'spin', buckets: 'wiggle', worktable: 'wiggle', readingtable: 'wiggle', plants: 'wiggle', table: 'wiggle', corner: 'wiggle',
};
/** The room's piece that shakes for a thing (plants: the one clicked). */
export const WIGGLES: Partial<Record<ObjectId, string>> = { table: 'table', workbench: 'workbench', plant: 'plant_l', plant2: 'plant_r' };

/** Where the turning globe is drawn (scripts/art/globe.py), and how long one turn takes. */
export const GLOBE = { x: 170, y: 143, w: 13, h: 15, frames: 8, ms: 900 } as const;

export type ShopThingCtx = { season: Season; holiday: Holiday | null; sky: Sky; period: Period; time: string; turn: number };
/** Each thing's lines (`ui.shopthings.<shop>.<thing>`): `plain` to go round, and one each for what fits the day. */
export type ShopThingStrings = Record<ThingShop, Record<ShopThingId, Record<string, string | string[]>>>;

/** What the keeper says about a thing: a festival, rain or snow, the night, then the season, then the plain lines. */
export function shopThingLine(room: ThingShop, thing: ShopThingId, ctx: ShopThingCtx, S: ShopThingStrings): string {
  const line = dayLine(S[room][thing], [ctx.holiday, SKY_LINE[ctx.sky] ?? null, ctx.period === 'night' ? 'night' : null, ctx.season], ctx.turn);
  return fill(line, { time: ctx.time });
}
