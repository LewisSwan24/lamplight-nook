import { BOOK_IDS, bookOf, CUBBIES, PER_CUBBY, type BookId, type Cubby } from '../../shared/books';
import { localDay } from '../../shared/localday';
import { LANES } from './crowd';
import { doorOf, type ShopId } from './town';

/**
 * Uncle Page's round for old books (plan-2.0.md J37). Every Wednesday at three by the shop's clock he pushes his book
 * cart out of the bookshop, west along the river street and over the bridge, and stops a moment at four doors on the
 * first street, facing each; from the last he pushes it straight home. The cart is piled up after the first stop. Once
 * he is back, the shelf has a cubby of four books he collected, until next week's round. Pure and set by the clock;
 * StreetScene draws him, main.ts keeps the bookshop empty while he is out and adds the cubby.
 */

/** The day of the week (Sunday 0) and the hour he goes out. */
export const ROUND_DAY = 3;
export const ROUND_HOUR = 15;
/** The doors he stops at, west from the bridge. */
export const ROUND_STOPS: ShopId[] = ['post', 'bakery', 'studio', 'print'];
/** Pixels a second, pushing the cart (a stroll is 30), and how long he stands at each door. */
export const PUSH_SPEED = 24;
export const STOP_MS = 20_000;

type Leg = { from: number; to: number; ms: number; stop: ShopId | null };

/** The round leg by leg: out to each door and a stop there, then home. */
function legs(): Leg[] {
  const home = doorOf('bookshop').x;
  const out: Leg[] = [];
  let x = home;
  for (const stop of ROUND_STOPS) {
    const door = doorOf(stop).x;
    out.push({ from: x, to: door, ms: (Math.abs(door - x) / PUSH_SPEED) * 1000, stop: null });
    out.push({ from: door, to: door, ms: STOP_MS, stop });
    x = door;
  }
  out.push({ from: x, to: home, ms: (Math.abs(home - x) / PUSH_SPEED) * 1000, stop: null });
  return out;
}

/** How long the whole round takes. */
export const roundLength = (): number => legs().reduce((n, l) => n + l.ms, 0);

/** When the round goes out on `now`'s day, or null if it is not a Wednesday. */
export function roundStart(now: Date): Date | null {
  if (now.getDay() !== ROUND_DAY) return null;
  const s = new Date(now);
  s.setHours(ROUND_HOUR, 0, 0, 0);
  return s;
}

export type RoundWalk = { x: number; y: number; dir: 1 | -1; stopped: ShopId | null; full: boolean };

/** Where Uncle Page and his cart are at `now`, or null when he is not out on his round. */
export function roundAt(now: Date): RoundWalk | null {
  const start = roundStart(now);
  if (!start) return null;
  let t = now.getTime() - start.getTime();
  if (t < 0 || t > roundLength()) return null;
  const all = legs();
  const firstDone = all[0].ms + all[1].ms;
  const full = t >= firstDone;
  for (const leg of all) {
    if (t <= leg.ms) {
      const x = leg.from + (leg.to - leg.from) * (leg.ms ? t / leg.ms : 1);
      const dir = leg === all[all.length - 1] ? 1 : -1;
      return { x: leg.stop ? leg.to : Math.round(x), y: LANES[0], dir, stopped: leg.stop, full };
    }
    t -= leg.ms;
  }
  return null;
}

/** The day of the last round that is over by `now`: today's once he is back, else the Wednesday before. */
export function lastRound(now: Date): string {
  for (let back = 0; back < 8; back++) {
    const d = new Date(now);
    d.setDate(d.getDate() - back);
    const start = roundStart(d);
    if (start && start.getTime() + roundLength() <= now.getTime()) return localDay(start);
  }
  return localDay(now);
}

/** The four books collected on a round's day: none already on the shelf, the same for the whole week. */
export function collectedOn(day: string, taken: ReadonlySet<BookId>): BookId[] {
  let h = 2166136261;
  for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const pool = BOOK_IDS.filter((b) => !taken.has(b));
  const picked: BookId[] = [];
  while (picked.length < PER_CUBBY && pool.length) {
    h = Math.imul(h ^ (h >>> 13), 2654435761) >>> 0;
    picked.push(pool.splice(h % pool.length, 1)[0]);
  }
  return picked;
}

/**
 * The shelf with the collected cubby: next after the lists, or the last the case shows once it is full. A shop with no
 * list made yet has no shelf going, and he does not go out for one.
 */
export function withCollected(cubbies: readonly Cubby[], day: string, books: readonly BookId[]): Cubby[] {
  if (!cubbies.length || !books.length) return [...cubbies];
  const collected: Cubby = { topic: bookOf(books[0]).topic, work: 'collected', title: '', day, books: [...books], collected: true };
  const at = Math.min(cubbies.length, CUBBIES - 1);
  return [...cubbies.slice(0, at), collected, ...cubbies.slice(at)];
}
