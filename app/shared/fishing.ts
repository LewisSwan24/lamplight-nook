import type { Season } from './growth';
import type { Holiday } from './holidays';

/**
 * Fishing off the dock with the old angler (plan-2.0.md J31), at dawn or dusk while he is out there. Cast, and a few
 * seconds later the float goes under; sometimes a fish has a nibble first, which is not a bite. Pull while it is under
 * and the fish is caught. Each season has its own kinds, some only toward evening, the golden carp only on a festival,
 * the common ones more often. `town.fish` keeps the first day each kind was caught and how many since. Pure.
 */
export const FISH_IDS = ['crucian', 'bleak', 'carp', 'loach', 'catfish', 'perch', 'mandarin', 'goldcarp'] as const;
export type FishId = (typeof FISH_IDS)[number];

type Kind = { seasons: readonly Season[]; weight: number; duskOnly?: true; festival?: true };
const ALL: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];
export const FISH: Record<FishId, Kind> = {
  crucian: { seasons: ALL, weight: 6 },
  bleak: { seasons: ['spring', 'summer', 'autumn'], weight: 6 },
  carp: { seasons: ['spring', 'summer', 'autumn'], weight: 3 },
  loach: { seasons: ['summer', 'autumn'], weight: 3 },
  catfish: { seasons: ['summer', 'autumn'], weight: 2, duskOnly: true },
  perch: { seasons: ['autumn', 'winter'], weight: 3 },
  mandarin: { seasons: ['spring'], weight: 2 },
  goldcarp: { seasons: ALL, weight: 1, festival: true },
};

/** The kinds that bite now. */
export function fishable(season: Season, period: 'dawn' | 'day' | 'dusk' | 'night', holiday: Holiday | null): FishId[] {
  return FISH_IDS.filter((id) => {
    const f = FISH[id];
    return f.seasons.includes(season) && (!f.duskOnly || period === 'dusk') && (!f.festival || holiday !== null);
  });
}

/** Which kind takes the bait, by `roll` in [0, 1): the common ones take more of it. */
export function pickFish(season: Season, period: 'dawn' | 'day' | 'dusk' | 'night', holiday: Holiday | null, roll: number): FishId {
  const can = fishable(season, period, holiday);
  const total = can.reduce((sum, id) => sum + FISH[id].weight, 0);
  let left = Math.min(Math.max(roll, 0), 0.999999) * total;
  for (const id of can) {
    left -= FISH[id].weight;
    if (left < 0) return id;
  }
  return can[can.length - 1];
}

/** How long the float stays under: long enough to see it and pull, longer with less motion asked for. */
export const BITE_MS = 1200;
export const CALM_BITE_MS = 2200;

/** When, after the cast, a fish nibbles (or never) and when it bites, by `roll` in [0, 1). */
export function castPlan(roll: number): { nibble: number | null; bite: number } {
  const bite = 2500 + Math.round(roll * 5000);
  return { nibble: roll > 0.5 ? bite - 1000 - Math.round(roll * 400) : null, bite };
}

/** A pull `t` ms after the cast: before the bite (a nibble too) is too soon; while the float is under, a catch. */
export function pullAt(plan: { bite: number }, t: number, calm: boolean): 'early' | 'caught' | 'late' {
  if (t < plan.bite) return 'early';
  return t <= plan.bite + (calm ? CALM_BITE_MS : BITE_MS) ? 'caught' : 'late';
}

export type Catch = { id: FishId; date: string; n: number };

/** The record with one more of `fish` caught on `day`; `first` if it is the first of its kind. */
export function recordCatch(log: readonly Catch[], fish: FishId, day: string): { log: Catch[]; first: boolean } {
  const had = log.find((c) => c.id === fish);
  if (!had) return { log: [...log, { id: fish, date: day, n: 1 }], first: true };
  return { log: log.map((c) => (c.id === fish ? { ...c, n: c.n + 1 } : c)), first: false };
}

/** The record read back from the shop's file: only whole entries of kinds there are. */
export function readCatches(v: unknown): Catch[] {
  if (!Array.isArray(v)) return [];
  return v.filter((c): c is Catch => !!c && FISH_IDS.includes(c.id) && typeof c.date === 'string' && Number.isInteger(c.n) && c.n > 0)
    .map((c) => ({ id: c.id, date: c.date, n: c.n }));
}
