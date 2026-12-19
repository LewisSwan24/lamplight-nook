import type { Season } from '../../shared/growth';
import type { Period } from './daytime';
import type { Sky } from './weather';

/**
 * A kite from the bridge in spring (plan-2.0.md J44). On a spring day under a dry sky a click on the bridge offers three
 * kites. The one picked rises over the river on a string from the reel at the bridge rail, sways in the wind and is
 * tugged by a gust now and then. It is reeled higher or lower, and comes down when taken in or when the weather or the
 * season turns. With less motion asked for it hangs still at its height. Places are on the river street's own picture.
 */
export const KITES = ['swallow', 'carp', 'butterfly'] as const;
export type KiteId = (typeof KITES)[number];

type Point = { x: number; y: number };

/** The skies a kite stays down in. */
const GROUNDED: readonly Sky[] = ['rain', 'storm', 'fog', 'snow'];

export const flyable = (season: Season, sky: Sky, period: Period): boolean => season === 'spring' && period === 'day' && !GROUNDED.includes(sky);

/**
 * Where the reel sits on the bridge rail; the kite's three heights, low to high, and how far out over the river each
 * is (higher is further out); how long it takes to go up or come down, and to climb to a new height; its sway; and the
 * gusts, one somewhere in each `everyMs`, lasting `ms`, that pull it out and up by `pull`.
 */
export const KITE = {
  hand: { x: 62, y: 111 },
  heights: [64, 46, 28],
  xs: [46, 38, 30],
  riseMs: 3000,
  climbMs: 1500,
  swayMs: 4200,
  sway: 4,
  bob: 2,
  gust: { everyMs: 12_000, ms: 1600, pull: 8 },
} as const;

/** A kite in the air: which, at which height, and where it was when last sent somewhere (at `at`), or coming down. */
export type Flight = { kite: KiteId; level: number; from: Point; at: number; down: boolean };
export type KiteAt = { x: number; y: number; tilt: number; gust: number; landed: boolean };
type Air = { windy: boolean; calm: boolean };

/** Let a kite go from the reel: it rises to the middle height. */
export const launch = (kite: KiteId, now: number): Flight => ({ kite, level: 1, from: { ...KITE.hand }, at: now, down: false });

/** Reel it higher (1) or lower (-1) from where it is now; the same flight when the string goes no further. */
export function reel(f: Flight, way: 1 | -1, now: number, at: Point): Flight {
  const level = f.level + way;
  if (f.down || level < 0 || level >= KITE.heights.length) return f;
  return { ...f, level, from: { x: at.x, y: at.y }, at: now };
}

/** Take it in: it comes back down to the reel from where it is now. */
export const takeIn = (f: Flight, now: number, at: Point): Flight => ({ ...f, from: { x: at.x, y: at.y }, at: now, down: true });

/** How hard a gust is pulling `t` ms into the flight, 0 to 1: one in each stretch, somewhere the stretch picks. */
export function gustAt(t: number): number {
  const G = KITE.gust;
  const n = Math.floor(t / G.everyMs);
  const start = n * G.everyMs + (((Math.imul(n + 7, 2654435761) >>> 0) % 1000) / 1000) * (G.everyMs - G.ms);
  const p = (t - start) / G.ms;
  return p > 0 && p < 1 ? Math.sin(Math.PI * p) : 0;
}

/** Where the kite is `now`: eased from where it was to where it is going, with the sway and the gusts once it is up. */
export function kiteAt(f: Flight, now: number, air: Air): KiteAt {
  const target = f.down ? KITE.hand : { x: KITE.xs[f.level], y: KITE.heights[f.level] };
  const span = f.down || (f.from.x === KITE.hand.x && f.from.y === KITE.hand.y) ? KITE.riseMs : KITE.climbMs;
  const p = air.calm ? 1 : Math.min(1, Math.max(0, (now - f.at) / span));
  const eased = 1 - (1 - p) * (1 - p);
  let x = f.from.x + (target.x - f.from.x) * eased;
  let y = f.from.y + (target.y - f.from.y) * eased;
  if (f.down) return { x, y, tilt: 0, gust: 0, landed: p >= 1 };
  if (air.calm) return { x, y, tilt: 0, gust: 0, landed: false };
  // The sway and the gusts come in as it goes up, so it leaves the reel steadily.
  const up = f.from.y === KITE.hand.y ? p : 1;
  const w = (Math.PI * 2 * now) / KITE.swayMs;
  const gust = gustAt(now) * up;
  const sway = KITE.sway * (air.windy ? 2 : 1) * up;
  x += sway * Math.sin(w) - KITE.gust.pull * gust;
  y += KITE.bob * up * Math.sin(w * 1.43) - KITE.gust.pull * 0.6 * gust;
  return { x, y, tilt: 0.12 * up * Math.sin(w + 0.8) - 0.3 * gust, gust, landed: false };
}

/** The string from the reel to the kite, sagging a little under its own weight: `n` + 1 points, ends exact. */
export function stringPoints(hand: Point, kite: Point, n = 12): Point[] {
  const sag = 0.15 * Math.hypot(kite.x - hand.x, kite.y - hand.y);
  const c = { x: (hand.x + kite.x) / 2, y: (hand.y + kite.y) / 2 + sag };
  return Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0) return { ...hand };
    if (i === n) return { ...kite };
    const t = i / n;
    const a = (1 - t) * (1 - t);
    const b = 2 * t * (1 - t);
    return { x: a * hand.x + b * c.x + t * t * kite.x, y: a * hand.y + b * c.y + t * t * kite.y };
  });
}

/** Whether a click at (x, y) is on the kite whose middle is at `at`. */
export const kiteHit = (at: Point, x: number, y: number): boolean => Math.abs(x - at.x) <= 8 && Math.abs(y - at.y) <= 7;

/** The told key for the first kite of a spring: one a year. */
export const kiteTold = (day: string): string => `kite-${day.slice(0, 4)}`;
