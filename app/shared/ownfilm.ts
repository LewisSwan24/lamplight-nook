import { BACKS, PLAYERS, type Act, type Back, type Player, type Shot } from './films';

/** A silent film of one's own (plan-2.1.md K378), put together out of the same places and players, under `desk.ownFilms`. Pure. */
export const MOVES = ['still', 'over', 'back', 'near', 'away', 'up', 'down'] as const;
export type Move = (typeof MOVES)[number];
export type OwnAct = { who: Player; move: Move };
export type OwnShot = { text: string } | { back: Back; night?: true; falls?: 'rain' | 'snow'; acts: OwnAct[] };
export type OwnFilm = { /** o<time> */ id: string; name: string; shots: OwnShot[] };
export const [OWN_FILMS_MOST, OWN_SHOTS_MOST, OWN_ACTS_MOST, OWN_WORDS, OWN_NAME] = [30, 24, 4, 40, 20];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const oneOf = <T extends string>(list: readonly T[], v: unknown): T | undefined => list.find((x) => x === v);
export function readShot(v: unknown): OwnShot | null {
  const s = (v && typeof v === 'object' ? v : {}) as { text?: unknown; back?: unknown; night?: unknown; falls?: unknown; acts?: unknown };
  const back = oneOf(BACKS, s.back);
  if (!back) return typeof s.text === 'string' ? { text: words(s.text, OWN_WORDS) } : null;
  const falls = oneOf(['rain', 'snow'] as const, s.falls);
  return { back, ...(s.night === true ? { night: true as const } : {}), ...(falls ? { falls } : {}), acts: (Array.isArray(s.acts) ? s.acts : []).flatMap((a): OwnAct[] => { const [who, move] = [oneOf(PLAYERS, a?.who), oneOf(MOVES, a?.move)]; return who ? [{ who, move: move ?? 'still' }] : []; }).slice(0, OWN_ACTS_MOST) };
}
export function readOwnFilm(v: unknown): Omit<OwnFilm, 'id'> | null {
  const f = (v && typeof v === 'object' ? v : {}) as Partial<OwnFilm>;
  const name = words(f.name, OWN_NAME);
  const shots = (Array.isArray(f.shots) ? f.shots : []).flatMap((s) => readShot(s) ?? []).slice(0, OWN_SHOTS_MOST);
  return name && shots.length ? { name, shots } : null;
}
export const readOwnFilms = (v: unknown): OwnFilm[] => (Array.isArray(v) ? v : []).flatMap((x): OwnFilm[] => { const f = readOwnFilm(x); return f && /^o\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...f }] : []; }).slice(0, OWN_FILMS_MOST);
/** Where feet go in each place, and what is up in the air or on the water instead. */
const GROUND: Record<Back, number> = { river: 66, street: 92, hill: 78, roof: 72, rail: 94, tower: 100 };
const HIGH: Partial<Record<Player, number>> = { moon: 30, kite: 36, bird: 30 };
function actOf(a: OwnAct, back: Back, i: number, n: number): Act {
  // On the river only the far end is land; the boat keeps to the water.
  const [l, r] = back === 'river' && a.who !== 'boat' && !HIGH[a.who] ? [140, 184] : [16, 176];
  const y = HIGH[a.who] ?? (a.who === 'boat' ? (back === 'river' ? 88 : GROUND[back]) : a.who === 'train' && back === 'rail' ? 80 : GROUND[back]);
  const at = Math.round(l + ((r - l) * (i + 1)) / (n + 1));
  const go = (from: [number, number], to: [number, number]): Act => ({ who: a.who, from, to, ...(to[0] < from[0] ? { turned: true as const } : {}) });
  switch (a.move) {
    case 'over': return go([l - 24 + i * 4, y], [r + 16, y]);
    case 'back': return go([r + 16 - i * 4, y], [l - 24, y]);
    case 'near': return go([l - 24, y], [at, y]);
    case 'away': return go([at, y], [r + 30, y]);
    case 'up': return go([at, y], [at + 6, -8]);
    case 'down': return go([at + 6, -8], [at, y]);
    default: return { who: a.who, from: [at, y] };
  }
}
/** What the screen shows of it: its shots, and the words of its cards, the name first. */
export function filmOf(f: Pick<OwnFilm, 'name' | 'shots'>): { shots: Shot[]; words: string[] } {
  const list = [f.name];
  const shots: Shot[] = [{ card: 0 }];
  for (const s of f.shots) {
    if ('text' in s) { shots.push({ card: list.length }); list.push(s.text); }
    else shots.push({ back: s.back, ...(s.night ? { night: true } : {}), ...(s.falls ? { falls: s.falls } : {}), ...(s.back === 'tower' ? { hand: [0, 1] as const } : {}), acts: s.acts.map((a, i) => actOf(a, s.back, i, s.acts.length)) });
  }
  return { shots, words: list };
}
