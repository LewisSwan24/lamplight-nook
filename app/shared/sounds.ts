/**
 * The sound shelf (plan-2.1.md K22): sounds to work by, each at its own loudness, whatever the weather and wherever you
 * are in the town. What is on it, a few sets to start from, and the user's own sets, under `desk.sounds`. Pure;
 * renderer/audio/shelf.ts plays them.
 */
export const SOUNDS = ['rain', 'water', 'wind', 'fire', 'insects', 'birds', 'street', 'clock', 'purr', 'hush'] as const;
export type Sound = (typeof SOUNDS)[number];
/** How loud each is, 1 to 100; one that is off is not there. */
export type Levels = Partial<Record<Sound, number>>;
export type SoundSet = { /** m<time> */ id: string; name: string; levels: Levels };
export type Sounds = { on: boolean; /** Only while the focus clock runs (K11). */ focus: boolean; levels: Levels; saved: SoundSet[]; /** When it stops by itself, in milliseconds (plan-2.1.md K103). */ until?: number };
export const STOP_AFTER = [0, 15, 30, 60, 90, 120] as const;

export const SETS_MAX = 12;
export const SET_NAME_CHARS = 20;
export const STARTERS = {
  rainy: { rain: 70, wind: 20, fire: 35 },
  riverside: { water: 65, insects: 40, wind: 15 },
  morning: { birds: 60, street: 35, clock: 15 },
  catnap: { purr: 60, clock: 25, rain: 25 },
  quiet: { hush: 55 },
} as const satisfies Record<string, Levels>;
export type Starter = keyof typeof STARTERS;

export const readLevels = (v: unknown): Levels => {
  const o = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
  return Object.fromEntries(SOUNDS.flatMap((s) => {
    const n = typeof o[s] === 'number' && Number.isFinite(o[s]) ? Math.round(Math.min(100, Math.max(0, o[s] as number))) : 0;
    return n ? [[s, n]] : [];
  }));
};
const nameOf = (v: unknown) => (typeof v === 'string' ? [...v.trim()].slice(0, SET_NAME_CHARS).join('') : '');
export function readSounds(v: unknown): Sounds {
  const o = (v && typeof v === 'object' ? v : {}) as Partial<Sounds>;
  return {
    on: o.on === true, focus: o.focus === true, levels: readLevels(o.levels), ...(typeof o.until === 'number' && Number.isFinite(o.until) ? { until: o.until } : {}),
    saved: (Array.isArray(o.saved) ? o.saved : []).filter((s) => s && /^m\d{1,16}$/.test(s.id) && nameOf(s.name)).slice(0, SETS_MAX).map((s) => ({ id: s.id, name: nameOf(s.name), levels: readLevels(s.levels) })),
  };
}
/** Whether the shelf plays now. */
export const playsNow = (s: Sounds, focusing: boolean) => s.on && (!s.focus || focusing);
/** Its time is up: it goes off, rather than only being silent. */
export const soundsOver = (s: Sounds, now: number) => s.on && s.until !== undefined && now >= s.until;
/** The last minute dies away, from 1 to 0. */
export const fading = (s: Sounds, now: number) => (s.until === undefined ? 1 : Math.max(0, Math.min(1, (s.until - now) / 60_000)));
export const sameLevels = (a: Levels, b: Levels) => SOUNDS.every((s) => (a[s] ?? 0) === (b[s] ?? 0));
