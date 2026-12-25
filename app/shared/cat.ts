/**
 * Chestnut (plan-2.1.md K39): a pat or three a day, one bowl, and what is wanted in the bowl changes with the day. The
 * better Chestnut knows you, the more often something is carried in and left at your feet. Nothing is ever lost by staying
 * away. Pure: how it stands as kept (`TownDays.cat`), and what a pat or a bowl does.
 */
export const FOODS = ['driedfish', 'pumpkin', 'chicken', 'crunchies'] as const;
export type Food = (typeof FOODS)[number];
/** What is carried in, in the order it comes. */
export const CAT_GIFTS = ['button', 'leaf', 'cork', 'yarn', 'feather', 'pencap', 'bell', 'acorn', 'ribbon', 'coin', 'sock', 'marble', 'note', 'star'] as const;
export type CatGift = (typeof CAT_GIFTS)[number];
export const PATS_A_DAY = 3;
const LIKED = 3;
/** A gift for every so many points. */
const GIFT_EVERY = 7;
/** From how many points on each stage counts. */
export const STAGES = [0, 12, 35, 70, 110] as const;

export type Cat = { fond: number; day: string; pats: number; fed?: Food; gifts: { id: CatGift; day: string }[] };
const whole = (v: unknown, max: number) => (Number.isInteger(v) && (v as number) >= 0 ? Math.min(v as number, max) : 0);

/** As kept, turned to today: yesterday's pats and bowl are over. */
export function readCat(raw: unknown, today: string): Cat {
  const c = (raw && typeof raw === 'object' ? raw : {}) as Partial<Cat>;
  const same = c.day === today;
  const gifts = (Array.isArray(c.gifts) ? c.gifts : []).filter((g, i, all) => CAT_GIFTS.includes(g?.id) && /^\d{4}-\d{2}-\d{2}$/.test(g.day) && all.findIndex((x) => x?.id === g.id) === i);
  return { fond: whole(c.fond, 1_000_000), day: today, pats: same ? whole(c.pats, PATS_A_DAY) : 0, ...(same && FOODS.includes(c.fed as Food) ? { fed: c.fed } : {}), gifts: gifts.map(({ id, day }) => ({ id, day })) };
}

/** What Chestnut would like today: one of the four, by the date, never the same two days running. */
export function wants(today: string): Food {
  const n = Math.floor(Date.parse(`${today}T00:00:00Z`) / 86_400_000);
  // Steps of one, two or three through the four, so there is no pattern to a week.
  const at = [0, 1, 3, 2, 0, 2, 1, 3, 1, 0, 3, 2];
  return FOODS[at[n % at.length]];
}
export const stageOf = (fond: number) => STAGES.filter((s) => fond >= s).length - 1;

const warmer = (cat: Cat, by: number): Cat => {
  const fond = cat.fond + by;
  const next = CAT_GIFTS[cat.gifts.length];
  const due = next && Math.floor(fond / GIFT_EVERY) > cat.gifts.length;
  return { ...cat, fond, gifts: due ? [...cat.gifts, { id: next, day: cat.day }] : cat.gifts };
};
/** A pat; past the third Chestnut only purrs. */
export const pat = (cat: Cat): Cat => (cat.pats >= PATS_A_DAY ? cat : { ...warmer(cat, 1), pats: cat.pats + 1 });
export const feed = (cat: Cat, food: unknown): Cat | null =>
  cat.fed || !FOODS.includes(food as Food) ? null : { ...warmer(cat, food === wants(cat.day) ? LIKED : 1), fed: food as Food };
