import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { bookOf, shelfOf, type BookId } from '../app/shared/books';
import { addDays, BUYERS, nextBuyer, SALES_A_DAY } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import {
  BOOK_BUYERS, BOOK_CLOSES, BOOK_OPENS, BOOK_VISITS_A_DAY, DROP_INS_A_DAY, nextBookVisit, nextDropIn, offShelf, readBookSales, RESTOCK_DAYS, restockOn, SALES_KEPT, TASTES, withBookSale, type BookSale,
} from '../app/shared/rivervisits';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { lintChats, parseChats } from '../app/renderer/translator/lines';

// plan-2.0.md J33: neighbours come into the bookshop now and then, chat with Uncle Page and buy a book to their taste,
// which leaves a gap on the shelf for a few days; with nothing for them, they browse. In the flower shop, once the day's
// flowers have gone, an old neighbour still drops in for a word with Fern.

const DAY = '2027-03-10';
const lists = [
  { id: 'w1', title: 'History list', date: '2027-03-01', want: 'history books' },
  { id: 'w2', title: 'Nature list', date: '2027-03-02', want: 'books about birds and insects' },
  { id: 'w3', title: 'Cooking list', date: '2027-03-03', want: 'recipes and food' },
];
const cubbies = shelfOf(lists);
const at = (hour: number, day = DAY) => ({ day, hour });

describe('who comes into the bookshop', () => {
  it('six neighbours, each with their own taste, between nine and seven, three a day', () => {
    expect(BOOK_BUYERS).toEqual(['granny', 'student', 'mechanic', 'baker', 'postman', 'florist']);
    for (const who of BOOK_BUYERS) expect(TASTES[who].length, who).toBeGreaterThanOrEqual(2);
    expect([BOOK_OPENS, BOOK_CLOSES, BOOK_VISITS_A_DAY, RESTOCK_DAYS]).toEqual([9, 19, 3, 3]);
    expect(nextBookVisit(at(8), [], cubbies, null)).toBeNull();
    expect(nextBookVisit(at(19), [], cubbies, null)).toBeNull();
    let sales: BookSale[] = [];
    const seen = new Set<string>();
    for (let i = 0; i < BOOK_VISITS_A_DAY; i++) {
      const v = nextBookVisit(at(11), sales, cubbies, null)!;
      expect(BOOK_BUYERS).toContain(v.who);
      expect(seen.has(v.who), 'came twice in a day').toBe(false);
      seen.add(v.who);
      sales = withBookSale(sales, { day: DAY, who: v.who, book: v.book });
    }
    expect(nextBookVisit(at(11), sales, cubbies, null)).toBeNull();
    // The same day and visits, the same visitor, on every computer.
    expect(nextBookVisit(at(11), [], cubbies, null)).toEqual(nextBookVisit(at(15), [], cubbies, null));
  });

  it('buys a book on the shelf, to their taste when there is one, never the one at home or one just sold', () => {
    const onShelf = new Set(cubbies.flatMap((c) => c.books));
    for (let d = 0; d < 20; d++) {
      const day = addDays(DAY, d);
      const v = nextBookVisit(at(11, day), [], cubbies, null)!;
      expect(v.book, day).not.toBeNull();
      expect(onShelf.has(v.book!)).toBe(true);
      const liked = cubbies.flatMap((c) => c.books).filter((b) => TASTES[v.who].includes(bookOf(b).topic));
      if (liked.length) expect(TASTES[v.who], `${day} ${v.who} ${v.book}`).toContain(bookOf(v.book!).topic);
    }
    const first = nextBookVisit(at(11), [], cubbies, null)!;
    expect(nextBookVisit(at(11), [], cubbies, first.book)!.book).not.toBe(first.book);
    const sold: BookSale[] = [{ day: addDays(DAY, -1), who: 'baker', book: first.book }];
    expect(nextBookVisit(at(11), sold, cubbies, null)!.book).not.toBe(first.book);
  });

  it('browses when the shelf is empty or everything is gone', () => {
    const v = nextBookVisit(at(11), [], [], null)!;
    expect(v.book).toBeNull();
    const all = cubbies.flatMap((c) => c.books).map((book): BookSale => ({ day: DAY, who: 'granny', book }));
    // Sold yesterday, the lot: nothing to buy today, so whoever comes browses.
    const yesterday = all.map((s) => ({ ...s, day: addDays(DAY, -1) }));
    expect(nextBookVisit(at(11), yesterday, cubbies, null)!.book).toBeNull();
  });
});

describe('the gap on the shelf', () => {
  it('a sold book is off the shelf for three days, then another copy is back', () => {
    const sales: BookSale[] = [{ day: DAY, who: 'student', book: 'shiji' }, { day: DAY, who: 'granny', book: null }];
    expect(offShelf(sales, DAY)).toEqual(new Set(['shiji']));
    expect(offShelf(sales, addDays(DAY, RESTOCK_DAYS - 1))).toEqual(new Set(['shiji']));
    expect(offShelf(sales, addDays(DAY, RESTOCK_DAYS))).toEqual(new Set());
    expect(restockOn(sales[0])).toBe(addDays(DAY, RESTOCK_DAYS));
  });

  it('keeps a week of visits, and reads back only whole ones', () => {
    const old: BookSale = { day: addDays(DAY, -SALES_KEPT), who: 'baker', book: 'suiyuan' };
    const now: BookSale = { day: DAY, who: 'florist', book: null };
    expect(withBookSale([old], now)).toEqual([now]);
    expect(withBookSale([{ ...old, day: addDays(DAY, -1) }], now)).toHaveLength(2);
    expect(readBookSales([now, { day: DAY, who: 'cat', book: null }, { day: DAY, who: 'baker', book: 'nope' }, { day: 5, who: 'baker', book: null }, null])).toEqual([now]);
    expect(readBookSales(undefined)).toEqual([]);
  });
});

describe('dropping in at the flower shop', () => {
  it('only once the day\'s flowers are sold, while it is open, two a day, someone who has not been in', () => {
    const sales = Array.from({ length: SALES_A_DAY }, (_, i) => ({ day: DAY, slot: i, who: BUYERS[i] }));
    expect(nextBuyer(at(11), sales)).toBeNull();
    expect(nextDropIn(at(11), [], [])).toBeNull();
    const who = nextDropIn(at(11), sales, [])!;
    expect(BUYERS).toContain(who);
    expect(sales.map((s) => s.who)).not.toContain(who);
    const second = nextDropIn(at(11), sales, [who])!;
    expect(second).not.toBe(who);
    expect(nextDropIn(at(11), sales, [who, second])).toBeNull();
    expect(DROP_INS_A_DAY).toBe(2);
    expect(nextDropIn(at(7), sales, [])).toBeNull();
  });
});

describe('what they say', () => {
  for (const [lang, dir] of [['zh-CN', 'lines'], ['en', 'lines/en']] as const) {
    it(`a book bought, Uncle Page naming it; a browse; a word with Fern: for everyone, by the writing rules, in ${lang}`, () => {
      const buy = parseChats(readFileSync(`${dir}/book-buyers.yaml`, 'utf8'));
      const visit = parseChats(readFileSync(`${dir}/river-visits.yaml`, 'utf8'));
      expect(lintChats(buy, LOCALES[lang])).toEqual([]);
      expect(lintChats(visit, LOCALES[lang])).toEqual([]);
      for (const who of BOOK_BUYERS) {
        const theirs = buy.filter((c) => c.guest === who);
        expect(theirs.length, who).toBeGreaterThanOrEqual(2);
        for (const c of theirs) expect([c.turns[0].speaker, c.turns.at(-1)!.speaker, c.turns.at(-1)!.text.includes('{book}')], c.id).toEqual([who, 'jianbo', true]);
        expect(visit.some((c) => c.guest === who && c.turns.some((t) => t.speaker === 'jianbo')), `${who} browses`).toBe(true);
      }
      for (const who of BUYERS) expect(visit.some((c) => c.guest === who && c.turns.some((t) => t.speaker === 'fangjie')), `${who} drops in on Fern`).toBe(true);
      for (const c of visit) expect(c.turns.every((t) => t.speaker === c.guest || t.speaker === 'jianbo' || t.speaker === 'fangjie'), c.id).toBe(true);
    });
  }

  it('the same exchanges in both languages, and the catalogue says who bought it', () => {
    for (const f of ['book-buyers.yaml', 'river-visits.yaml']) {
      const ids = (file: string) => parseChats(readFileSync(file, 'utf8')).map((c) => c.id);
      expect(ids(`lines/en/${f}`)).toEqual(ids(`lines/${f}`));
    }
    for (const L of Object.values(LOCALES)) {
      const sold = (L.ui as unknown as { books: { sold: string } }).books.sold;
      expect(sold).toContain('{name}');
      expect(sold).toContain('{day}');
    }
  });
});

describe('the shop keeps the visits', () => {
  it('writes each one down, and refuses anyone or anything unknown', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-rivervisits-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T11:00:00`);
    expect(store.sellBook('student', 'brieftime', now)).toBe(true);
    expect(store.sellBook('granny', null, now)).toBe(true);
    expect(store.sellBook('cat', null, now)).toBe(false);
    expect(store.sellBook('baker', 'nope' as BookId, now)).toBe(false);
    expect(store.shopState(now).town?.bookSales).toEqual([{ day: DAY, who: 'student', book: 'brieftime' }, { day: DAY, who: 'granny', book: null }]);
  });
});
