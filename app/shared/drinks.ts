import type { ActorId } from './types';

/**
 * Mixing drinks at home's counter (plan-2.1.md K21): one base and up to three things in it. A mix that is a drink with a
 * name goes on the list the first day it is made; anything else is still a cup of something. Handed to one of the staff,
 * who each have one drink they like best and one thing they would rather not find in it, once a day each. Pure.
 */
export const BASES = ['coffee', 'black', 'green', 'cocoa', 'milk', 'soda'] as const;
export type Base = (typeof BASES)[number];
export const ADDS = ['milk', 'foam', 'honey', 'ice', 'lemon', 'orange', 'ginger', 'mint', 'osmanthus', 'cinnamon', 'salt'] as const;
export type Add = (typeof ADDS)[number];
export const MAX_ADDS = 3;
export type Mix = { base: Base; adds: Add[] };

const DRINKS = {
  latte: ['coffee', 'milk'], cappuccino: ['coffee', 'milk', 'foam'], icedcoffee: ['coffee', 'ice'], orangecoffee: ['coffee', 'orange', 'ice'],
  osmanthuslatte: ['coffee', 'milk', 'osmanthus'], saltcoffee: ['coffee', 'foam', 'salt'],
  milktea: ['black', 'milk'], lemontea: ['black', 'lemon'], gingertea: ['black', 'ginger', 'honey'], orangetea: ['black', 'orange', 'cinnamon'], icedlemontea: ['black', 'lemon', 'ice'],
  minttea: ['green', 'mint'], honeygreen: ['green', 'honey'], osmanthusgreen: ['green', 'osmanthus'], milkgreen: ['green', 'milk', 'ice'], lemongreen: ['green', 'lemon', 'honey'],
  hotcocoa: ['cocoa', 'milk'], cinnamoncocoa: ['cocoa', 'milk', 'cinnamon'], mintcocoa: ['cocoa', 'milk', 'mint'], orangecocoa: ['cocoa', 'orange'], saltcocoa: ['cocoa', 'foam', 'salt'],
  honeymilk: ['milk', 'honey'], gingermilk: ['milk', 'ginger'], osmanthusmilk: ['milk', 'honey', 'osmanthus'],
  lemonsoda: ['soda', 'lemon', 'ice'], mintsoda: ['soda', 'mint', 'lemon'], orangesoda: ['soda', 'orange', 'ice'], gingersoda: ['soda', 'ginger', 'honey'],
} as const satisfies Record<string, readonly [Base, ...Add[]]>;
export type DrinkId = keyof typeof DRINKS;
export const DRINK_IDS = Object.keys(DRINKS) as DrinkId[];
export const mixOf = (id: DrinkId): Mix => ({ base: DRINKS[id][0], adds: DRINKS[id].slice(1) as unknown as Add[] });

/** Whether it goes in a cold glass, and not a mug. */
export const isCold = (m: Mix) => m.base === 'soda' || m.adds.includes('ice');

export function cleanMix(v: unknown): Mix | null {
  const m = v as Mix | null;
  if (!m || !BASES.includes(m.base) || !Array.isArray(m.adds)) return null;
  const adds = ADDS.filter((a) => m.adds.includes(a) && a !== (m.base as string));
  return adds.length <= MAX_ADDS ? { base: m.base, adds } : null;
}
/** The drink a mix is, whatever order it went in. */
export const drinkOf = (m: Mix): DrinkId | null =>
  DRINK_IDS.find((id) => { const d = mixOf(id); return d.base === m.base && d.adds.length === m.adds.length && d.adds.every((a) => m.adds.includes(a)); }) ?? null;

export const DRINKERS = ['adeng', 'xiaoju', 'laoshi', 'qingdai', 'xiaodou'] as const satisfies readonly ActorId[];
export type Drinker = (typeof DRINKERS)[number];
const LIKES: Record<Drinker, { best: DrinkId; not: Add }> = {
  adeng: { best: 'cappuccino', not: 'salt' },
  xiaoju: { best: 'orangesoda', not: 'ginger' },
  laoshi: { best: 'gingertea', not: 'foam' },
  qingdai: { best: 'osmanthusgreen', not: 'cinnamon' },
  xiaodou: { best: 'saltcocoa', not: 'lemon' },
};
export const bestOf = (who: Drinker): DrinkId => LIKES[who].best;
/** How a cup goes down: their best, not for them, a drink they know, or a mix nobody has a name for. */
export type Taste = 'best' | 'not' | 'good' | 'odd';
export const taste = (who: Drinker, m: Mix): Taste => {
  const id = drinkOf(m);
  return id === LIKES[who].best ? 'best' : m.adds.includes(LIKES[who].not) ? 'not' : id ? 'good' : 'odd';
};

/** What is kept: each drink's first day and how many cups, who had one today, and whose best is known. */
export type Bar = { made: { id: DrinkId; date: string; n: number }[]; day?: string; had?: Drinker[]; best?: Drinker[] };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const drinkers = (v: unknown): Drinker[] => (Array.isArray(v) ? DRINKERS.filter((d) => v.includes(d)) : []);
export function readBar(v: unknown): Bar {
  const b = (v ?? {}) as Partial<Bar>;
  const made = (Array.isArray(b.made) ? b.made : []).filter((d) => d && DRINK_IDS.includes(d.id) && DAY.test(d.date)).map((d) => ({ id: d.id, date: d.date, n: Number.isInteger(d.n) && d.n > 0 ? d.n : 1 }));
  return { made, ...(DAY.test(b.day ?? '') ? { day: b.day, had: drinkers(b.had) } : {}), best: drinkers(b.best) };
}
export const hadToday = (bar: Bar, day: string): Drinker[] => (bar.day === day ? bar.had ?? [] : []);

export type Poured = { bar: Bar; id: DrinkId | null; first: boolean; taste: Taste; /** Their best, found out just now. */ found: boolean };
/** A cup handed to someone on `day`; null if they had one today or the mix is no mix. */
export function pour(bar: Bar, v: unknown, who: Drinker, day: string): Poured | null {
  const mix = cleanMix(v);
  if (!mix || !DRINKERS.includes(who) || hadToday(bar, day).includes(who)) return null;
  const id = drinkOf(mix);
  const known = bar.made.find((d) => d.id === id);
  const how = taste(who, mix);
  const found = how === 'best' && !bar.best?.includes(who);
  return {
    id, first: id !== null && !known, taste: how, found,
    bar: {
      made: !id ? bar.made : known ? bar.made.map((d) => (d === known ? { ...d, n: d.n + 1 } : d)) : [...bar.made, { id, date: day, n: 1 }],
      day, had: [...hadToday(bar, day), who], best: found ? [...(bar.best ?? []), who] : bar.best ?? [],
    },
  };
}

/** One drink not made yet to try today, the same all day: what it stands on and how many things go in. */
export function hintFor(bar: Bar, day: string): { base: Base; n: number; one: Add } | null {
  const left = DRINK_IDS.filter((id) => !bar.made.some((d) => d.id === id));
  if (!left.length) return null;
  const mix = mixOf(left[Math.floor(Date.parse(`${day}T00:00:00Z`) / 86_400_000) % left.length]);
  return { base: mix.base, n: mix.adds.length, one: mix.adds[0] };
}
