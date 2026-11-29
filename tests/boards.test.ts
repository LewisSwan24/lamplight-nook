import { describe, expect, it } from 'vitest';
import { addDays, shelfOn, type FlowerId } from '../app/shared/flowers';
import { HOLIDAYS } from '../app/shared/holidays';
import { LOCALES } from '../app/shared/i18n';
import { RESTOCK_DAYS, type BookSale } from '../app/shared/rivervisits';
import { backOn, BOARD, BOARD_AT, boardAt, boardLine, BOARDS, freshOn, type BoardStrings } from '../app/renderer/game/boards';
import { SPOTS } from '../app/renderer/game/riverside';
import { RIVER, TOWN } from '../app/renderer/game/town';

// plan-2.0.md J36: a little blackboard on the pavement outside the flower shop and the bookshop, a line chalked on each
// for the day: the festival's, else what came in.

const DAY = '2027-04-12';
const S = LOCALES.en.ui.boards as unknown as BoardStrings;
const list = (xs: string[]) => xs.join(' + ');
const names = { flower: (id: FlowerId) => `<${id}>`, book: (id: string) => `[${id}]` };

describe('where the boards stand', () => {
  it('one outside each river shop, on the pavement, clear of everything else that answers a click', () => {
    expect(BOARDS).toEqual(['flowershop', 'bookshop']);
    for (const shop of BOARDS) {
      const { x, y } = BOARD_AT[shop];
      expect(boardAt(RIVER.x + x + BOARD.w / 2, y + BOARD.h / 2)).toBe(shop);
      expect(y + BOARD.h).toBeGreaterThan(TOWN.kerb);
      expect(y + BOARD.h).toBeLessThan(TOWN.road);
      for (const s of SPOTS.filter((p) => p.id !== 'river')) {
        const apart = RIVER.x + x + BOARD.w <= s.x || s.x + s.w <= RIVER.x + x || y + BOARD.h <= s.y || s.y + s.h <= y;
        expect(apart, `${shop} board over the ${s.id}`).toBe(true);
      }
    }
    expect(boardAt(RIVER.x + 300, 60)).toBeNull();
    expect(boardAt(BOARD_AT.flowershop.x + 4, BOARD_AT.flowershop.y + 4)).toBeNull();
  });
});

describe('what is chalked on them', () => {
  it('the flowers that came in today, each kind once, from the day\'s stand', () => {
    for (let i = 0; i < 20; i++) {
      const day = addDays(DAY, i);
      const fresh = freshOn(day);
      const came = shelfOn(day, []).filter((v) => v.bunch?.came === day).map((v) => v.bunch!.flower);
      expect(new Set(fresh)).toEqual(new Set(came));
      expect(new Set(fresh).size).toBe(fresh.length);
    }
  });

  it('the book sold three days ago and back on the shelf today, if there is one', () => {
    const sales: BookSale[] = [
      { day: addDays(DAY, -RESTOCK_DAYS), who: 'student', book: 'brieftime' },
      { day: addDays(DAY, -1), who: 'granny', book: 'salt' },
      { day: addDays(DAY, -RESTOCK_DAYS), who: 'baker', book: null },
    ];
    expect(backOn(DAY, sales)).toBe('brieftime');
    expect(backOn(addDays(DAY, 1), sales)).toBeNull();
    expect(backOn(addDays(DAY, 2), sales)).toBe('salt');
  });

  it('the festival first, then what came in, then a word to come in', () => {
    const day = { day: DAY, holiday: null, fresh: ['rose', 'tulip'] as FlowerId[], back: null, shelf: ['salt', 'tiangong'] };
    expect(boardLine('flowershop', { ...day, holiday: 'christmas' }, S, names, list)).toBe(S.flowershop.holiday.christmas);
    expect(boardLine('bookshop', { ...day, holiday: 'mid_autumn' }, S, names, list)).toBe(S.bookshop.holiday.mid_autumn);
    expect(boardLine('flowershop', day, S, names, list)).toBe(S.flowershop.fresh.replace('{flowers}', '<rose> + <tulip>'));
    expect(boardLine('flowershop', { ...day, fresh: [] }, S, names, list)).toBe(S.flowershop.none);
    expect(boardLine('bookshop', { ...day, back: 'brieftime' }, S, names, list)).toBe(S.bookshop.back.replace('{book}', '[brieftime]'));
    expect(boardLine('bookshop', { ...day, shelf: [] }, S, names, list)).toBe(S.bookshop.none);
  });

  it('picks a book off the shelf for the day: the same all day, another the next', () => {
    const shelf = ['salt', 'tiangong', 'brieftime'];
    const pick = (d: string) => boardLine('bookshop', { day: d, holiday: null, fresh: [], back: null, shelf }, S, names, list);
    const picks = [0, 1, 2].map((i) => pick(addDays(DAY, i)));
    expect(new Set(picks).size).toBe(3);
    for (const p of picks) expect(shelf.some((b) => p === S.bookshop.pick.replace('{book}', `[${b}]`))).toBe(true);
    expect(pick(DAY)).toBe(picks[0]);
  });

  it('has every line in both languages, short, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const B = (L.ui as Record<string, unknown>).boards as BoardStrings;
      for (const shop of BOARDS) {
        expect(B.say[shop], `${lang} say.${shop}`).toContain('{line}');
        for (const h of HOLIDAYS) expect(typeof B[shop].holiday[h], `${lang} ${shop}.holiday.${h}`).toBe('string');
      }
      expect(B.flowershop.fresh).toContain('{flowers}');
      expect(B.bookshop.back).toContain('{book}');
      expect(B.bookshop.pick).toContain('{book}');
      const lines = BOARDS.flatMap((shop) => Object.values(B[shop]).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v))));
      for (const line of lines) {
        if (lang === 'zh-CN') {
          expect(line.length, line).toBeLessThanOrEqual(22);
          expect(line).not.toMatch(/[他她]/);
        } else {
          expect(line.length, line).toBeLessThanOrEqual(44);
          expect(line).not.toMatch(/\b(he|she|him|her|his)\b/i);
        }
      }
    }
  });
});
