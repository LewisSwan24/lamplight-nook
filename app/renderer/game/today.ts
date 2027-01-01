import type { ActorId, GuestId } from '../../shared/types';
import { birthdayOn, termOn, type Term } from '../../shared/calendar';
import { CONCERT } from '../../shared/bandstand';
import { CLUB_DAY } from '../../shared/clubnights';
import { HOURS, HOURS_SHOPS, type HoursShop } from '../../shared/hours';
import { festivalOn, holidayOn, type Holiday } from '../../shared/holidays';
import { localDay } from '../../shared/localday';
import { fullOn } from '../../shared/moon';
import { showerOn, type Shower } from '../../shared/sights';
import { MARKET_HOURS } from '../../shared/market';
import { eveOf } from '../../shared/orders';
import { CLUB_FROM, CLUB_TO } from './bookclub';
import { ROUND_DAY, ROUND_HOUR } from './bookround';
import type { ShopId } from './town';
import { skyOn, type Sky } from './weather';

/**
 * What is on in the town (plan-2.1.md K7): today by the hour, and the six days after it. Pure, from the date and how far
 * the town has got; main.ts says what is waiting right now, and ui/today.ts draws the card.
 */
export type TownSoFar = {
  /** The bookshop's club meets, its cart goes round, and the band plays: each only once it has begun. */
  club: boolean; round: boolean; concerts: boolean;
};
/** `from` and `to` in hours of the day; one with neither is for the whole day. */
export type TownEvent =
  | { kind: 'holiday' | 'dressed'; holiday: Holiday }
  | { kind: 'term'; term: Term }
  | { kind: 'birthday'; who: ActorId }
  | { kind: 'orders' }
  /** In the sky that night, if it is clear (K184). */
  | { kind: 'fullMoon' }
  | { kind: 'shower'; shower: Shower }
  | { kind: 'rest'; shop: HoursShop }
  | { kind: 'market' | 'club' | 'round' | 'concert'; from: number; to: number | null };

/** Which days shut the evening out of doors down. */
const STORM: Sky = 'storm';

export function eventsOn(date: Date, so: TownSoFar): TownEvent[] {
  const out: TownEvent[] = [];
  const holiday = holidayOn(date);
  // Christmas is the 25th; from the 18th the town is only dressed for it.
  const itself = festivalOn(date);
  if (itself) out.push({ kind: 'holiday', holiday: itself });
  else if (holiday) out.push({ kind: 'dressed', holiday });
  const term = termOn(date);
  if (term) out.push({ kind: 'term', term });
  for (const who of birthdayOn(date)) out.push({ kind: 'birthday', who });
  const shower = showerOn(date);
  if (shower && skyOn(date) === 'clear') out.push({ kind: 'shower', shower });
  if (fullOn(date) && skyOn(date) === 'clear') out.push({ kind: 'fullMoon' });
  if (eveOf(localDay(date))) out.push({ kind: 'orders' });
  for (const shop of HOURS_SHOPS) if (HOURS[shop].rest === date.getDay()) out.push({ kind: 'rest', shop });
  if (so.round && date.getDay() === ROUND_DAY) out.push({ kind: 'round', from: ROUND_HOUR, to: null });
  if (holiday) out.push({ kind: 'market', from: MARKET_HOURS[0], to: MARKET_HOURS[1] });
  if (so.club && date.getDay() === CLUB_DAY) out.push({ kind: 'club', from: CLUB_FROM, to: CLUB_TO });
  if (so.concerts && date.getDay() === CONCERT.weekday && skyOn(date) !== STORM) out.push({ kind: 'concert', from: CONCERT.from, to: CONCERT.to });
  return out;
}

export type TownDay = { date: Date; sky: Sky; events: TownEvent[] };
/** The six days after `from`; a festival is told only on its first day, so a week of it is not seven rows. */
export const weekAfter = (from: Date, so: TownSoFar): TownDay[] =>
  Array.from({ length: 6 }, (_, i) => {
    const date = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i + 1, 12);
    return { date, sky: skyOn(date), events: eventsOn(date, so).filter((e) => e.kind !== 'rest' && e.kind !== 'dressed') };
  });

/** Whether it is on now, still to come today, or over. */
export function whenOf(e: TownEvent, now: Date): 'all' | 'soon' | 'now' | 'over' {
  if (!('from' in e)) return 'all';
  const hour = now.getHours() + now.getMinutes() / 60;
  // The cart is about for a good half hour.
  const to = e.to ?? e.from + 0.6;
  return hour < e.from ? 'soon' : hour < to ? 'now' : 'over';
}

/** Where to go for it: a shop's door, or a point along the town. */
export const placeOf = (e: TownEvent, at: { bridge: number; stage: number }): ShopId | number | null => {
  switch (e.kind) {
    case 'market': case 'fullMoon': return at.bridge;
    case 'shower': return at.stage;
    case 'concert': return at.stage;
    case 'club': case 'round': return 'bookshop';
    case 'orders': return 'flowershop';
    case 'rest': return e.shop;
    default: return null;
  }
};

/** What is waiting for you right now, beside the day's own: each with where a click takes you. */
export type Waiting =
  | { kind: 'story'; who: GuestId | ActorId; go: () => void }
  | { kind: 'note'; text: string; go: () => void; /** Ticks it off, or puts it back (plan-2.1.md K442). */ done: (on: boolean) => Promise<unknown>; /** It comes again, so ticking it moves it on. */ again: boolean }
  | { kind: 'favour' | 'favourDone'; who: GuestId; go: () => void }
  | { kind: 'water' | 'bloom' | 'decks'; go: () => void }
  | { kind: 'habits'; text: string; go: () => void }
  | { kind: 'count'; text: string; go: () => void; /** What it belongs to, when it is not something to see to (plan-2.1.md K397): the town, or something to look back at. */ of?: 'town' | 'look' }
  | { kind: 'angler' | 'stars' | 'letter' | 'lantern'; go: () => void };
