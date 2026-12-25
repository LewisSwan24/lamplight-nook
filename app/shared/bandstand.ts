import { localDay } from './localday';

/**
 * The little stage by the river (plan-2.1.md K6): built up through the second year's story, a new look every two
 * chapters, and from its last one a concert every Saturday from six to eight. Pure: which look, when the band plays,
 * what it is playing and what has been sat through. scripts/art/bandstand.py draws it, BandstandView puts it on the
 * street, audio/band.ts plays the tunes.
 */
export const BAND_LOOKS = ['none', 'posts', 'deck', 'roof', 'painted', 'lamps', 'open'] as const;
export type BandLook = (typeof BAND_LOOKS)[number];

/** The look after so many chapters of the second year: posts in February, the first concert in December. */
export const bandLook = (chapters: number): BandLook => BAND_LOOKS[Math.max(0, Math.min(BAND_LOOKS.length - 1, Math.floor(chapters / 2)))];

/** Someone at home says so when it moves on a look (lines group `grow`, `when: band_<look>`). */
export const bandNews = (before: BandLook, after: BandLook): string | null => (BAND_LOOKS.indexOf(after) > BAND_LOOKS.indexOf(before) ? `band_${after}` : null);

/** The tunes the band knows (audio/tunes.ts); `ui.concert.tunes` names each. */
export const TUNE_IDS = ['tower', 'dough', 'lamps', 'river'] as const;
export type TuneId = (typeof TUNE_IDS)[number];

/** Who plays: the neighbours on the stage, from the left. */
export const BAND = ['florist', 'mechanic', 'student', 'postman'] as const;

export const CONCERT = { weekday: 6, from: 18, to: 20 } as const;
/** A tune starts every so often; what is left of its time they tune up and turn the page. */
export const TUNE_SLOT_MS = 100_000;

/** Whether the band is on the stage: on a Saturday evening, unless there is a storm. */
export const concertOn = (look: BandLook, now: Date, storm: boolean): boolean =>
  look === 'open' && now.getDay() === CONCERT.weekday && now.getHours() >= CONCERT.from && now.getHours() < CONCERT.to && !storm;

/** This evening's tunes, in order: they start at a different one each week and always end with the river. */
export function program(now: Date): TuneId[] {
  const week = Math.floor(Date.parse(`${localDay(now)}T00:00:00Z`) / 86_400_000 / 7);
  const others = TUNE_IDS.filter((t) => t !== 'river');
  return [...others.map((_, i) => others[(i + week) % others.length]), 'river'];
}

/** What they are playing now, how far into its time, and which turn of the evening it is; the programme goes round. */
export function playingAt(now: Date): { tune: TuneId; ms: number; turn: number } {
  const since = ((now.getHours() - CONCERT.from) * 3600 + now.getMinutes() * 60 + now.getSeconds()) * 1000 + now.getMilliseconds();
  const turn = Math.max(0, Math.floor(since / TUNE_SLOT_MS));
  const list = program(now);
  return { tune: list[turn % list.length], ms: Math.max(0, since) % TUNE_SLOT_MS, turn };
}

/** The concerts sat through: the day, and what was being played as you sat down. */
export type ConcertHeard = { day: string; tune: TuneId };
export const readConcerts = (v: unknown): ConcertHeard[] =>
  (Array.isArray(v) ? v : []).filter((c): c is ConcertHeard => typeof c?.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(c.day) && (TUNE_IDS as readonly unknown[]).includes(c.tune));

/** One more concert sat through; null when today's is written down already. */
export const hearConcert = (list: ConcertHeard[], tune: string, day: string): ConcertHeard[] | null =>
  list.some((c) => c.day === day) || !(TUNE_IDS as readonly string[]).includes(tune) ? null : [...list, { day, tune: tune as TuneId }];
