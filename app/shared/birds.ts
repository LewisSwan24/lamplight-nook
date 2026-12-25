import type { Season } from './growth';

/**
 * The birds that come to the two streets (plan-2.1.md K9). A few at a time, each for a minute or two, by the season and
 * the time of day; which one and where is picked from the clock, so it is the same however often one looks. Click one
 * and say what it is; the first right answer puts it in the town's record (`town.birds`), and after that it is an old
 * friend. Pure; scripts/art/birds.py draws them, game/BirdsView.ts lets them down.
 */
export const BIRD_IDS = ['sparrow', 'magpie', 'dove', 'bulbul', 'blackbird', 'wagtail', 'swallow', 'egret', 'kingfisher', 'tit', 'hoopoe', 'bluetail', 'waxwing', 'owl'] as const;
export type BirdId = (typeof BIRD_IDS)[number];
type Period = 'dawn' | 'day' | 'dusk' | 'night';
/** Where a bird comes down: the pavement, a roof, the edge of the water, the dock. */
export type PerchKind = 'ground' | 'roof' | 'water' | 'dock';

type Bird = { weight: number; at: readonly PerchKind[]; seasons?: readonly Season[]; when?: readonly Period[] };
export const BIRDS: Record<BirdId, Bird> = {
  sparrow: { weight: 9, at: ['ground', 'roof'] },
  magpie: { weight: 5, at: ['ground', 'roof'] },
  dove: { weight: 5, at: ['ground', 'roof'] },
  bulbul: { weight: 4, at: ['roof'] },
  blackbird: { weight: 4, at: ['ground'] },
  wagtail: { weight: 5, at: ['ground', 'water'] },
  tit: { weight: 4, at: ['roof', 'ground'] },
  swallow: { weight: 7, at: ['roof'], seasons: ['spring', 'summer'] },
  egret: { weight: 6, at: ['water'], seasons: ['spring', 'summer', 'autumn'] },
  kingfisher: { weight: 3, at: ['dock'], when: ['dawn', 'dusk', 'day'] },
  hoopoe: { weight: 2, at: ['ground'], seasons: ['spring', 'summer'] },
  bluetail: { weight: 3, at: ['ground'], seasons: ['winter'] },
  waxwing: { weight: 2, at: ['roof'], seasons: ['winter'] },
  owl: { weight: 4, at: ['roof'], when: ['night'] },
};

/** A handful put out for the birds (plan-2.1.md K126): once a day, and it lasts the day. Who comes more often for it. */
export const SEEDS = {
  millet: ['sparrow', 'dove', 'bluetail'], sunflower: ['tit', 'bulbul', 'magpie'], worms: ['hoopoe', 'wagtail', 'blackbird', 'bluetail'], apple: ['waxwing', 'bulbul', 'blackbird'],
} as const satisfies Record<string, readonly BirdId[]>;
export type Seed = keyof typeof SEEDS;
export type Fed = { day: string; seed: Seed; /** How many days altogether. */ n: number };
export const readFed = (v: unknown): Fed | null => {
  const f = (v && typeof v === 'object' ? v : {}) as Partial<Fed>;
  return f.seed && f.seed in SEEDS && typeof f.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f.day) ? { day: f.day, seed: f.seed, n: Number.isInteger(f.n) && f.n! > 0 ? f.n! : 1 } : null;
};
export const putOut = (was: Fed | null, seed: unknown, day: string): Fed | null => (was?.day === day || typeof seed !== 'string' || !(seed in SEEDS) ? null : { day, seed: seed as Seed, n: (was?.n ?? 0) + 1 });
const FED_WEIGHT = 5;

export type Perch = { x: number; y: number; at: PerchKind };
/** One bird's visit: which, on which perch, from when to when, and a number of its own for how it moves. */
export type Visit = { key: string; id: BirdId; perch: number; from: number; until: number; seed: number };

/** The town is looked over this often, and so many birds may come in that time: two to each street. */
export const SLOT_MS = 120_000;
export const BIRDS_A_SLOT = 4;
const COMES = 0.7;

const roll = (key: string): number => {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** The birds about at `now`: none in a storm, only the night's own after dark, fewer in rain and snow. */
export function visitsAt(now: number, about: { season: Season; period: Period; sky: string; seed?: Seed | null }, perches: { main: readonly Perch[]; river: readonly Perch[] }): Visit[] {
  if (about.sky === 'storm') return [];
  const slot = Math.floor(now / SLOT_MS);
  const comes = (about.sky === 'rain' || about.sky === 'snow' ? COMES / 2 : COMES) * (about.seed ? 1.35 : 1);
  const weight = (id: BirdId) => BIRDS[id].weight * (about.seed && (SEEDS[about.seed] as readonly BirdId[]).includes(id) ? FED_WEIGHT : 1);
  const all = [...perches.main, ...perches.river];
  const used = new Set<number>();
  const out: Visit[] = [];
  for (let i = 0; i < BIRDS_A_SLOT; i++) {
    const key = `${slot}-${i}`;
    if (roll(`${key}-comes`) >= comes) continue;
    // Two to each street, so there is something to see on either.
    const [lo, hi] = i % 2 ? [perches.main.length, all.length] : [0, perches.main.length];
    const can = BIRD_IDS.filter((id) => {
      const b = BIRDS[id];
      return (about.period === 'night' ? !!b.when?.includes('night') : !b.when || b.when.includes(about.period))
        && (!b.seasons || b.seasons.includes(about.season)) && all.slice(lo, hi).some((p) => b.at.includes(p.at));
    });
    if (!can.length) continue;
    let left = roll(`${key}-who`) * can.reduce((n, id) => n + weight(id), 0);
    const id = can.find((c) => (left -= weight(c)) < 0) ?? can[can.length - 1];
    const free = all.flatMap((p, n) => (n >= lo && n < hi && BIRDS[id].at.includes(p.at) && !used.has(n) ? [n] : []));
    if (!free.length) continue;
    const perch = free[Math.floor(roll(`${key}-where`) * free.length)];
    used.add(perch);
    const from = slot * SLOT_MS + Math.floor(roll(`${key}-from`) * 30_000);
    out.push({ key, id, perch, from, until: from + 60_000 + Math.floor(roll(`${key}-stay`) * 28_000), seed: Math.floor(roll(`${key}-seed`) * 1000) });
  }
  return out.filter((v) => now >= v.from && now < v.until);
}

/** The three names to pick from for `id`: its own and two others, in an order of their own. */
export function namesFor(id: BirdId, seed: number): BirdId[] {
  const others = BIRD_IDS.filter((b) => b !== id);
  const first = others[seed % others.length];
  const second = others.filter((b) => b !== first)[(seed * 7 + 3) % (others.length - 1)];
  const list: BirdId[] = [first, second];
  list.splice(seed % 3, 0, id);
  return list;
}

/** A bird known: the day it was first told right, and how many times seen since. */
export type Seen = { id: BirdId; date: string; n: number };
export const readBirds = (v: unknown): Seen[] =>
  (Array.isArray(v) ? v : []).filter((b): b is Seen => !!b && BIRD_IDS.includes(b.id) && typeof b.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && Number.isInteger(b.n) && b.n > 0)
    .map(({ id, date, n }) => ({ id, date, n }));
export const recordBird = (log: readonly Seen[], id: BirdId, day: string): { log: Seen[]; first: boolean } =>
  log.some((b) => b.id === id) ? { log: log.map((b) => (b.id === id ? { ...b, n: b.n + 1 } : b)), first: false } : { log: [...log, { id, date: day, n: 1 }], first: true };
