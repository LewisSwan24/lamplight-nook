import type { Season } from '../../shared/growth';
import type { ShopState } from '../../shared/hours';
import type { Period } from '../game/daytime';
import type { Holiday, Sky } from '../game/weather';
import type { Line } from '../translator/lines';

/**
 * The keepers of the shops along the street talking while you are in their shop (plan-1.6.md F5). Walking in, the
 * keeper says a word (lines group `shop_in`); while the shop is quiet they say something now and then (`shop_idle`).
 * A line's `when` ties it to the moment: `period_<dawn|day|dusk|night>`, `sky_<sky>`, `holiday_<holiday>` or
 * `season_<season>`, or `bouquet_home` while a bouquet from the flower shop is on the table at home (plan-2.0.md J28),
 * `gift_here` while one you sent stands on this keeper's counter (J32), `books_in` in the bookshop and `books_round` in
 * the four shops he stopped at on a Wednesday once Uncle Page is back from his round for old books (J37),
 * or `oldmap_new`, `oldmap_part`, `oldmap_done` as Uncle Page's old map comes together (J29), or `hours_lunch`,
 * `hours_closed`, `hours_rest` while the shop is at lunch, closed or on its day off (J18); a line without one fits
 * any time. Pure: the caller asks `next` every few seconds and says what
 * comes back.
 */

/** Whose birthday it is (plan-1.7.md G3, shared/calendar.ts): a keeper says so in their own shop before anything else. */
export type Moment = { period: Period; sky: Sky; holiday: Holiday | null; season: Season; birthdays?: readonly string[]; bouquet?: boolean; gift?: boolean; oldmap?: 'new' | 'part' | 'done' | null;
  /** Uncle Page is back from his round today (plan-2.0.md J37): in the bookshop, and in the four shops he stopped at. */
  booksIn?: boolean; booksRound?: boolean;
  /** The shop is not open (plan-2.0.md J18): at lunch, closed for the night, or its day off; null or absent while open. */
  hours?: Exclude<ShopState, 'open'> | null };

/** How long after walking in before the first idle word, and the gap between one and the next. */
export const ENTER_QUIET_MS = [15_000, 25_000] as const;
export const SHOP_TALK_GAP_MS = [45_000, 90_000] as const;

/** What holds right now, most particular first. */
export const momentFlags = (m: Moment): string[] =>
  [...(m.birthdays ?? []).map((b) => `birthday_${b}`), ...(m.holiday ? [`holiday_${m.holiday}`] : []), `sky_${m.sky}`, `period_${m.period}`, `season_${m.season}`, ...(m.bouquet ? ['bouquet_home'] : []), ...(m.gift ? ['gift_here'] : []), ...(m.oldmap ? [`oldmap_${m.oldmap}`] : []), ...(m.booksIn ? ['books_in'] : []), ...(m.booksRound ? ['books_round'] : []), ...(m.hours ? [`hours_${m.hours}`] : [])];

export const fitsMoment = (line: Line, m: Moment): boolean => !line.when || momentFlags(m).includes(line.when);

export class ShopTalk {
  private due = Infinity;
  private heard = new Set<string>();

  constructor(now: number, private rand: () => number = Math.random) {
    this.due = now + this.between(ENTER_QUIET_MS);
  }

  /**
   * The word as you walk in: the keeper's birthday's if it is today, then the holiday's if there is one, then the shop's
   * hours' if it is not open (J18), else the weather's, else one for the hour, the season or any time, picked at random
   * among those.
   */
  greet(lines: Line[], m: Moment): Line | null {
    const fits = lines.filter((l) => fitsMoment(l, m));
    const tiers = [fits.filter((l) => l.when?.startsWith('birthday_')), fits.filter((l) => l.when?.startsWith('holiday_')), fits.filter((l) => l.when?.startsWith('hours_')), fits.filter((l) => l.when?.startsWith('sky_')), fits];
    const tier = tiers.find((t) => t.length);
    return tier ? this.pick(tier) : null;
  }

  /** You have just walked in: the first idle word comes a little later. */
  enter(now: number) {
    this.due = now + this.between(ENTER_QUIET_MS);
  }

  /**
   * Something to say now, or null: only while quiet and once the gap has passed. What belongs to the moment comes
   * before the everyday lines, and nothing is said twice until everything that fits has been.
   */
  next(now: number, quiet: boolean, lines: Line[], m: Moment): Line | null {
    if (!quiet || now < this.due) return null;
    const fits = lines.filter((l) => fitsMoment(l, m));
    if (!fits.length) return null;
    let fresh = fits.filter((l) => !this.heard.has(l.id));
    if (!fresh.length) {
      for (const l of fits) this.heard.delete(l.id);
      fresh = fits;
    }
    const marked = fresh.filter((l) => l.when);
    const said = this.pick(marked.length ? marked : fresh);
    this.heard.add(said.id);
    this.due = now + this.between(SHOP_TALK_GAP_MS);
    return said;
  }

  private pick<T>(from: T[]): T {
    return from[Math.floor(this.rand() * from.length)];
  }

  private between([lo, hi]: readonly [number, number]): number {
    return lo + Math.floor(this.rand() * (hi - lo));
  }
}
