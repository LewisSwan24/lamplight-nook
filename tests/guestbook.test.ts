import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { chronicle, CHRONICLE_PARTS, type ChronicleInput } from '../app/shared/chronicle';
import { GUESTBOOK_LINES, guestbookPages, HOLIDAY_LINES, lineFor, readGuestbook, sign, signedToday, type GuestbookEntry } from '../app/shared/guestbook';
import { HOLIDAYS } from '../app/shared/holidays';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { GUESTS } from '../app/shared/types';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J47: the shop's guestbook. A neighbour who comes into the home shop, or whose kind of work the shop has
// just finished, writes one line in the book on the counter that day, from their own handful; in a festival's days the
// first line is for the festival. The book pages by day, newest last, and is a page of the town's record too.

const book: GuestbookEntry[] = [
  { day: '2027-03-01', who: 'baker', n: 0 },
  { day: '2027-03-01', who: 'postman', n: 2 },
  { day: '2027-03-04', who: 'baker', n: 1, holiday: 'lantern' },
];

describe('the guestbook', () => {
  it('lets each neighbour write once a day', () => {
    expect(signedToday(book, 'baker', '2027-03-01')).toBe(true);
    expect(signedToday(book, 'baker', '2027-03-02')).toBe(false);
    expect(sign(book, 'baker', '2027-03-01', null)).toBeNull();
    const next = sign(book, 'baker', '2027-03-02', null)!;
    expect(next).toHaveLength(4);
    expect(next.at(-1)).toMatchObject({ day: '2027-03-02', who: 'baker' });
    // Not a neighbour, not a day: nothing written.
    expect(sign(book, 'adeng' as never, '2027-03-02', null)).toBeNull();
    expect(sign(book, 'baker', 'today', null)).toBeNull();
  });

  it('goes through a neighbour’s own lines before saying one again', () => {
    let b: GuestbookEntry[] = [];
    for (let d = 1; d <= GUESTBOOK_LINES; d++) b = sign(b, 'granny', `2027-04-0${d}`, null)!;
    expect(new Set(b.map((e) => e.n)).size).toBe(GUESTBOOK_LINES);
    expect(b.every((e) => e.n >= 0 && e.n < GUESTBOOK_LINES && !e.holiday)).toBe(true);
    // The same book gives the same line: nothing is left to chance.
    expect(lineFor(b, 'granny', '2027-04-09', null)).toEqual(lineFor(b, 'granny', '2027-04-09', null));
  });

  it('writes a festival’s line first in its days, once a festival', () => {
    const first = lineFor([], 'student', '2027-02-05', 'new_year');
    expect(first.holiday).toBe('new_year');
    expect(first.n).toBeGreaterThanOrEqual(0);
    expect(first.n).toBeLessThan(HOLIDAY_LINES);
    const b = sign([], 'student', '2027-02-05', 'new_year')!;
    expect(lineFor(b, 'student', '2027-02-06', 'new_year').holiday).toBeUndefined();
    // Next year's New Year is another festival.
    expect(lineFor(b, 'student', '2028-01-25', 'new_year').holiday).toBe('new_year');
  });

  it('pages by day, oldest first and newest last, and keeps only sound entries', () => {
    expect(guestbookPages(book).map((p) => [p.day, p.entries.map((e) => e.who)])).toEqual([
      ['2027-03-01', ['baker', 'postman']],
      ['2027-03-04', ['baker']],
    ]);
    expect(readGuestbook([...book, null, { day: '2027-03-05', who: 'nobody', n: 0 }, { day: '2027-03-05', who: 'baker', n: 99 }, { day: 'x', who: 'baker', n: 0 }])).toEqual(book);
    expect(readGuestbook(undefined)).toEqual([]);
  });

  it('is a page of the town’s record, before the album, newest first', () => {
    expect(CHRONICLE_PARTS.slice(-4)).toEqual(['guestbook', 'album', 'concerts', 'review']);
    const input: ChronicleInput = { shop: { done: 0, grown: [], told: [TOWN_MOVE], town: { ...emptyTown(), guestbook: book } }, postcards: [] };
    const page = chronicle(input).find((p) => p.id === 'guestbook')!;
    expect(page.entries.map((e) => [e.date, e.who, e.n, e.holiday])).toEqual([
      ['2027-03-04', 'baker', 1, 'lantern'], ['2027-03-01', 'postman', 2, undefined], ['2027-03-01', 'baker', 0, undefined],
    ]);
  });

  it('is kept in the save', () => {
    const dir = mkdtempSync(join(tmpdir(), 'guestbook-'));
    const store = new MemoryStore(join(dir, 'memory.json'));
    const at = new Date('2027-03-10T10:00:00');
    expect(store.signGuestbook('cook', at)).toMatchObject({ day: '2027-03-10', who: 'cook' });
    expect(store.signGuestbook('cook', at)).toBeNull();
    expect(store.signGuestbook('nobody', at)).toBeNull();
    expect(new MemoryStore(join(dir, 'memory.json')).shopState(at).town?.guestbook).toHaveLength(1);
    // In a festival's days the line is the festival's (the Lantern Festival, 2027-02-20).
    expect(store.signGuestbook('baker', new Date('2027-02-20T10:00:00'))).toMatchObject({ holiday: 'lantern' });
  });

  it('has every neighbour’s lines and every festival’s, and its words, in both languages', () => {
    for (const L of [en, zh]) {
      const G = (L.ui as unknown as { guestbook: { lines: Record<string, string[]>; holidays: Record<string, string[]>; title: string; empty: string; label: string; prev: string; next: string; page: string; more: string } }).guestbook;
      for (const g of GUESTS) expect(G.lines[g], g).toHaveLength(GUESTBOOK_LINES);
      for (const h of HOLIDAYS) expect(G.holidays[h], h).toHaveLength(HOLIDAY_LINES);
      for (const k of ['title', 'empty', 'label', 'prev', 'next', 'page', 'more'] as const) expect(G[k], k).toBeTruthy();
      const C = L.ui.chronicle as unknown as { parts: Record<string, string>; hints: Record<string, string> };
      expect(C.parts.guestbook).toBeTruthy();
      expect(C.hints.guestbook).toBeTruthy();
    }
  });
});
