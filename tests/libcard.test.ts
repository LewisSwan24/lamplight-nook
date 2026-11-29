import { describe, expect, it } from 'vitest';
import { addDays } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import { CARD_MARKS, cardRows, markOn } from '../app/shared/libcard';

// plan-2.0.md J41: the bookshop's library card, every book borrowed, newest first, the day it went home and the day it
// came back, or the day it is due; and Uncle Page's word on the third, sixth and tenth book.

const DAY = '2027-03-10';

describe('the card', () => {
  it('a row to each book borrowed, newest first, back or due', () => {
    const loans = [
      { book: 'shiji', day: DAY, back: addDays(DAY, 7) },
      { book: 'walden', day: addDays(DAY, 9), back: addDays(DAY, 16) },
      { book: 'bordertown', day: addDays(DAY, 20) },
    ];
    expect(cardRows(loans)).toEqual([
      { book: 'bordertown', day: addDays(DAY, 20), back: null, due: addDays(DAY, 27) },
      { book: 'walden', day: addDays(DAY, 9), back: addDays(DAY, 16), due: null },
      { book: 'shiji', day: DAY, back: addDays(DAY, 7), due: null },
    ]);
    expect(cardRows([])).toEqual([]);
  });

  it('Uncle Page marks the third, sixth and tenth book, only then', () => {
    expect(CARD_MARKS).toEqual([3, 6, 10]);
    expect(Array.from({ length: 12 }, (_, i) => markOn(i + 1))).toEqual([null, null, 3, null, null, 6, null, null, null, 10, null, null]);
    expect(markOn(0)).toBeNull();
  });
});

describe('the words', () => {
  it('in both languages, short, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const C = L.ui.libcard;
      expect(C.lent, lang).toContain('{day}');
      expect(C.due, lang).toContain('{day}');
      expect(C.back, lang).toContain('{day}');
      for (const n of CARD_MARKS) expect(typeof C.marks[String(n) as '3'], `${lang} mark ${n}`).toBe('string');
      const lines = [C.open, C.close, C.title, C.empty, C.lent, C.due, C.back, ...Object.values(C.marks)];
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
