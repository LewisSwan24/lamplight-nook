import type { Season } from './growth';

/**
 * What the river leaves on the bank (plan-2.1.md K8): three small things a day along the river street's kerb, more the
 * day after rain, a kind picked from the date so every look that day is the same. Pick one up and it is in the town's
 * record: the first day of its kind and how many since (`town.finds`). A few belong to someone along the streets, who
 * can have it back. Pure; the renderer's game/finds.ts lays them out, scripts/art/finds.py draws them.
 */
export const FIND_IDS = ['shard', 'glass', 'ring', 'snail', 'button', 'feather', 'driftwood', 'key', 'marble', 'cork', 'coin', 'bottle', 'catkin', 'boat', 'acorn', 'iceleaf', 'whistle', 'bell'] as const;
export type FindId = (typeof FIND_IDS)[number];

/** `after`: only once it has rained the day before; `festival`: only on one. */
type Kind = { weight: number; seasons?: readonly Season[]; after?: true; festival?: true };
export const FIND_KINDS: Record<FindId, Kind> = {
  shard: { weight: 6 }, glass: { weight: 6 }, ring: { weight: 5 }, snail: { weight: 6 }, cork: { weight: 4 }, feather: { weight: 4 }, driftwood: { weight: 4 },
  button: { weight: 2 }, marble: { weight: 2 }, coin: { weight: 2 }, key: { weight: 1 }, bottle: { weight: 1 },
  catkin: { weight: 4, seasons: ['spring'] }, boat: { weight: 4, seasons: ['summer'] }, acorn: { weight: 4, seasons: ['autumn'] }, iceleaf: { weight: 4, seasons: ['winter'] },
  whistle: { weight: 3, after: true }, bell: { weight: 4, festival: true },
};

/** Who lost it, for the few that have an owner: a neighbour or a keeper along the streets. */
export const FIND_OWNER = { button: 'postman', key: 'bookseller', marble: 'pupil', whistle: 'granny' } as const satisfies Partial<Record<FindId, string>>;
export type OwnedFind = keyof typeof FIND_OWNER;
export const isOwned = (id: FindId): id is OwnedFind => id in FIND_OWNER;

/** The places along the kerb a thing can lie, by their number; the renderer has where each is. */
export const BANK_SPOTS = 9;
export const FINDS_A_DAY = 3;
export const FINDS_AFTER_RAIN = 5;

/** A little generator seeded by the day, the same on every computer. */
function seeded(day: string): () => number {
  let h = 2166136261;
  for (const c of `bank-${day}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
}

export type Lying = { spot: number; id: FindId };
/** What lies on the bank on `day`: no two alike, no two in one place. */
export function bankOn(day: string, about: { season: Season; rained: boolean; festival: boolean }): Lying[] {
  const next = seeded(day);
  const can = FIND_IDS.filter((id) => {
    const k = FIND_KINDS[id];
    return (!k.seasons || k.seasons.includes(about.season)) && (!k.after || about.rained) && (!k.festival || about.festival);
  });
  const spots = Array.from({ length: BANK_SPOTS }, (_, i) => i);
  return Array.from({ length: about.rained ? FINDS_AFTER_RAIN : FINDS_A_DAY }, () => {
    let left = next() * can.reduce((n, id) => n + FIND_KINDS[id].weight, 0);
    const i = Math.max(0, can.findIndex((id) => (left -= FIND_KINDS[id].weight) < 0));
    return { id: can.splice(i, 1)[0], spot: spots.splice(Math.floor(next() * spots.length), 1)[0] };
  });
}

/** One kind picked up: the first day, how many since, and the day one was given back to its owner. */
export type Found = { id: FindId; date: string; n: number; back?: string };
/** Which of today's places have been picked clean. */
export type BankDay = { day: string; taken: number[] };

const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
export const readFound = (v: unknown): Found[] =>
  (Array.isArray(v) ? v : []).filter((f): f is Found => !!f && FIND_IDS.includes(f.id) && dayOk(f.date) && Number.isInteger(f.n) && f.n > 0)
    .map(({ id, date, n, back }) => ({ id, date, n, ...(dayOk(back) ? { back } : {}) }));
export function takenOn(v: unknown, day: string): number[] {
  const b = v as Partial<BankDay> | undefined;
  return b?.day === day && Array.isArray(b.taken) ? b.taken.filter((n) => Number.isInteger(n) && n >= 0 && n < BANK_SPOTS) : [];
}

/** The record with one more of `id`; `first` if it is the first of its kind. */
export function recordFind(log: readonly Found[], id: FindId, day: string): { log: Found[]; first: boolean } {
  if (!log.some((f) => f.id === id)) return { log: [...log, { id, date: day, n: 1 }], first: true };
  return { log: log.map((f) => (f.id === id ? { ...f, n: f.n + 1 } : f)), first: false };
}
/** The record with `id` given back to whoever lost it, or null if it has no owner, is not there or went back already. */
export const giveBack = (log: readonly Found[], id: FindId, day: string): Found[] | null =>
  isOwned(id) && log.some((f) => f.id === id && !f.back) ? log.map((f) => (f.id === id ? { ...f, back: day } : f)) : null;
