import { apprenticeHere } from './staff';
import { TELLERS, type Teller } from './stories';
import { towerStage, type TowerStage } from './tower';
import type { ActorId } from './types';

/**
 * The year's story (plan-2.0.md J7): the whole town mends the old clock tower on the river street, a chapter a month,
 * twelve of them (lines/year.yaml). Each is told by someone else in turn: the seven neighbours come into the shop to
 * tell theirs, the five at home wait with a note over their head. The three keepers of the first street's shops have
 * their say inside the chapters. The tower moves on a look every two chapters (shared/tower.ts). Pure: who tells which,
 * when one comes, and what is written down; `town.year` keeps the day each was told and the works done by then.
 */
export const YEAR_TELLERS = ['granny', 'adeng', 'mechanic', 'laoshi', 'bookseller', 'baker', 'qingdai', 'postman', 'florist', 'xiaodou', 'xiaoju', 'student'] as const satisfies readonly (Teller | ActorId)[];
/**
 * The second year's story (plan-2.1.md K6): once the tower has struck, the town gets up a band and builds it a little
 * stage by the river (lines/year2.yaml). Told the same way, by these twelve; `town.band` keeps the days.
 */
export const BAND_TELLERS = ['student', 'adeng', 'mechanic', 'laoshi', 'bookseller', 'florist', 'qingdai', 'postman', 'baker', 'xiaoju', 'xiaodou', 'granny'] as const satisfies readonly (Teller | ActorId)[];
/**
 * The third year's story (plan-2.1.md K243): once the band plays, a lamp a month goes up along the river path, and someone lights
 * them before anyone else gets there (lines/year3.yaml). `town.path` keeps the days.
 */
export const LAMP_TELLERS = ['adeng', 'postman', 'mechanic', 'granny', 'laoshi', 'bookseller', 'xiaoju', 'florist', 'xiaodou', 'qingdai', 'student', 'baker'] as const satisfies readonly (Teller | ActorId)[];
/**
 * The fourth year's story (plan-2.1.md K284): once the twelve lamps are up, the old ferry is found in the reeds, mended on the bank
 * a piece a month, and crosses again (lines/year4.yaml). `town.ferry` keeps the days.
 */
export const FERRY_TELLERS = ['postman', 'mechanic', 'laoshi', 'granny', 'bookseller', 'qingdai', 'florist', 'xiaodou', 'student', 'xiaoju', 'adeng', 'baker'] as const satisfies readonly (Teller | ActorId)[];
/**
 * The fifth year's story (plan-2.1.md K376): once the ferry runs, an iron box comes over on it, and by the end there are films on the
 * bank again (lines/year5.yaml). `town.cinema` keeps the days.
 */
export const CINEMA_TELLERS = ['xiaoju', 'mechanic', 'bookseller', 'granny', 'florist', 'xiaozhe', 'student', 'xiaodou', 'qingdai', 'postman', 'laoshi', 'baker'] as const satisfies readonly (Teller | ActorId)[];
export type YearTeller = (typeof CINEMA_TELLERS)[number] | (typeof YEAR_TELLERS)[number] | (typeof BAND_TELLERS)[number] | (typeof LAMP_TELLERS)[number] | (typeof FERRY_TELLERS)[number];
/** Which of the five stories a chapter is of. */
export type YearStory = 'year' | 'band' | 'path' | 'ferry' | 'cinema';
export const STORY_TELLERS: Record<YearStory, readonly YearTeller[]> = { year: YEAR_TELLERS, band: BAND_TELLERS, path: LAMP_TELLERS, ferry: FERRY_TELLERS, cinema: CINEMA_TELLERS };
/** The day each chapter was told and how many works were done by then, in order. */
export type YearDays = { day: string; done: number }[];

/** At least this many days between one chapter and the next. */
export const YEAR_GAP_DAYS = 3;
/** Or this many more works since the one before, if the month has not turned yet (plan-2.0.md Q-J4). */
export const YEAR_WORKS = 10;

/** A neighbour comes into the shop to tell theirs; the staff are there already. */
export const isVisitingTeller = (who: string): who is Teller => (TELLERS as readonly string[]).includes(who);

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
const month = (day: string) => day.slice(0, 7);

/** Whether the next chapter's time has come after `last`: a few days on, and a new month or ten more works. */
const due = (last: YearDays[number], done: number, today: string) =>
  daysBetween(last.day, today) >= YEAR_GAP_DAYS && (month(today) !== month(last.day) || done >= last.done + YEAR_WORKS);

/** The chapter waiting today (1 to 12), or null: the first once a work is done; then a new month or ten more works. */
export function nextYearChapter(year: YearDays, done: number, today: string): number | null {
  const n = year.length;
  if (n >= YEAR_TELLERS.length || done < 1) return null;
  // Bean carries the hands over the bridge: not before Bean has come to the shop.
  if (YEAR_TELLERS[n] === 'xiaodou' && !apprenticeHere(done)) return null;
  const last = year.at(-1);
  if (!last) return 1;
  return due(last, done, today) ? n + 1 : null;
}

/** The second year's chapter waiting today, or null: the first comes after the first year's last, as any other would. */
export function nextBandChapter(year: YearDays, band: YearDays, done: number, today: string): number | null {
  if (year.length < YEAR_TELLERS.length || band.length >= BAND_TELLERS.length) return null;
  return due(band.at(-1) ?? year.at(-1)!, done, today) ? band.length + 1 : null;
}

/** The third year's chapter waiting today, or null: after the second year's last (K243). */
export function nextLampChapter(band: YearDays, path: YearDays, done: number, today: string): number | null {
  if (band.length < BAND_TELLERS.length || path.length >= LAMP_TELLERS.length) return null;
  return due(path.at(-1) ?? band.at(-1)!, done, today) ? path.length + 1 : null;
}
/** The third year once today's chapter has been told; the same object when none was waiting. */
export const toldLamps = (band: YearDays, path: YearDays, done: number, today: string): YearDays =>
  (nextLampChapter(band, path, done, today) === null ? path : [...path, { day: today, done }]);

/** The fourth year's chapter waiting today, or null: after the third year's last (K284). */
export function nextFerryChapter(path: YearDays, ferry: YearDays, done: number, today: string): number | null {
  if (path.length < LAMP_TELLERS.length || ferry.length >= FERRY_TELLERS.length) return null;
  return due(ferry.at(-1) ?? path.at(-1)!, done, today) ? ferry.length + 1 : null;
}
/** The fourth year once today's chapter has been told; the same object when none was waiting. */
export const toldFerry = (path: YearDays, ferry: YearDays, done: number, today: string): YearDays =>
  (nextFerryChapter(path, ferry, done, today) === null ? ferry : [...ferry, { day: today, done }]);

/** The fifth year's chapter waiting today, or null: after the fourth year's last (K376). */
export function nextCinemaChapter(ferry: YearDays, cinema: YearDays, done: number, today: string): number | null {
  if (ferry.length < FERRY_TELLERS.length || cinema.length >= CINEMA_TELLERS.length) return null;
  return due(cinema.at(-1) ?? ferry.at(-1)!, done, today) ? cinema.length + 1 : null;
}
/** The fifth year once today's chapter has been told; the same object when none was waiting. */
export const toldCinema = (ferry: YearDays, cinema: YearDays, done: number, today: string): YearDays =>
  (nextCinemaChapter(ferry, cinema, done, today) === null ? cinema : [...cinema, { day: today, done }]);

/** The second year once today's chapter has been told; the same object when none was waiting. */
export const toldBand = (year: YearDays, band: YearDays, done: number, today: string): YearDays =>
  (nextBandChapter(year, band, done, today) === null ? band : [...band, { day: today, done }]);

/** The year once today's chapter has been told; the same object when none was waiting. */
export function toldYear(year: YearDays, done: number, today: string): YearDays {
  return nextYearChapter(year, done, today) === null ? year : [...year, { day: today, done }];
}

/** How far the tower is mended after the chapters told. */
export const yearTower = (year: YearDays): TowerStage => towerStage(year.length);
