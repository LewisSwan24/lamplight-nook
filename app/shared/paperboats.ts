/** Paper boats on the river (plan-2.1.md K163): the user's own, and one of the neighbours' every so often with a line in it. Under `desk.boats`. Pure. */
export const BOAT_COLOURS = ['white', 'red', 'yellow', 'blue', 'news'] as const;
export type BoatColour = (typeof BOAT_COLOURS)[number];
export type Boats = { /** The lines sent, the latest last. */ sent: { day: string; words: string }[]; /** Which of the neighbours' lines were read, by their place in the list. */ read: number[] };
export const BOAT_CHARS = 30;
export const readBoats = (v: unknown): Boats => {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<Boats>;
  return {
    sent: (Array.isArray(b.sent) ? b.sent : []).flatMap((s) => (typeof s?.words === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s.day) ? [{ day: s.day, words: [...s.words.trim()].slice(0, BOAT_CHARS).join('') }] : [])).slice(-300),
    read: [...new Set((Array.isArray(b.read) ? b.read : []).filter((n): n is number => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 1000))],
  };
};
/** Down the whole river street. */
export const SAIL_MS = 130_000;
/** A neighbour's sets off at the start of every sixth minute. */
const EVERY_MS = 360_000;
export const theirs = (now: number, lines: number): { line: number; colour: BoatColour; k: number; key: number } | null => {
  const key = Math.floor(now / EVERY_MS);
  const k = (now - key * EVERY_MS) / SAIL_MS;
  return k < 1 ? { line: (key * 7) % lines, colour: BOAT_COLOURS[(key * 3) % BOAT_COLOURS.length], k, key } : null;
};
