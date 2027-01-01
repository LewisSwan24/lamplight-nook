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
export type ThingShop = 'flowershop' | 'bookshop' | 'clinic' | 'school' | 'countinghouse' | OldShop;
const OLD_THINGS = ['shelf', 'table', 'corner', 'window', 'clock', 'door', 'plants', 'cup'] as const;
export const SHOP_THINGS = {
  flowershop: ['stand', 'worktable', 'buckets', 'wreath', 'wallshelf', 'window', 'sidewindow', 'clock', 'door', 'plants'],
  bookshop: ['readingtable', 'globe', 'lowshelf', 'wallshelf', 'window', 'sidewindow', 'clock', 'door', 'plants'],
  clinic: ['bigbook', 'bodychart', 'window', 'clock', 'door', 'plants'],
  school: ['lessonbook', 'window', 'clock', 'door', 'plants'],
  countinghouse: ['noticeboard', 'window', 'clock', 'door', 'plants'],
  ...(Object.fromEntries(OLD_SHOPS.map((room) => [room, OLD_THINGS])) as Record<OldShop, typeof OLD_THINGS>),
} as const;
export const isThingShop = (room: RoomId): room is ThingShop => room in SHOP_THINGS;
export type ShopThingId = (typeof SHOP_THINGS)[ThingShop][number];

/** The things only these rooms have a box for: drawn into the room's picture (scripts/art/flowershop.py, bookshop.py). */
export type ExtraId = 'wreath' | 'wallshelf' | 'globe' | 'bodychart' | 'visitsbook' | 'cookbook' | 'menuboard' | 'buylist' | 'daybook' | 'seedchart' | 'filebox' | 'graphboard' | 'cardindex' | 'letterrack' | 'photorack' | 'sampletrays' | 'plandrawers' | 'projector' | 'readinglist' | 'papertrays' | 'longboard' | 'rollbook' | 'scoreboard' | 'figures' | 'orderbook' | 'timecards'
  | 'typewriter' | 'twopages' | 'copystand'
  | 'cuttingtable' | 'lighttable' | 'pixelboard'
  | 'posterrolls' | 'foldingtable' | 'labelstand'
  | 'ballotbox' | 'applyboard'
  | 'twinboxes' | 'keyhooks' | 'sortingtable'
  | 'writingdesk' | 'noteboard' | 'planner' | 'routeboard' | 'timershelf' | 'tripod' | 'cabinet' | 'gamebox' | 'lanternshelf' | 'portraitcorner' | 'folkbook' | 'newsrack';
/** The home shop's own tools (shared/places.ts, HOME), in the cafe and the study alike. */
// The telephone hangs over the route board: a click there answers the telephone, so the board's box begins below it.
const HOME_BOXES: { id: ExtraId; x: number; y: number; w: number; h: number }[] = [
  { id: 'writingdesk', x: 84, y: 40, w: 22, h: 18 }, { id: 'noteboard', x: 124, y: 38, w: 22, h: 18 }, { id: 'planner', x: 150, y: 38, w: 22, h: 18 },
  { id: 'routeboard', x: 175, y: 46, w: 22, h: 14 }, { id: 'timershelf', x: 200, y: 40, w: 22, h: 18 }, { id: 'tripod', x: 260, y: 40, w: 22, h: 18 },
  // The chest of three drawers has always stood there.
  { id: 'cabinet', x: 65, y: 98, w: 14, h: 23 }, { id: 'gamebox', x: 223, y: 40, w: 22, h: 18 },
];
export const EXTRA_BOXES: Partial<Record<RoomId, { id: ExtraId; x: number; y: number; w: number; h: number }[]>> = {
  cafe: HOME_BOXES,
  study: HOME_BOXES,
  flowershop: [{ id: 'wreath', x: 130, y: 18, w: 20, h: 20 }, { id: 'wallshelf', x: 150, y: 38, w: 44, h: 19 }, { id: 'daybook', x: 236, y: 35, w: 22, h: 18 }, { id: 'seedchart', x: 262, y: 35, w: 22, h: 18 }, { id: 'lanternshelf', x: 90, y: 38, w: 22, h: 18 }],
  // The globe stands at the end of the corner piece (bookshop.py, CORNER), so its box lies over the low shelf's.
  bookshop: [{ id: 'globe', x: 169, y: 142, w: 15, h: 17 }, { id: 'wallshelf', x: 136, y: 31, w: 27, h: 26 }, { id: 'readinglist', x: 236, y: 35, w: 22, h: 18 }, { id: 'papertrays', x: 262, y: 35, w: 22, h: 18 },
    { id: 'typewriter', x: 24, y: 37, w: 22, h: 18 }, { id: 'twopages', x: 54, y: 37, w: 22, h: 18 }, { id: 'copystand', x: 200, y: 37, w: 22, h: 18 }, { id: 'folkbook', x: 90, y: 38, w: 22, h: 18 }],
  // What the small tools live in (shared/places.ts): drawn by scripts/art/clinic.py and places.py.
  countinghouse: [{ id: 'figures', x: 126, y: 13, w: 53, h: 32 }, { id: 'orderbook', x: 238, y: 24, w: 16, h: 22 }, { id: 'timecards', x: 259, y: 23, w: 23, h: 24 }],
  school: [{ id: 'longboard', x: 126, y: 13, w: 53, h: 32 }, { id: 'rollbook', x: 238, y: 24, w: 16, h: 22 }, { id: 'scoreboard', x: 259, y: 23, w: 23, h: 24 }],
  clinic: [{ id: 'bodychart', x: 136, y: 14, w: 26, h: 34 }, { id: 'visitsbook', x: 238, y: 23, w: 16, h: 22 }],
  bakery: [{ id: 'cookbook', x: 27, y: 112, w: 15, h: 14 }, { id: 'menuboard', x: 263, y: 27, w: 22, h: 20 }, { id: 'buylist', x: 245, y: 28, w: 15, h: 19 }],
  studio: [{ id: 'plandrawers', x: 236, y: 35, w: 22, h: 18 }, { id: 'projector', x: 262, y: 35, w: 22, h: 18 },
    { id: 'cuttingtable', x: 24, y: 37, w: 22, h: 18 }, { id: 'lighttable', x: 54, y: 37, w: 22, h: 18 }, { id: 'pixelboard', x: 200, y: 41, w: 22, h: 18 }, { id: 'portraitcorner', x: 92, y: 38, w: 22, h: 18 }],
  print: [{ id: 'photorack', x: 236, y: 35, w: 22, h: 18 }, { id: 'sampletrays', x: 262, y: 35, w: 22, h: 18 },
    { id: 'posterrolls', x: 24, y: 37, w: 22, h: 18 }, { id: 'foldingtable', x: 84, y: 37, w: 22, h: 18 }, { id: 'labelstand', x: 200, y: 37, w: 22, h: 18 }, { id: 'newsrack', x: 158, y: 38, w: 22, h: 18 }],
  post: [{ id: 'cardindex', x: 236, y: 35, w: 22, h: 18 }, { id: 'letterrack', x: 262, y: 35, w: 22, h: 18 },
    { id: 'ballotbox', x: 24, y: 37, w: 22, h: 18 }, { id: 'applyboard', x: 54, y: 37, w: 22, h: 18 }],
  workshop: [{ id: 'filebox', x: 236, y: 35, w: 22, h: 18 }, { id: 'graphboard', x: 262, y: 35, w: 22, h: 18 },
    { id: 'twinboxes', x: 24, y: 37, w: 22, h: 18 }, { id: 'keyhooks', x: 54, y: 37, w: 22, h: 18 }, { id: 'sortingtable', x: 200, y: 37, w: 22, h: 18 }],
};
export const extraBoxes = (room: RoomId) => EXTRA_BOXES[room] ?? [];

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
  countinghouse: { figures: 'noticeboard', window: 'window', sidewindow: 'window', clock: 'clock', frontdoor: 'door', plant: 'plants', plant2: 'plants' },
  school: { table: 'lessonbook', window: 'window', sidewindow: 'window', clock: 'clock', frontdoor: 'door', plant: 'plants', plant2: 'plants' },
  clinic: { table: 'bigbook', bodychart: 'bodychart', window: 'window', sidewindow: 'window', clock: 'clock', frontdoor: 'door', plant: 'plants', plant2: 'plants' },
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
  globe: 'spin', buckets: 'wiggle', worktable: 'wiggle', readingtable: 'wiggle', bigbook: 'wiggle', lessonbook: 'wiggle', plants: 'wiggle', table: 'wiggle', corner: 'wiggle',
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
