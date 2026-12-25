import type { Crusts } from './ducks';
import type { OrderRecord } from './orders';
import type { Photo } from './album';
import type { GuestbookEntry } from './guestbook';
import type { MarketBuy } from './market';
import type { Loan } from './books';
import type { Bouquet } from './bouquet';
import type { OldMap } from './oldmap';
import type { Catch } from './fishing';
import type { Pressed } from './pressed';
import type { Spotted } from './stars';
import type { ClubNight } from './clubnights';
import type { Gift } from './gift';
import type { BookSale } from './rivervisits';
import type { FlowerSale } from './flowers';
import type { YearDays } from './mainstory';
import type { ConcertHeard } from './bandstand';
import type { StaffStories } from './staffstories';
import type { GuestId } from './types';

/** The town's streets: the first one, and the one along the river past the bridge at its far end (plan-2.0.md J0). */
export const STREETS = ['main', 'river'] as const;
export type StreetId = (typeof STREETS)[number];

/** Each shop's street, the shops of a street left to right (road-to-1.4.md D1, plan-2.0.md J0). */
export const SHOP_STREET = {
  cafe: 'main',
  study: 'main',
  print: 'main',
  studio: 'main',
  workshop: 'main',
  bakery: 'main',
  post: 'main',
  flowershop: 'river',
  bookshop: 'river',
} as const satisfies Record<string, StreetId>;

/** The town's shops. */
export type ShopId = keyof typeof SHOP_STREET;

export const streetOf = (id: ShopId): StreetId => SHOP_STREET[id];
export const shopsOn = (street: StreetId): ShopId[] => (Object.keys(SHOP_STREET) as ShopId[]).filter((id) => SHOP_STREET[id] === street);

/** Something gathered in the town and the day it came. */
export type Gathered = { id: string; date: string };

/**
 * What the town keeps beyond the home shop (road-to-1.4.md D7). The home shop is the one picked in settings (Q-D4), and
 * its count and what it gathered are still `ShopDays.done` and `grown`: they go wherever the counter goes.
 */
export type TownDays = {
  /** The other shops, each counting its own (D5). */
  shops: Partial<Record<ShopId, { done: number; grown: Gathered[] }>>;
  /** What stands on the street (D5). */
  street: Gathered[];
  /** How far each neighbour's story has got: the day each chapter was told (D4, shared/stories.ts). */
  stories: Partial<Record<GuestId, string[]>>;
  /** How far each member of staff's own story has got (plan-1.9.md I1, shared/staffstories.ts). Absent before 1.9. */
  staff?: StaffStories;
  /** How far the year's story has got: each chapter's day and works done by then (plan-2.0.md J7). Absent before 2.0. */
  year?: YearDays;
  /** How far the second year's story has got, the same way (plan-2.1.md K6). Absent before 2.1. */
  band?: YearDays;
  /** The third year's story, the lamps along the river path: the same (plan-2.1.md K243). Absent before. */
  path?: YearDays;
  /** The fourth year's story, the old ferry: the same (plan-2.1.md K284). Absent before. */
  ferry?: YearDays;
  /** The fifth year's story, the picture show on the bank: the same (plan-2.1.md K376). Absent before. */
  cinema?: YearDays;
  /** The evenings you lit the river lamps yourself: how many, and the last (plan-2.1.md K250). Absent before. */
  lit?: { n: number; day: string };
  /** The river band's concerts sat through (plan-2.1.md K6, shared/bandstand.ts). Absent before 2.1. */
  concerts?: ConcertHeard[];
  /** The first day the shop was open for each festival (plan-2.0.md J8, shared/holidays.ts). Absent before 2.0. */
  holidays?: Gathered[];
  /** The flower shop's recent sales: the day, the vase, who bought it (plan-2.0.md J12, shared/flowers.ts). Absent before. */
  flowers?: FlowerSale[];
  /** The bookshop's books taken home, one at a time, and when each went back (plan-2.0.md J13, shared/books.ts). Absent before. */
  loans?: Loan[];
  /** The bouquet you made up at the flower shop and took home (plan-2.0.md J28, shared/bouquet.ts). Absent before. */
  bouquet?: Bouquet;
  /** Uncle Page's old map, the pieces put in and the day it was done (plan-2.0.md J29, shared/oldmap.ts). Absent before. */
  oldmap?: OldMap;
  /** Each kind of fish caught off the dock: the first day and how many since (plan-2.0.md J31, shared/fishing.ts). */
  fish?: Catch[];
  /** The constellations found through the belfry's telescope: the first night of each (plan-2.0.md J46, shared/stars.ts). */
  stars?: Spotted[];
  /** Each kind of flower pressed: the first day and how many since (plan-2.0.md J40, shared/pressed.ts). */
  pressed?: Pressed[];
  /** The day Fern last pressed a stem from her stand for you (J40). Absent before. */
  pressedGift?: string;
  /** The book club evenings you sat in on, and how you answered (plan-2.0.md J42, shared/clubnights.ts). */
  clubNights?: ClubNight[];
  /** The bouquets sent to neighbours, the latest to each (plan-2.0.md J32, shared/gift.ts). Absent before. */
  gifts?: Gift[];
  /** Who came into the bookshop this past week and what they bought (plan-2.0.md J33, shared/rivervisits.ts). */
  bookSales?: BookSale[];
  /** Today's bag of bread crusts for the ducks: the day it was given, handfuls left (plan-2.0.md J35, shared/ducks.ts). */
  crusts?: Crusts;
  /** The festival orders made up for the flower shop, and collected (plan-2.0.md J38, shared/orders.ts). */
  orders?: OrderRecord[];
  /** The things taken home from the night market on the bridge, one a festival (plan-2.0.md J19, shared/market.ts). */
  market?: MarketBuy[];
  /** The pictures of the street in the town's record, each in its file beside the save (plan-2.0.md J23, shared/album.ts). */
  album?: Photo[];
  /** The lines neighbours wrote in the guestbook on the home shop's counter, oldest first (plan-2.0.md J47, shared/guestbook.ts). */
  guestbook?: GuestbookEntry[];
};

export const emptyTown = (): TownDays => ({ shops: {}, street: [], stories: {} });

/** In `ShopDays.told` once the shop has been seen moving onto the street, or never had to. */
export const TOWN_MOVE = 'town-move';
