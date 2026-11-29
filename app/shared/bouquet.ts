import { daysBetween, flowerOf, FLOWER_IDS, shelfOn, stageOf, type Bunch, type FlowerId, type FlowerSale, type Stage } from './flowers';

/**
 * A bouquet of your own (plan-2.0.md J28): one stem each of up to three kinds from today's stand at the flower shop,
 * what is not sold and not wilting, in one of three vases, taken home to the big table. One a day; a new one replaces
 * the old. Each stem keeps the day its bunch came in, so it opens and wilts as it would have on the stand, and once
 * every stem is past its days the bouquet is gone from the table. Pure.
 */
export const VASES = ['glass', 'jug', 'pot'] as const;
export type VaseId = (typeof VASES)[number];
export const MAX_STEMS = 3;
export type Bouquet = { day: string; vase: VaseId; stems: Bunch[] };

/** What can go in today: each kind on the stand, once, that has not been sold and is not wilting. */
export function pickable(day: string, sales: readonly FlowerSale[]): Bunch[] {
  const out: Bunch[] = [];
  for (const v of shelfOn(day, sales)) {
    const b = v.bunch;
    if (!b || v.soldTo || stageOf(b, day) === 'wilting' || out.some((o) => o.flower === b.flower)) continue;
    out.push(b);
  }
  return out;
}

/** Today's bouquet of these kinds in this vase, or null if it cannot be made: none, too many, or not on the stand now. */
export function arrange(day: string, sales: readonly FlowerSale[], flowers: readonly string[], vase: string): Bouquet | null {
  const kinds = [...new Set(flowers)];
  if (!kinds.length || kinds.length > MAX_STEMS || !VASES.includes(vase as VaseId)) return null;
  const can = pickable(day, sales);
  const stems = kinds.map((f) => can.find((b) => b.flower === f));
  return stems.every(Boolean) ? { day, vase: vase as VaseId, stems: stems as Bunch[] } : null;
}

/** One a day: today's is made. */
export const arrangedToday = (b: Bouquet | undefined, day: string): boolean => b?.day === day;

/** How each stem is doing on `day`. */
export const stemStages = (b: Bouquet, day: string): Stage[] => b.stems.map((s) => stageOf(s, day));

/** Gone from the table once every stem is past its days. */
export const bouquetGone = (b: Bouquet, day: string): boolean => b.stems.every((s) => daysBetween(s.came, day) >= flowerOf(s.flower).days);

/** The bouquet at a glance, for what is said about it: all fresh, some wilting, or all wilting. */
export function bouquetLook(b: Bouquet, day: string): 'fresh' | 'fading' | 'wilted' {
  const wilting = stemStages(b, day).filter((s) => s === 'wilting').length;
  return wilting === 0 ? 'fresh' : wilting === b.stems.length ? 'wilted' : 'fading';
}

/** On the table on `day`: the bouquet, unless there is none or it is over. */
export const onTable = (b: Bouquet | undefined, day: string): Bouquet | null => (b && !bouquetGone(b, day) ? b : null);

/**
 * How a bouquet is put together from bouquet.png (scripts/art/bouquet.py): the vase at the bottom in the middle of a
 * BOUQUET.w x BOUQUET.h box, the stems' ends in its neck, leaning out a little either side.
 */
export const BOUQUET = { w: 21, h: 22, vase: { w: 11, h: 9 }, stem: { w: 7, h: 14 } } as const;
/** How each stem leans (x, y), by how many there are. */
const LEAN: Record<number, readonly (readonly [number, number])[]> = { 1: [[0, -1]], 2: [[-3, 0], [3, 0]], 3: [[-4, 1], [0, -1], [4, 1]] };
/** At home it stands on the left end of the big table, clear of the season's vase and the cake (both rooms alike). */
export const BOUQUET_AT = { x: 124, y: 86 - BOUQUET.h } as const;

/** The frames that make up a bouquet on `day` and where each goes in its box: the stems first, the vase over their ends. */
export function bouquetPieces(b: Pick<Bouquet, 'vase' | 'stems'>, day: string): { frame: string; x: number; y: number }[] {
  const top = BOUQUET.h - BOUQUET.vase.h;
  const lean = LEAN[b.stems.length] ?? LEAN[3];
  const stems = b.stems.slice(0, MAX_STEMS).map((s, i) => ({
    frame: `sprig-${s.flower}-${stageOf(s, day) === 'wilting' ? 'wilting' : 'open'}`,
    x: (BOUQUET.w - BOUQUET.stem.w) / 2 + lean[i][0],
    y: top + 2 - BOUQUET.stem.h + lean[i][1],
  }));
  return [...stems, { frame: `vase-${b.vase}`, x: (BOUQUET.w - BOUQUET.vase.w) / 2, y: top }];
}

/** A bouquet read back from the shop's file: kept only if it is whole, so a damaged one is simply not there. */
export function readBouquet(v: unknown): Bouquet | undefined {
  const b = v as Bouquet | undefined;
  const ok = !!b && typeof b.day === 'string' && VASES.includes(b.vase) && Array.isArray(b.stems) && b.stems.length >= 1 && b.stems.length <= MAX_STEMS
    && b.stems.every((s) => FLOWER_IDS.includes(s?.flower as FlowerId) && typeof s.came === 'string');
  return ok ? { day: b.day, vase: b.vase, stems: b.stems.map((s) => ({ flower: s.flower, came: s.came })) } : undefined;
}
