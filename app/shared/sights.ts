/** Seen by the river (plan-2.1.md K161, K162): days with a rainbow, wishes on a falling star, fireflies touched. Under `desk.sights`. Pure. */
import { CONSTELLATION_IDS, type ConstellationId } from './constellations';

export type Sights = { /** Constellations made out (K166). */ stars: ConstellationId[]; rainbows: string[]; wishes: { day: string; words: string }[]; flies: number };
export const WISH_CHARS = 40;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const readSights = (v: unknown): Sights => {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<Sights>;
  return {
    rainbows: [...new Set((Array.isArray(s.rainbows) ? s.rainbows : []).filter(dayOk))].sort().slice(-300),
    wishes: (Array.isArray(s.wishes) ? s.wishes : []).flatMap((w) => { const words = typeof w?.words === 'string' ? [...w.words.trim()].slice(0, WISH_CHARS).join('') : ''; return words && dayOk(w.day) ? [{ day: w.day, words }] : []; }).slice(-300),
    stars: CONSTELLATION_IDS.filter((id) => Array.isArray(s.stars) && s.stars.includes(id)),
    flies: Number.isInteger(s.flies) && s.flies! > 0 ? Math.min(s.flies!, 1e7) : 0,
  };
};
/** The nights the real showers are at their best, by the evening they begin (plan-2.1.md K184). They hardly move from year to year. */
export const SHOWERS = { quadrantids: [1, 3], lyrids: [4, 22], aquariids: [5, 5], perseids: [8, 12], orionids: [10, 21], leonids: [11, 17], geminids: [12, 13] } as const;
export type Shower = keyof typeof SHOWERS;
export const showerOn = (evening: Date): Shower | null => (Object.keys(SHOWERS) as Shower[]).find((s) => SHOWERS[s][0] === evening.getMonth() + 1 && SHOWERS[s][1] === evening.getDate()) ?? null;
/** One falling star in every few minutes, at its own moment and place; on the night of a shower, more than one a minute. */
const SLOT_MS = 240_000;
const SHOWER_MS = 40_000;
export const FALL_MS = 1300;
/** Where it went down glimmers on for a while: time enough to reach it. */
export const GLIMMER_MS = 7000;
const roll = (n: number) => { let t = Math.imul((n >>> 0) ^ 0x9e3779b9, 0x85ebca6b) >>> 0; t = Math.imul(t ^ (t >>> 13), 0xc2b2ae35) >>> 0; return ((t ^ (t >>> 16)) >>> 0) / 4294967296; };
export type Falling = { slot: number; /** 0 to 1 across and down its piece of sky. */ x: number; y: number; left: boolean; since: number };
export function starAt(now: number, shower = false): Falling | null {
  const each = shower ? SHOWER_MS : SLOT_MS;
  const slot = Math.floor(now / each);
  const since = now - slot * each - roll(slot * 4 + 1) * (each - FALL_MS - GLIMMER_MS);
  return since >= 0 && since < FALL_MS + GLIMMER_MS ? { slot, x: roll(slot * 4 + 2), y: roll(slot * 4 + 3), left: roll(slot * 4 + 4) < 0.5, since } : null;
}
