import type { Season } from '../../shared/growth';
import type { Holiday } from '../../shared/holidays';
import { fill } from '../../shared/i18n';
import type { TowerStage } from '../../shared/tower';
import type { BandLook } from '../../shared/bandstand';
import type { Period } from './daytime';
import { RIVER } from './town';
import type { Sky } from './weather';

/**
 * What can be clicked on the river street (plan-2.0.md J15), like the things in a shop: each answers with a line on the
 * street's note, the one that fits the day first. Where each stands is where scripts/art/river.py and riverlife.py draw
 * it; the old angler sits on the dock at dawn and dusk when it is dry.
 */

export const RIVERSIDE = ['bridge', 'lamp', 'flowers', 'tower', 'tree', 'bench', 'wildflowers', 'river', 'dock', 'angler', 'stage'] as const;
export type RiversideId = (typeof RIVERSIDE)[number];

/** Where a thing is, on the river street's own picture (river.json, river-props.png, riverlife.py's dock). */
type Spot = { id: RiversideId; x: number; y: number; w: number; h: number };
const ON_RIVER: Spot[] = [
  // The angler before the dock under them, the lamps before the bridge one stands on, the dock before the river.
  { id: 'angler', x: 710, y: 154, w: 16, h: 24 },
  { id: 'dock', x: 704, y: 150, w: 40, h: 30 },
  { id: 'lamp', x: 90, y: 72, w: 18, h: 62 },
  { id: 'lamp', x: 498, y: 72, w: 18, h: 62 },
  { id: 'bridge', x: 0, y: 96, w: 112, h: 60 },
  { id: 'flowers', x: 126, y: 100, w: 48, h: 32 },
  { id: 'flowers', x: 212, y: 116, w: 48, h: 18 },
  { id: 'flowers', x: 448, y: 122, w: 14, h: 13 },
  { id: 'tower', x: 292, y: 2, w: 56, h: 122 },
  { id: 'tree', x: 536, y: 82, w: 42, h: 54 },
  { id: 'tree', x: 680, y: 82, w: 42, h: 54 },
  { id: 'bench', x: 588, y: 114, w: 46, h: 25 },
  { id: 'wildflowers', x: 646, y: 116, w: 20, h: 18 },
  { id: 'wildflowers', x: 732, y: 114, w: 20, h: 20 },
  { id: 'river', x: 112, y: 156, w: 672, h: 24 },
  // The little stage behind the bench and the flowers (plan-2.1.md K6), once it is begun.
  { id: 'stage', x: 584, y: 62, w: 96, h: 62 },
];
/** Where riverlife.py's dock and angler are put on the river street: their top-left. */
export const DOCK_AT = { x: 704, y: 150 } as const;
export const ANGLER_AT = { x: 700, y: 154 } as const;
/** The same, in the town's coordinates: the river street starts at RIVER.x. */
export const SPOTS: readonly Spot[] = ON_RIVER.map((s) => ({ ...s, x: RIVER.x + s.x }));

/** What is under a point on the street, if anything; the angler only while out on the dock, the stage only once begun. */
export function riversideAt(x: number, y: number, anglerHere: boolean, stageHere = false): RiversideId | null {
  const s = SPOTS.find((p) => (anglerHere || p.id !== 'angler') && (stageHere || p.id !== 'stage') && x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  return s?.id ?? null;
}

/** The old angler fishes at dawn and dusk, and stays home in rain, snow and storms. */
export const anglerOut = (period: Period, sky: Sky): boolean =>
  (period === 'dawn' || period === 'dusk') && sky !== 'rain' && sky !== 'snow' && sky !== 'storm';

export type RiversideCtx = {
  season: Season; holiday: Holiday | null; sky: Sky; period: Period; tower: TowerStage; angler: boolean;
  /** How far the stage is built (plan-2.1.md K6), and whether the band is on it. */
  stage?: BandLook; concert?: boolean;
  /** How many times this thing has been clicked before. */
  turn: number;
};

/**
 * Each thing's lines (`ui.riverside.things.<id>`): `plain` to go round, and one each for a festival, rain or snow, the
 * night and a season, as it has them; the tower one for each stage of its mending, the dock one for while the angler is
 * not there (`waiting`).
 */
export type RiversideStrings = { angler: string; say: string; things: Record<RiversideId, Record<string, string | string[]>> };

/** Which line a sky asks for: a storm is the rain's. */
export const SKY_LINE: Partial<Record<Sky, string>> = { rain: 'rain', storm: 'rain', snow: 'snow', fog: 'fog' };

/**
 * A thing's line for a click: the lines for the `keys` that fit now come first, in that order, then the plain ones,
 * going round with `turn`. Also the river shops' things (plan-2.0.md J26, game/shopthings.ts).
 */
export function dayLine(T: Record<string, string | string[]>, keys: (string | null)[], turn: number): string {
  const fits = keys.flatMap((k) => (k && typeof T[k] === 'string' ? [T[k] as string] : []));
  const pool = [...fits, ...(T.plain as string[])];
  return pool[turn % pool.length];
}

/** What a thing by the river opens when it is clicked again (docs/clinic.md): it has said its line by then. */
export function openedAgain(id: RiversideId, ctx: RiversideCtx): string | null {
  if (ctx.turn < 1) return null;
  switch (id) {
    // Not while the old angler has a line out beside it (plan-2.1.md K75).
    case 'dock': return ctx.angler ? null : 'stones';
    case 'bench': return ctx.period === 'night' ? 'sights' : 'clouds';
    case 'wildflowers': return 'seeds';
    case 'bridge': return 'boats';
    case 'river': return ctx.season === 'winter' ? 'skate' : null;
    default: return null;
  }
}

/** What a click on a thing says: the lines that fit now come first, then the plain ones, going round with `turn`. */
export function riversideLine(id: RiversideId, ctx: RiversideCtx, R: RiversideStrings): string {
  const T = R.things[id];
  const line = dayLine(T, [
    id === 'dock' && !ctx.angler ? 'waiting' : null,
    id === 'tower' ? ctx.tower : null,
    id === 'stage' ? (ctx.concert ? 'concert' : ctx.stage ?? null) : null,
    ctx.holiday,
    SKY_LINE[ctx.sky] ?? null,
    ctx.period === 'night' ? 'night' : null,
    ctx.season,
  ], ctx.turn);
  return id === 'angler' ? fill(R.say, { who: R.angler, line }) : line;
}
