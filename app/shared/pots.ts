/**
 * The pots on the windowsill (plan-2.1.md K51): three of them, a seed in each, watered once a day until it flowers. A day
 * missed is only a day longer; nothing wilts. Each plant grown for the first time brings the next packet of seeds. Pure:
 * how they stand as kept (`TownDays.pots`), and what sowing, watering and picking do.
 */
export const PLANTS = ['mint', 'marigold', 'tulip', 'strawberry', 'lavender', 'tomato', 'morningglory', 'sunflower'] as const;
export type Plant = (typeof PLANTS)[number];
/** Days of water each needs. */
export const DAYS: Record<Plant, number> = { mint: 3, marigold: 3, tulip: 4, strawberry: 5, lavender: 5, tomato: 6, morningglory: 6, sunflower: 7 };
export const POTS = 3;
const FIRST_SEEDS = 3;

export type Pot = { plant: Plant; sown: string; waters: number; last?: string };
export type Pots = { pots: (Pot | null)[]; grown: { plant: Plant; n: number; first: string }[] };

const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isPlant = (v: unknown): v is Plant => PLANTS.includes(v as Plant);

export function readPots(raw: unknown): Pots {
  const p = (raw && typeof raw === 'object' ? raw : {}) as { pots?: unknown; grown?: unknown };
  const kept = Array.isArray(p.pots) ? p.pots : [];
  return {
    pots: Array.from({ length: POTS }, (_, i): Pot | null => {
      const x = kept[i];
      if (!isPlant(x?.plant) || !dayOk(x.sown)) return null;
      const waters = Number.isInteger(x.waters) ? Math.max(0, Math.min(x.waters, DAYS[x.plant as Plant])) : 0;
      return { plant: x.plant, sown: x.sown, waters, ...(dayOk(x.last) ? { last: x.last } : {}) };
    }),
    grown: (Array.isArray(p.grown) ? p.grown : []).filter((g, i, all) => isPlant(g?.plant) && Number.isInteger(g.n) && g.n > 0 && dayOk(g.first) && all.findIndex((x) => x?.plant === g.plant) === i)
      .map(({ plant, n, first }) => ({ plant, n, first })),
  };
}

/** The seeds there are: three packets to begin with, and one more for each kind grown. */
export const seeds = (p: Pots): Plant[] => PLANTS.slice(0, FIRST_SEEDS + p.grown.length);
export const inBloom = (pot: Pot) => pot.waters >= DAYS[pot.plant];
export const thirsty = (pot: Pot, today: string) => !inBloom(pot) && pot.last !== today;
/** 0 the bare soil, 1 a sprout, 2 leaves, 3 a bud, 4 in flower. */
export const growthOf = (pot: Pot) => (inBloom(pot) ? 4 : pot.waters === 0 ? 0 : Math.min(3, 1 + Math.floor(((pot.waters - 1) / Math.max(1, DAYS[pot.plant] - 1)) * 3)));

const put = (p: Pots, at: number, pot: Pot | null): Pots => ({ ...p, pots: p.pots.map((x, i) => (i === at ? pot : x)) });
/** The pots after it, or null when that cannot be done. */
export function tend(p: Pots, what: unknown, at: unknown, plant: unknown, today: string): Pots | null {
  if (!Number.isInteger(at) || (at as number) < 0 || (at as number) >= POTS) return null;
  const i = at as number;
  const pot = p.pots[i];
  switch (what) {
    case 'sow': return pot || !seeds(p).includes(plant as Plant) ? null : put(p, i, { plant: plant as Plant, sown: today, waters: 0 });
    case 'water': return !pot || !thirsty(pot, today) ? null : put(p, i, { ...pot, waters: pot.waters + 1, last: today });
    case 'pick': {
      if (!pot || !inBloom(pot)) return null;
      const old = p.grown.find((g) => g.plant === pot.plant);
      const grown = old ? p.grown.map((g) => (g === old ? { ...g, n: g.n + 1 } : g)) : [...p.grown, { plant: pot.plant, n: 1, first: today }];
      return put({ ...p, grown }, i, null);
    }
    case 'dig': return pot ? put(p, i, null) : null;
    default: return null;
  }
}
