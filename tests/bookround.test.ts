import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOOK_IDS, CUBBIES, PER_CUBBY, bookOf, type Cubby } from '../app/shared/books';
import { LOCALES } from '../app/shared/i18n';
import { nextBookVisit, TASTES } from '../app/shared/rivervisits';
import { parseLines } from '../app/renderer/translator/lines';
import { momentFlags } from '../app/renderer/stage/shoptalk';
import {
  collectedOn, lastRound, PUSH_SPEED, ROUND_STOPS, roundAt, roundLength, roundStart, STOP_MS, withCollected,
} from '../app/renderer/game/bookround';
import { doorOf } from '../app/renderer/game/town';

// plan-2.0.md J37: every Wednesday at three by the shop's clock Uncle Page pushes his book cart out, along the river
// street and over the bridge, stops at four doors on the first street, and back; then the shelf has a cubby of the
// books he collected, and neighbours pick from it first.

const WED = '2027-04-14';
const at = (day: string, hm: string, s = 0) => new Date(`${day}T${hm}:${String(s).padStart(2, '0')}`);
const plus = (d: Date, ms: number) => new Date(d.getTime() + ms);

describe('the round', () => {
  it('goes out on Wednesdays at three and no other time', () => {
    expect(new Date(`${WED}T12:00`).getDay()).toBe(3);
    expect(roundStart(at(WED, '16:00'))).toEqual(at(WED, '15:00'));
    expect(roundStart(at('2027-04-15', '15:01'))).toBeNull();
    expect(roundAt(at(WED, '14:59', 59))).toBeNull();
    const first = roundAt(at(WED, '15:00', 1))!;
    expect(Math.abs(first.x - doorOf('bookshop').x)).toBeLessThanOrEqual(PUSH_SPEED);
    expect(first).toMatchObject({ dir: -1, stopped: null, full: false });
    expect(roundAt(plus(at(WED, '15:00'), roundLength() + 1000))).toBeNull();
    expect(roundAt(at('2027-04-15', '15:01'))).toBeNull();
  });

  it('stops at the four doors going west, facing each, and the cart is full after the first', () => {
    expect(ROUND_STOPS).toEqual(['post', 'bakery', 'studio', 'print']);
    const start = at(WED, '15:00').getTime();
    const seen: string[] = [];
    let fullBefore: boolean | null = null;
    for (let t = 0; t <= roundLength(); t += 500) {
      const w = roundAt(new Date(start + t))!;
      expect(w, `at ${t}`).not.toBeNull();
      if (w.stopped) {
        expect(w.x).toBe(doorOf(w.stopped).x);
        if (seen.at(-1) !== w.stopped) seen.push(w.stopped);
      }
      if (!seen.length) fullBefore = w.full;
      if (seen.length && !w.stopped) expect(w.full).toBe(true);
    }
    expect(seen).toEqual(ROUND_STOPS);
    expect(fullBefore).toBe(false);
  });

  it('walks, never jumps, and is back at the bookshop door at the end', () => {
    const start = at(WED, '15:00').getTime();
    let last = roundAt(new Date(start))!;
    for (let t = 1000; t < roundLength(); t += 1000) {
      const w = roundAt(new Date(start + t))!;
      expect(Math.abs(w.x - last.x), `at ${t}`).toBeLessThanOrEqual(PUSH_SPEED + 1);
      last = w;
    }
    expect(Math.abs(last.x - doorOf('bookshop').x)).toBeLessThanOrEqual(PUSH_SPEED + 1);
    expect(roundLength()).toBeGreaterThan(ROUND_STOPS.length * STOP_MS);
    expect(roundLength()).toBeLessThan(8 * 60_000);
  });

  it('knows the last round that is over: today\'s once he is back, else last week\'s', () => {
    expect(lastRound(plus(at(WED, '15:00'), roundLength() + 1000))).toBe(WED);
    expect(lastRound(at(WED, '15:01'))).toBe('2027-04-07');
    expect(lastRound(at('2027-04-20', '09:00'))).toBe(WED);
    expect(lastRound(at('2027-04-21', '18:00'))).toBe('2027-04-21');
  });
});

describe('what he brings back', () => {
  it('four books for the week, none already on the shelf, the same all week', () => {
    const taken = new Set(BOOK_IDS.slice(0, 20));
    const books = collectedOn(WED, taken);
    expect(books).toHaveLength(PER_CUBBY);
    expect(new Set(books).size).toBe(PER_CUBBY);
    for (const b of books) {
      expect(BOOK_IDS).toContain(b);
      expect(taken.has(b)).toBe(false);
    }
    expect(collectedOn(WED, taken)).toEqual(books);
    expect(collectedOn('2027-04-21', taken)).not.toEqual(books);
  });

  const cubby = (i: number): Cubby => ({ topic: 'history', work: `w${i}`, title: `List ${i}`, day: '2027-04-01', books: [] });
  it('takes the next cubby, or the last one the case shows once it is full, and none on a shelf not going yet', () => {
    const fresh = withCollected([cubby(0), cubby(1)], WED, ['salt']);
    expect(fresh).toHaveLength(3);
    expect(fresh[2]).toMatchObject({ collected: true, day: WED, books: ['salt'], topic: bookOf('salt').topic });
    const full = withCollected(Array.from({ length: CUBBIES + 2 }, (_, i) => cubby(i)), WED, ['salt']);
    expect(full).toHaveLength(CUBBIES + 3);
    expect(full[CUBBIES - 1].collected).toBe(true);
    expect(withCollected([cubby(0)], WED, [])).toHaveLength(1);
    // No list made yet: no shelf going, nothing collected for it.
    expect(withCollected([], WED, ['salt'])).toEqual([]);
  });

  it('neighbours pick from it first, to their taste, then from the rest', () => {
    const lists: Cubby[] = [{ topic: 'history', work: 'w', title: 'T', day: '2027-04-01', books: BOOK_IDS.slice(0, 4) }];
    const taken = new Set(lists[0].books);
    const picked = collectedOn(WED, taken);
    const shelf = withCollected(lists, WED, picked);
    for (let i = 0; i < 3; i++) {
      const v = nextBookVisit({ day: `2027-04-1${5 + i}`, hour: 11 }, [], shelf, null, picked)!;
      expect(picked).toContain(v.book);
      const liked = picked.filter((b) => TASTES[v.who].includes(bookOf(b).topic));
      if (liked.length) expect(liked).toContain(v.book);
    }
    const sold = picked.map((book) => ({ day: '2027-04-15', who: 'granny' as const, book }));
    const v = nextBookVisit({ day: '2027-04-16', hour: 11 }, sold, shelf, null, picked)!;
    expect(picked).not.toContain(v.book);
  });
});

describe('the words', () => {
  it('the catalogue says when he collected them', () => {
    for (const L of Object.values(LOCALES)) {
      const B = L.ui.books as unknown as Record<string, string>;
      expect(B.collected).toContain('{day}');
      expect(typeof B.collectedTopic).toBe('string');
    }
  });

  it('back in the bookshop he says what came in, and the four shops he stopped at say he came', () => {
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring', booksIn: true })).toContain('books_in');
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring', booksRound: true })).toContain('books_round');
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring' })).not.toContain('books_in');
    for (const dir of ['lines', 'lines/en']) {
      const shop = parseLines(readFileSync(`${dir}/bookshop.yaml`, 'utf8')).shop_idle.filter((l) => l.when === 'books_in');
      expect(shop.length, dir).toBeGreaterThanOrEqual(3);
      for (const l of shop) expect(l.speaker).toBe('jianbo');
      for (const stop of ROUND_STOPS) {
        const said = parseLines(readFileSync(`${dir}/${stop}.yaml`, 'utf8')).shop_idle.filter((l) => l.when === 'books_round');
        expect(said.length, `${dir} ${stop}`).toBeGreaterThanOrEqual(2);
      }
    }
  });
});
