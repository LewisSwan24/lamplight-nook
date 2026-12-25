import type { Period } from './daytime';
import type { Outside } from './streetdecor';
import { RIVER, TOWN } from './town';

/**
 * The river in front of the river street through the day (plan-2.0.md J5): the water follows the weather, two ducks swim
 * to and fro, a boat goes by now and then, and three festivals are kept on it, a dragon boat by day and lanterns afloat
 * in the evening. Pure: what is on the water at a moment, along the river street from its left end; RiverView.ts draws
 * it, and scripts/art/riverlife.py draws the pieces (river-life.png, river-life.json).
 */

/**
 * The open water: in the street's rows, from just under the stone edge (river.py) to the bottom of the picture; along
 * the river street, from where the bridge ends (its shadow lies on the water under it) to the far end.
 */
export const WATER = { top: TOWN.road + 4, bottom: TOWN.height, left: RIVER.bridge.x + RIVER.bridge.w - RIVER.x } as const;

export type Water = 'calm' | 'ripples' | 'ice' | 'glint';

/** Rain rings the water, a winter's snow freezes it over, the sun glints on it by day; otherwise it lies calm. */
export function waterOf(outside: Outside, period: Period): Water {
  if (outside.sky === 'rain' || outside.sky === 'storm') return 'ripples';
  if (outside.sky === 'snow' && outside.season === 'winter') return 'ice';
  if (outside.sky === 'clear' && period === 'day') return 'glint';
  return 'calm';
}

/** What the season puts on the river (plan-2.0.md J21): spring's petals and autumn's leaves drifting, summer's lotus leaves by the banks, skaters on winter's ice. */
export type RiverSeason = 'petals' | 'pads' | 'leaves' | 'skaters';

export type RiverOut = { water: Water; ducks: boolean; boat: boolean; dragonBoat: boolean; lanterns: 'lotus' | 'moon' | null; season: RiverSeason | null };

/**
 * What is out on the river: nothing on the ice; the ducks asleep at night and sheltering in a storm, when nobody rows
 * out either; on the dragon boat festival the dragon boat instead of the little boat, by day; on the lantern festival
 * lotus lanterns and at mid-autumn moon lanterns, afloat from dusk.
 */
export function riverOut(outside: Outside, period: Period): RiverOut {
  const water = waterOf(outside, period);
  const open = water !== 'ice';
  const light = period !== 'night';
  const dragonBoat = open && light && outside.holiday === 'dragon_boat';
  const evening = period === 'dusk' || period === 'night';
  const lanterns = !open || !evening ? null : outside.holiday === 'lantern' ? 'lotus' : outside.holiday === 'mid_autumn' ? 'moon' : null;
  // Once it has frozen people skate on it, but not in the dark.
  const season = !open ? (period === 'night' ? null : 'skaters') : outside.season === 'spring' ? 'petals' : outside.season === 'summer' ? 'pads' : outside.season === 'autumn' ? 'leaves' : null;
  return {
    season,
    water,
    ducks: open && light && outside.sky !== 'storm',
    boat: open && light && outside.sky !== 'storm' && !dragonBoat,
    dragonBoat,
    lanterns,
  };
}

/** A piece on the water: `x` its middle along the river street, `y` its waterline; `flip` when it faces left. */
export type Thing = { kind: 'duck' | 'boat' | 'dragonboat' | 'lantern' | 'moonlantern' | 'crumbs' | 'petal' | 'leaf' | 'pad' | 'skater'; x: number; y: number; flip: boolean; frame: number };

/**
 * A handful of crusts scattered on the water (plan-2.0.md J35): where along the river street, when, and how many ducks
 * come for it.
 */
export type Feeding = { x: number; at: number; ducks: number };
/** The ducks are at the crumbs `comeMs` after they fall, eat until `eatMs`, and are back on their way by `goMs`. */
export const FEED = { comeMs: 2500, eatMs: 7000, goMs: 9500 } as const;

/**
 * How many ducks come for a handful: four on a fine day, two in the rain or the snow or all winter (the other two stay
 * in the reeds), none when they are not out at all, at night, in a storm or with the river frozen over.
 */
export function duckCount(outside: Outside, period: Period): number {
  if (!riverOut(outside, period).ducks) return 0;
  return outside.sky === 'rain' || outside.sky === 'snow' || outside.season === 'winter' ? 2 : 4;
}

/** Round the crumbs, each duck's place while it eats: the two who live there first, then the two from the reeds. */
const AT_CRUMBS = [{ dx: -8, dy: 13 }, { dx: 8, dy: 19 }, { dx: 8, dy: 13 }, { dx: -8, dy: 19 }] as const;
/** Where the crumbs float: their middle, and their waterline under the top of the water. */
const CRUMBS_DY = 17;

/** How far over to the crumbs a duck is, 0 (where it would be) to 1 (at them), eased in and out. */
function drawn(t: number, calm: boolean): number {
  if (t < 0 || t >= FEED.goMs) return 0;
  if (calm) return t < FEED.eatMs ? 1 : 0;
  const ease = (k: number) => k * k * (3 - 2 * k);
  if (t < FEED.comeMs) return ease(t / FEED.comeMs);
  if (t < FEED.eatMs) return 1;
  return ease(1 - (t - FEED.eatMs) / (FEED.goMs - FEED.eatMs));
}

/** The lantern you set out tonight (plan-2.1.md K36): where it went in, and when, or before now if it is out already. */
export type OwnLantern = { kind: 'lantern' | 'moonlantern'; x: number; at: number };
export function ownLantern(now: number, l: OwnLantern, calm: boolean): Thing {
  const span = RIVER.width - WATER.left;
  const gone = calm ? 0 : Math.max(0, now - l.at);
  return { kind: l.kind, x: Math.round(WATER.left + ((l.x - WATER.left + (gone * LANTERNS.speed) / 1000 + span) % span)), y: LANTERNS.rows[1], flip: false, frame: 0 };
}

/** The two ducks: where along the river each paddles, how fast (pixels a second), where it starts and its waterline. */
const DUCKS = [
  { left: WATER.left + 20, right: RIVER.width - 40, speed: 8, phase: 120, y: WATER.top + 12 },
  { left: WATER.left + 40, right: RIVER.width - 60, speed: 6, phase: 700, y: WATER.top + 19 },
] as const;
/** The little rowing boat, left to right every two and a half minutes; the dragon boat more often, on its day. */
export const BOAT = { everyMs: 150_000, crossMs: 45_000, from: WATER.left + 16, to: RIVER.width - 16, y: WATER.top + 21 } as const;
export const DRAGON_BOAT = { everyMs: 70_000, crossMs: 30_000, from: WATER.left + 34, to: RIVER.width - 34, y: WATER.bottom - 1 } as const;
/** The lanterns, drifting slowly downstream (to the right), spread along the river street in three rows. */
const LANTERNS = { count: 7, speed: 4, rows: [WATER.top + 9, WATER.top + 15, WATER.top + 21] } as const;
/** Spring's petals and autumn's leaves, carried slowly down the river in loose rows; how many of each picture there are. */
const DRIFT = { petal: { count: 10, speed: 5, pictures: 3 }, leaf: { count: 8, speed: 4, pictures: 2 } } as const;
const DRIFT_ROWS = [WATER.top + 4, WATER.top + 9, WATER.top + 14, WATER.top + 18, WATER.top + 23] as const;
/** Summer's lotus leaves, still in clumps along the near bank and the far edge, clear of the dock; frame 1 has a flower. */
const PADS = [
  [WATER.left + 10, 5, 0], [WATER.left + 19, 4, 1], [WATER.left + 27, 6, 0], [WATER.left + 160, 23, 0], [WATER.left + 170, 24, 1],
  [300, 5, 0], [310, 4, 0], [318, 6, 1], [470, 24, 0], [480, 23, 0], [600, 5, 1], [610, 6, 0], [RIVER.width - 20, 23, 0], [RIVER.width - 11, 24, 1],
] as const;
/** Two skaters going up and down the ice, one quicker; their two pictures, the push with each foot. */
const SKATERS = [
  { left: WATER.left + 20, right: RIVER.width - 30, speed: 22, phase: 60, y: WATER.top + 12 },
  { left: WATER.left + 50, right: RIVER.width - 60, speed: 15, phase: 420, y: WATER.top + 20 },
] as const;
const STRIDE_MS = 500;
/** How long each of the ducks' two paddling pictures shows. */
const PADDLE_MS = 400;

/** Back and forth between two ends: where, and whether heading back (left). */
function toAndFro(left: number, right: number, travelled: number): { x: number; back: boolean } {
  const span = right - left;
  const d = ((travelled % (2 * span)) + 2 * span) % (2 * span);
  return d < span ? { x: left + d, back: false } : { x: left + 2 * span - d, back: true };
}

/** Where a crossing is at `now`, or null between crossings. */
function crossing(now: number, c: { everyMs: number; crossMs: number; from: number; to: number }): number | null {
  const k = now % c.everyMs;
  return k < c.crossMs ? c.from + ((c.to - c.from) * k) / c.crossMs : null;
}

/**
 * What is on the water at `now` (ms). With less motion asked for nothing moves: the ducks and the lanterns rest where
 * they start, and no boat crosses.
 */
export function riverThings(now: number, out: RiverOut, calm: boolean, feeding: Feeding | null = null): Thing[] {
  const t = calm ? 0 : now;
  const things: Thing[] = [];
  const since = feeding ? now - feeding.at : -1;
  if (feeding && since >= 0 && since < FEED.eatMs) {
    const frame = since < FEED.comeMs ? 0 : since < (FEED.comeMs + FEED.eatMs) / 2 ? 1 : 2;
    things.push({ kind: 'crumbs', x: feeding.x, y: WATER.top + CRUMBS_DY, flip: false, frame });
  }
  if (out.ducks) {
    const w = feeding ? drawn(since, calm) : 0;
    const coming = feeding?.ducks ?? 0;
    // The two from the reeds paddle out from the nearer end of the river street, and back into it.
    const reeds = feeding && feeding.x < (WATER.left + RIVER.width) / 2 ? WATER.left + 4 : RIVER.width - 4;
    const ducks = [...DUCKS.map((d) => ({ ...toAndFro(d.left, d.right, d.phase + (t * d.speed) / 1000), y: d.y })),
      ...AT_CRUMBS.slice(2).map((s) => ({ x: reeds, back: reeds > (feeding?.x ?? 0), y: WATER.top + s.dy }))];
    ducks.forEach((d, i) => {
      const comes = feeding !== null && i < coming && w > 0;
      if (i >= DUCKS.length && !comes) return;
      const frame = Math.floor(t / PADDLE_MS) % 2;
      if (!comes) return void things.push({ kind: 'duck', x: Math.round(d.x), y: d.y, flip: d.back, frame });
      const to = { x: feeding!.x + AT_CRUMBS[i].dx, y: WATER.top + AT_CRUMBS[i].dy };
      const x = Math.round(d.x + (to.x - d.x) * w);
      const y = Math.round(d.y + (to.y - d.y) * w);
      // On the way over each faces the crumbs; going, the way it goes.
      const flip = since < FEED.eatMs ? x > feeding!.x || (x === feeding!.x && to.x < d.x) : d.x < x;
      things.push({ kind: 'duck', x, y, flip, frame });
    });
  }
  if (!calm && out.boat) {
    const x = crossing(now, BOAT);
    if (x !== null) things.push({ kind: 'boat', x: Math.round(x), y: BOAT.y, flip: false, frame: 0 });
  }
  if (!calm && out.dragonBoat) {
    const x = crossing(now, DRAGON_BOAT);
    if (x !== null) things.push({ kind: 'dragonboat', x: Math.round(x), y: DRAGON_BOAT.y, flip: false, frame: 0 });
  }
  if (out.season === 'petals' || out.season === 'leaves') {
    const kind = out.season === 'petals' ? 'petal' : 'leaf';
    const d = DRIFT[kind];
    const span = RIVER.width - WATER.left;
    for (let i = 0; i < d.count; i++) {
      // Spread unevenly, so they do not go by like a fence.
      const x = WATER.left + (((i * span) / d.count + ((i * 37) % 23) + (t * d.speed) / 1000) % span);
      things.push({ kind, x: Math.round(x), y: DRIFT_ROWS[(i * 3) % DRIFT_ROWS.length], flip: i % 2 === 1, frame: i % d.pictures });
    }
  }
  if (out.season === 'pads') for (const [x, dy, frame] of PADS) things.push({ kind: 'pad', x, y: WATER.top + dy, flip: x % 2 === 0, frame });
  if (out.season === 'skaters') {
    for (const k of SKATERS) {
      const at = toAndFro(k.left, k.right, k.phase + (t * k.speed) / 1000);
      things.push({ kind: 'skater', x: Math.round(at.x), y: k.y, flip: at.back, frame: Math.floor(t / STRIDE_MS) % 2 });
    }
  }
  if (out.lanterns) {
    const kind = out.lanterns === 'lotus' ? 'lantern' : 'moonlantern';
    for (let i = 0; i < LANTERNS.count; i++) {
      const span = RIVER.width - WATER.left;
      const x = WATER.left + (((i * span) / LANTERNS.count + (t * LANTERNS.speed) / 1000) % span);
      things.push({ kind, x: Math.round(x), y: LANTERNS.rows[i % LANTERNS.rows.length], flip: false, frame: 0 });
    }
  }
  return things;
}
