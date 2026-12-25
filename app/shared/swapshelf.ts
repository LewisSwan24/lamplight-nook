import { FIND_IDS, readFound, type FindId } from './finds';

/** The little shelf under the street lamp (plan-2.1.md K350): a find left on it, and what a neighbour has left in its place by the next day. Pure. */
export const SWAPS = 24;
export type Swapped = { day: string; gave: FindId; /** Which of the things in ui.swapShelf.list. */ got: number };
export type SwapShelf = { on: { id: FindId; day: string } | null; had: Swapped[] };
const KEPT = 400;
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

export function readSwapShelf(v: unknown): SwapShelf {
  const s = (v && typeof v === 'object' ? v : {}) as Partial<SwapShelf>;
  return {
    on: s.on && FIND_IDS.includes(s.on.id) && dayOk(s.on.day) ? { id: s.on.id, day: s.on.day } : null,
    had: (Array.isArray(s.had) ? s.had : []).filter((h): h is Swapped => !!h && dayOk(h.day) && FIND_IDS.includes(h.gave) && Number.isInteger(h.got) && h.got >= 0 && h.got < SWAPS).map(({ day, gave, got }) => ({ day, gave, got })).slice(-KEPT),
  };
}
/** What there is to leave: everything picked up, less what went this way already or lies there now. */
export function toLeave(found: unknown, shelf: SwapShelf): { id: FindId; n: number }[] {
  return readFound(found).map((f) => ({ id: f.id, n: f.n - shelf.had.filter((h) => h.gave === f.id).length - (shelf.on?.id === f.id ? 1 : 0) - (f.back ? 1 : 0) })).filter((f) => f.n > 0);
}
export const swapReady = (s: SwapShelf, today: string): boolean => !!s.on && s.on.day < today;
/** What was left instead: one not had before, while there is one, picked by the day it was left. */
export function swapped(s: SwapShelf, today: string): SwapShelf | null {
  if (!s.on || !swapReady(s, today)) return null;
  const times = Array.from({ length: SWAPS }, (_, i) => s.had.filter((h) => h.got === i).length);
  const least = Math.min(...times);
  const can = times.flatMap((n, i) => (n === least ? [i] : []));
  const seed = [...`${s.on.day}${s.on.id}`].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  return { on: null, had: [...s.had, { day: today, gave: s.on.id, got: can[((seed ^ (seed >>> 15)) >>> 0) % can.length] }].slice(-KEPT) };
}
