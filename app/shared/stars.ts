import type { Season } from './growth';

/**
 * Stargazing from the belfry (plan-2.0.md J46). Once the clock tower is lit a telescope stands on the bell floor under a
 * hatch in the roof; on a clear night it shows the season's sky, with two constellations to find. Click a star and it
 * lights; a line joins two lit stars of a figure, and once every star of one is lit it is named, and the first night it
 * was found goes into the town's record. Pure: the figures, where they are each season, the faint stars, what a click
 * is on, which lines show, and the record. The card (ui/stars.ts) draws it.
 */
export const CONSTELLATION_IDS = ['dipper', 'leo', 'triangle', 'scorpius', 'cassiopeia', 'orion'] as const;
export type ConstellationId = (typeof CONSTELLATION_IDS)[number];

/** A star: where it is in the figure (or in the field), and how bright, 1 to 3. */
export type Star = { x: number; y: number; b: number };
type Figure = { stars: Star[]; lines: [number, number][] };
const s = (x: number, y: number, b: number): Star => ({ x, y, b });

/** The figures, roughly as they are in the sky, with the brightest stars brightest. */
export const CONSTELLATIONS: Record<ConstellationId, Figure> = {
  // Alkaid, Mizar, Alioth, Megrez, Phecda, Merak, Dubhe.
  dipper: { stars: [s(0, 0, 2), s(22, -9, 2), s(42, -10, 2), s(61, -4, 1), s(64, 16, 2), s(93, 22, 2), s(96, 0, 3)], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  // Regulus, Eta, Algieba, Adhafera, Rasalas: the sickle; Zosma, Denebola, Chertan: the hindquarters.
  leo: { stars: [s(0, 48, 3), s(3, 30, 1), s(13, 14, 2), s(6, 0, 1), s(19, -9, 1), s(54, 14, 2), s(83, 32, 2), s(54, 38, 1)], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 0]] },
  // Vega, Deneb, Altair.
  triangle: { stars: [s(0, 0, 3), s(70, -16, 3), s(30, 80, 3)], lines: [[0, 1], [1, 2], [2, 0]] },
  // The claws (Acrab, Dschubba, Pi), Antares, and the tail curling round to the sting (Shaula).
  scorpius: { stars: [s(0, 0, 2), s(-3, 14, 2), s(-3, 28, 1), s(16, 24, 3), s(22, 38, 1), s(26, 56, 2), s(26, 74, 1), s(42, 90, 2), s(56, 78, 2)], lines: [[0, 1], [1, 2], [1, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8]] },
  // The W: Caph, Schedar, Navi, Ruchbah, Segin.
  cassiopeia: { stars: [s(0, 6, 2), s(16, 20, 2), s(32, 4, 2), s(50, 16, 1), s(64, -2, 2)], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  // Betelgeuse, Bellatrix, Meissa (the head), the belt (Alnitak, Alnilam, Mintaka), Saiph, Rigel.
  orion: { stars: [s(0, 0, 3), s(40, 4, 2), s(20, -14, 1), s(10, 34, 2), s(21, 32, 2), s(32, 30, 2), s(6, 62, 2), s(44, 58, 3)], lines: [[2, 0], [2, 1], [0, 3], [1, 5], [3, 4], [4, 5], [3, 6], [5, 7]] },
};

/** The telescope's view, in its own pixels; the card draws it bigger. */
export const FIELD = { width: 320, height: 180 } as const;
/** How near a click must be to a star to be on it. */
export const HIT = 9;

/** Which two are up of an evening each season, and where in the view. */
const SKY: Record<Season, { id: ConstellationId; x: number; y: number }[]> = {
  spring: [{ id: 'dipper', x: 30, y: 40 }, { id: 'leo', x: 190, y: 60 }],
  summer: [{ id: 'triangle', x: 60, y: 40 }, { id: 'scorpius', x: 220, y: 40 }],
  autumn: [{ id: 'cassiopeia', x: 40, y: 40 }, { id: 'triangle', x: 200, y: 60 }],
  winter: [{ id: 'cassiopeia', x: 30, y: 30 }, { id: 'orion', x: 180, y: 60 }],
};

export type UpTonight = { id: ConstellationId; stars: Star[]; lines: [number, number][] };

/** The constellations in the view this season, their stars where they are in it. */
export const tonight = (season: Season): UpTonight[] =>
  SKY[season].map(({ id, x, y }) => ({ id, lines: CONSTELLATIONS[id].lines, stars: CONSTELLATIONS[id].stars.map((p) => s(p.x + x, p.y + y, p.b)) }));

/** The star of a constellation under a click, the nearest within reach; null in the dark between. */
export function starAt(season: Season, x: number, y: number): { id: ConstellationId; i: number } | null {
  const all = tonight(season).flatMap((c) => c.stars.map((p, i) => ({ id: c.id, i, d: Math.hypot(p.x - x, p.y - y) })));
  const near = all.filter((p) => p.d <= HIT).sort((p, q) => p.d - q.d)[0];
  return near ? { id: near.id, i: near.i } : null;
}

/** The lines of a figure with both their stars lit. */
export const linesLit = (id: ConstellationId, lit: readonly number[]): [number, number][] =>
  CONSTELLATIONS[id].lines.filter(([a, b]) => lit.includes(a) && lit.includes(b));

/** Every star of the figure is lit: it is found. */
export const traced = (id: ConstellationId, lit: readonly number[]): boolean =>
  CONSTELLATIONS[id].stars.every((_, i) => lit.includes(i));

/** The faint stars all round, the same every night of a season, none where a named star is. */
export function fieldStars(season: Season): Star[] {
  let seed = 1 + ['spring', 'summer', 'autumn', 'winter'].indexOf(season) * 7919;
  const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const named = tonight(season).flatMap((c) => c.stars);
  const out: Star[] = [];
  for (let n = 0; n < 90; n++) {
    const p = s(Math.floor(next() * FIELD.width), Math.floor(next() * FIELD.height), next() < 0.15 ? 1 : 0);
    if (named.every((q) => Math.hypot(p.x - q.x, p.y - q.y) > HIT)) out.push(p);
  }
  return out;
}

/** Whether the sky can be seen: null if so; `light` before night; `cloudy` under rain, snow, fog or a storm. */
export function lookFor(period: 'dawn' | 'day' | 'dusk' | 'night', sky: string): 'light' | 'cloudy' | null {
  if (period !== 'night') return 'light';
  return ['rain', 'snow', 'fog', 'storm'].includes(sky) ? 'cloudy' : null;
}

export type Spotted = { id: ConstellationId; date: string };

/** The record with `id` found on `day`; `first` if it was not in it already. */
export function recordStars(log: readonly Spotted[], id: ConstellationId, day: string): { log: Spotted[]; first: boolean } {
  if (log.some((c) => c.id === id)) return { log: [...log], first: false };
  return { log: [...log, { id, date: day }], first: true };
}

/** The record read back from the shop's file: only whole entries of constellations there are. */
export function readStars(v: unknown): Spotted[] {
  if (!Array.isArray(v)) return [];
  return v.filter((c): c is Spotted => !!c && CONSTELLATION_IDS.includes(c.id) && typeof c.date === 'string').map((c) => ({ id: c.id, date: c.date }));
}
