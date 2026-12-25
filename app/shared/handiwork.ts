/**
 * Work with your own hands in the first street's shops (plan-2.1.md K65 to K67): bread at Auntie Olive's, letters into
 * their pigeonholes at the post office, and the wires of a radio at the workshop. What is kept is what was made and the
 * best so far (`TownDays.handiwork`). Pure.
 */
export const DOUGHS = ['plain', 'wheat', 'milk', 'corn', 'cocoa'] as const;
export type Dough = (typeof DOUGHS)[number];
export const SHAPES = ['round', 'stick', 'tin', 'roll', 'braid'] as const;
export type Shape = (typeof SHAPES)[number];
export const TOPS = ['butter', 'sugar', 'sesame', 'cheese', 'scallion', 'raisin', 'walnut', 'beanpaste'] as const;
export type Top = (typeof TOPS)[number];
export const MAX_TOPS = 2;
export type Bake = { dough: Dough; shape: Shape; tops: Top[] };

const BREADS = {
  baguette: ['plain', 'stick'], sesamebun: ['plain', 'round', 'sesame'], scallionroll: ['plain', 'roll', 'scallion'], cheesestick: ['plain', 'stick', 'cheese'],
  countryloaf: ['wheat', 'round'], walnutloaf: ['wheat', 'round', 'walnut'], festivalbraid: ['wheat', 'braid', 'raisin', 'walnut'],
  toast: ['milk', 'tin'], raisintoast: ['milk', 'tin', 'raisin'], beanbun: ['milk', 'round', 'beanpaste'], butterroll: ['milk', 'roll', 'butter'], sugarbraid: ['milk', 'braid', 'sugar'],
  cornloaf: ['corn', 'tin', 'butter'], cornstick: ['corn', 'stick', 'cheese'], cocoaroll: ['cocoa', 'roll', 'sugar'], cocoabraid: ['cocoa', 'braid', 'walnut'],
} as const satisfies Record<string, readonly [Dough, Shape, ...Top[]]>;
export type BreadId = keyof typeof BREADS;
export const BREAD_IDS = Object.keys(BREADS) as BreadId[];
export const bakeOf = (id: BreadId): Bake => ({ dough: BREADS[id][0], shape: BREADS[id][1], tops: BREADS[id].slice(2) as unknown as Top[] });
export function cleanBake(v: unknown): Bake | null {
  const b = v as Bake | null;
  if (!b || !DOUGHS.includes(b.dough) || !SHAPES.includes(b.shape) || !Array.isArray(b.tops)) return null;
  const tops = TOPS.filter((t) => b.tops.includes(t));
  return tops.length <= MAX_TOPS ? { dough: b.dough, shape: b.shape, tops } : null;
}
export const breadOf = (b: Bake): BreadId | null =>
  BREAD_IDS.find((id) => { const x = bakeOf(id); return x.dough === b.dough && x.shape === b.shape && x.tops.length === b.tops.length && x.tops.every((t) => b.tops.includes(t)); }) ?? null;

/** How long in the oven, 0 to 100, and what comes out: each dough has its own moment. */
const GOLDEN: Record<Dough, [number, number]> = { plain: [60, 76], wheat: [68, 84], milk: [50, 64], corn: [56, 72], cocoa: [62, 74] };
export const goldenOf = (d: Dough) => GOLDEN[d];
export type Crust = 'pale' | 'golden' | 'dark';
export const crustOf = (d: Dough, heat: number): Crust => (heat < GOLDEN[d][0] ? 'pale' : heat <= GOLDEN[d][1] ? 'golden' : 'dark');

export type Handiwork = { breads: { id: BreadId; date: string; n: number }[]; /** Rounds of letters sorted, and the best time in seconds. */ sorted?: { n: number; best: number }; /** Radios mended. */ radios?: number };
const whole = (v: unknown): v is number => Number.isInteger(v) && (v as number) > 0;
export function readHandiwork(raw: unknown): Handiwork {
  const h = (raw && typeof raw === 'object' ? raw : {}) as Record<string, any>;
  return {
    breads: (Array.isArray(h.breads) ? h.breads : []).filter((b, i, all) => BREAD_IDS.includes(b?.id) && /^\d{4}-\d{2}-\d{2}$/.test(b.date) && whole(b.n) && all.findIndex((x) => x?.id === b.id) === i).map(({ id, date, n }) => ({ id, date, n })),
    ...(whole(h.sorted?.n) && whole(h.sorted.best) ? { sorted: { n: h.sorted.n, best: h.sorted.best } } : {}),
    ...(whole(h.radios) ? { radios: h.radios } : {}),
  };
}
/** After a loaf baked golden, a round of letters (in so many seconds) or a radio; null when there is nothing to write down. */
export function handiworkDone(h: Handiwork, what: unknown, value: unknown, today: string): Handiwork | null {
  if (what === 'bake') {
    const bake = cleanBake(value);
    const id = bake && breadOf(bake);
    if (!id) return null;
    const old = h.breads.find((b) => b.id === id);
    return { ...h, breads: old ? h.breads.map((b) => (b === old ? { ...b, n: b.n + 1 } : b)) : [...h.breads, { id, date: today, n: 1 }] };
  }
  if (what === 'sort') return whole(value) ? { ...h, sorted: { n: (h.sorted?.n ?? 0) + 1, best: Math.min(h.sorted?.best ?? Infinity, value) } } : null;
  return what === 'radio' ? { ...h, radios: (h.radios ?? 0) + 1 } : null;
}
