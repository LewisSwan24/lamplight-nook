/** The films at the picture show on the bank (plan-2.1.md K377): what is in each shot; the words are in the locales. Pure. */
export const BACKS = ['river', 'street', 'hill', 'roof', 'rail', 'tower'] as const;
export type Back = (typeof BACKS)[number];
export const PLAYERS = ['man', 'girl', 'cat', 'bird', 'boat', 'train', 'umbrella', 'kite', 'loaf', 'snowman', 'moon', 'bucket'] as const;
export type Player = (typeof PLAYERS)[number];
/** Someone in the shot, going from one place to another over the whole of it; places are of 192 by 108, of their feet's middle. */
export type Act = { who: Player; from: readonly [number, number]; to?: readonly [number, number]; /** Its own left and right the other way round. */ turned?: true };
export type Shot = { /** Words on black. */ card: number } | { back: Back; acts: readonly Act[]; night?: true; falls?: 'rain' | 'snow'; /** The minute hand's quarter turns over the shot, for the tower. */ hand?: readonly [number, number] };
export const FILM_IDS = ['half', 'moon', 'train', 'umbrella', 'kite', 'clock', 'loaf', 'snowman'] as const;
export type FilmId = (typeof FILM_IDS)[number];
const card = (n: number): Shot => ({ card: n });
export const FILMS: Record<FilmId, readonly Shot[]> = {
  half: [card(0), { back: 'river', acts: [{ who: 'boat', from: [20, 92], to: [80, 88] }] }, card(1), { back: 'river', acts: [{ who: 'man', from: [176, 66] }, { who: 'boat', from: [60, 88], to: [118, 82] }] }, card(2), { back: 'river', night: true, acts: [{ who: 'moon', from: [40, 26] }, { who: 'boat', from: [90, 86], to: [146, 76] }] }, card(3), { back: 'river', night: true, acts: [{ who: 'boat', from: [152, 74] }, { who: 'man', from: [182, 66] }, { who: 'girl', from: [150, 66], to: [174, 66] }, { who: 'loaf', from: [156, 60], to: [180, 60] }] }],
  moon: [card(0), { back: 'roof', night: true, acts: [{ who: 'moon', from: [90, 34], to: [130, 28] }, { who: 'cat', from: [30, 72], to: [80, 72] }] }, card(1), { back: 'roof', night: true, acts: [{ who: 'moon', from: [130, 28], to: [184, 40] }, { who: 'cat', from: [60, 72], to: [150, 72] }] }, card(2), { back: 'roof', night: true, acts: [{ who: 'moon', from: [186, 44], to: [188, 80] }, { who: 'cat', from: [168, 72] }] }, card(3), { back: 'street', night: true, acts: [{ who: 'bucket', from: [104, 92] }, { who: 'moon', from: [104, 84] }, { who: 'cat', from: [20, 92], to: [82, 92] }] }],
  train: [card(0), { back: 'rail', night: true, acts: [{ who: 'train', from: [96, 80] }, { who: 'man', from: [8, 94], to: [44, 94] }] }, card(1), { back: 'rail', night: true, acts: [{ who: 'train', from: [96, 80], to: [260, 80] }, { who: 'man', from: [44, 94], to: [96, 94] }] }, card(2), { back: 'hill', night: true, acts: [{ who: 'moon', from: [150, 24], to: [170, 44] }, { who: 'man', from: [12, 80], to: [170, 72] }] }, card(3), { back: 'hill', acts: [{ who: 'bird', from: [180, 30], to: [40, 22] }, { who: 'man', from: [60, 78], to: [180, 72] }] }, card(4), { back: 'street', acts: [{ who: 'man', from: [10, 92], to: [92, 92] }, { who: 'loaf', from: [104, 80] }] }],
  umbrella: [card(0), { back: 'street', falls: 'rain', acts: [{ who: 'man', from: [120, 92] }, { who: 'umbrella', from: [10, 82], to: [110, 82] }, { who: 'girl', from: [10, 92], to: [110, 92] }] }, card(1), { back: 'street', falls: 'rain', acts: [{ who: 'man', from: [30, 92], to: [140, 92] }, { who: 'girl', from: [38, 92], to: [148, 92] }, { who: 'umbrella', from: [34, 80], to: [144, 80] }] }, card(2), { back: 'street', falls: 'rain', acts: [{ who: 'girl', from: [40, 92] }, { who: 'man', from: [60, 92], to: [170, 92] }, { who: 'umbrella', from: [60, 80], to: [170, 80] }] }, card(3), { back: 'hill', falls: 'rain', acts: [{ who: 'man', from: [96, 78] }, { who: 'umbrella', from: [110, 74] }] }, card(4), { back: 'street', falls: 'rain', acts: [{ who: 'cat', from: [10, 92], to: [180, 92] }, { who: 'umbrella', from: [10, 86], to: [180, 86] }] }],
  kite: [card(0), { back: 'hill', acts: [{ who: 'girl', from: [40, 78] }, { who: 'kite', from: [80, 44], to: [170, 20] }] }, card(1), { back: 'street', acts: [{ who: 'kite', from: [-10, 30], to: [200, 24] }, { who: 'man', from: [90, 92], to: [130, 92] }] }, card(2), { back: 'river', acts: [{ who: 'boat', from: [90, 90], to: [110, 88] }, { who: 'kite', from: [-10, 24], to: [200, 34] }] }, card(3), { back: 'hill', night: true, acts: [{ who: 'moon', from: [140, 26] }, { who: 'kite', from: [-10, 40], to: [200, 26] }] }, card(4), { back: 'hill', acts: [{ who: 'kite', from: [190, 14], to: [58, 64], turned: true }, { who: 'girl', from: [20, 78], to: [44, 78] }] }],
  clock: [card(0), { back: 'tower', hand: [0, 0], acts: [{ who: 'man', from: [20, 100], to: [84, 100] }] }, card(1), { back: 'tower', hand: [1, 1], acts: [{ who: 'bird', from: [180, 20], to: [116, 46] }] }, card(2), { back: 'tower', hand: [1, 1], acts: [{ who: 'bird', from: [116, 46] }, { who: 'man', from: [84, 100] }] }, card(3), { back: 'tower', hand: [1, 2], acts: [{ who: 'bird', from: [116, 46], to: [10, 6], turned: true }] }, card(4), { back: 'street', acts: [{ who: 'man', from: [10, 92], to: [190, 92] }, { who: 'girl', from: [-20, 92], to: [160, 92] }, { who: 'cat', from: [-50, 92], to: [130, 92] }] }],
  loaf: [card(0), { back: 'street', acts: [{ who: 'man', from: [90, 92], to: [180, 92] }, { who: 'loaf', from: [100, 84], to: [190, 84] }] }, card(1), { back: 'street', acts: [{ who: 'man', from: [180, 92], to: [16, 92], turned: true }, { who: 'loaf', from: [170, 84], to: [6, 84] }] }, card(2), { back: 'hill', acts: [{ who: 'girl', from: [110, 78] }, { who: 'girl', from: [126, 78] }, { who: 'man', from: [10, 80], to: [92, 78] }, { who: 'loaf', from: [20, 72], to: [102, 70] }] }, card(3), { back: 'hill', acts: [{ who: 'girl', from: [110, 78] }, { who: 'girl', from: [126, 78] }, { who: 'loaf', from: [98, 80] }, { who: 'cat', from: [10, 80], to: [84, 80] }] }, card(4), { back: 'street', acts: [{ who: 'cat', from: [180, 92], to: [106, 92], turned: true }, { who: 'loaf', from: [170, 90], to: [96, 90] }] }],
  snowman: [card(0), { back: 'hill', falls: 'snow', acts: [{ who: 'snowman', from: [96, 78] }] }, card(1), { back: 'street', night: true, falls: 'snow', acts: [{ who: 'snowman', from: [10, 92], to: [180, 92] }] }, card(2), { back: 'river', night: true, acts: [{ who: 'moon', from: [60, 24] }, { who: 'snowman', from: [150, 66], to: [176, 66] }] }, card(3), { back: 'street', night: true, falls: 'snow', acts: [{ who: 'snowman', from: [180, 92], to: [10, 92], turned: true }] }, card(4), { back: 'hill', acts: [{ who: 'snowman', from: [96, 78] }, { who: 'girl', from: [20, 78], to: [78, 78] }] }],
};
/** How long words stay, and how long a shot is. */
export const [CARD_MS, SHOT_MS] = [2800, 5200] as const;
export const filmMs = (shots: readonly Shot[]): number => shots.reduce((n, s) => n + ('card' in s ? CARD_MS : SHOT_MS), 0);
/** Which shot is on at `ms`, and how far into it; null once it is over. */
export function shotAt(shots: readonly Shot[], ms: number): { shot: Shot; k: number } | null {
  let t = ms;
  for (const shot of shots) {
    const long = 'card' in shot ? CARD_MS : SHOT_MS;
    if (t < long) return { shot, k: t / long };
    t -= long;
  }
  return null;
}
const WEEK = 7 * 86_400_000;
/** What is on tonight: another every week, counted from the evening the show opened. */
export const onTonight = (opened: string, today: string): FilmId => FILM_IDS[Math.max(0, Math.floor((Date.parse(today) - Date.parse(opened)) / WEEK)) % FILM_IDS.length];
/** The day each was first seen, under `desk.films`. */
export const readFilms = (v: unknown): Partial<Record<FilmId, string>> => Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([id, d]) => (FILM_IDS as readonly string[]).includes(id) && /^\d{4}-\d{2}-\d{2}$/.test(String(d))));
