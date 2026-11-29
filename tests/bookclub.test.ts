import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { GUESTS } from '../app/shared/types';
import {
  ARRIVE_MS, CLUB_DAY, CLUB_FROM, CLUB_READERS, CLUB_SEATS, CLUB_TO, clubBeat, clubBook, clubReaders, clubStart, OPEN_MS,
  REMARKS_EACH, remarkOf, TURN_MS,
} from '../app/renderer/game/bookclub';
import { boardLine, type BoardStrings } from '../app/renderer/game/boards';
import { GUEST_DOOR } from '../app/renderer/game/guests';
import { walkBetween } from '../app/renderer/game/layout';

// plan-2.0.md J39: once a book club guide has been made, every Friday evening three neighbours sit round the bookshop's
// reading table and take turns saying a line about the guide's book.

const FRI = '2027-04-16';
const at = (day: string, hm: string, s = 0) => new Date(`${day}T${hm}:${String(s).padStart(2, '0')}`);
const plus = (d: Date, ms: number) => new Date(d.getTime() + ms);

describe('when the club meets', () => {
  it('Friday evenings from six to eight, and no other time', () => {
    expect(new Date(`${FRI}T12:00`).getDay()).toBe(CLUB_DAY);
    expect([CLUB_FROM, CLUB_TO]).toEqual([18, 20]);
    expect(clubStart(at(FRI, '19:30'))).toEqual(at(FRI, '18:00'));
    expect(clubStart(at('2027-04-15', '19:30'))).toBeNull();
    expect(clubBeat(at(FRI, '17:59', 59))).toBeNull();
    expect(clubBeat(at(FRI, '18:00', 0))).not.toBeNull();
    expect(clubBeat(at(FRI, '19:59', 59))).not.toBeNull();
    expect(clubBeat(at(FRI, '20:00', 0))).toBeNull();
    expect(clubBeat(at('2027-04-17', '18:30'))).toBeNull();
  });

  it('they come in one by one, Uncle Page opens, then each takes a turn, three lines each, over again', () => {
    const start = at(FRI, '18:00');
    expect(clubBeat(start)).toMatchObject({ phase: 'arrive', seated: 1, speaker: null });
    expect(clubBeat(plus(start, ARRIVE_MS))).toMatchObject({ phase: 'arrive', seated: 2 });
    expect(clubBeat(plus(start, 2 * ARRIVE_MS))).toMatchObject({ phase: 'arrive', seated: 3 });
    const open = plus(start, 3 * ARRIVE_MS);
    expect(clubBeat(open)).toMatchObject({ phase: 'open', seated: 3, speaker: 'jianbo' });
    const talk = plus(open, OPEN_MS);
    const said: string[] = [];
    for (let k = 0; k < 9; k++) {
      const b = clubBeat(plus(talk, k * TURN_MS + 1000))!;
      expect(b).toMatchObject({ phase: 'talk', seated: 3, speaker: k % 3, remark: Math.floor(k / 3) % REMARKS_EACH });
      // The same beat all through its turn.
      expect(clubBeat(plus(talk, (k + 1) * TURN_MS - 1))).toMatchObject({ turn: b.turn });
      said.push(`${b.speaker}/${b.remark}`);
    }
    expect(new Set(said).size).toBe(9);
    expect(clubBeat(plus(talk, 9 * TURN_MS + 1000))).toMatchObject({ speaker: 0, remark: 0 });
  });

  it('Uncle Page says good night before eight and they go one by one', () => {
    expect(clubBeat(at(FRI, '19:59', 0))).toMatchObject({ phase: 'close', speaker: 'jianbo', seated: 3 });
    const leave = clubBeat(at(FRI, '19:59', 40))!;
    expect(leave.phase).toBe('leave');
    expect(leave.seated).toBeLessThan(3);
    expect(clubBeat(at(FRI, '19:59', 59))!.seated).toBe(0);
  });
});

describe('who comes', () => {
  it('three readers, the same all week and on every computer, a different three some weeks', () => {
    for (const id of CLUB_READERS) expect(GUESTS).toContain(id);
    const these = clubReaders(FRI);
    expect(these).toHaveLength(3);
    expect(new Set(these).size).toBe(3);
    for (const id of these) expect(CLUB_READERS).toContain(id);
    expect(clubReaders(FRI)).toEqual(these);
    const weeks = new Set(Array.from({ length: 8 }, (_, w) => clubReaders(new Date(at(FRI, '12:00').getTime() + w * 7 * 86_400_000).toISOString().slice(0, 10)).join()));
    expect(weeks.size).toBeGreaterThan(1);
  });

  it('a line each, never two readers on the same one that evening', () => {
    const pool = LOCALES.en.ui.club.remarks.length;
    const seen = new Set<number>();
    for (let r = 0; r < 3; r++) for (let k = 0; k < REMARKS_EACH; k++) {
      const n = remarkOf(FRI, r, k);
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(pool);
      seen.add(n);
    }
    expect(seen.size).toBe(3 * REMARKS_EACH);
  });

  it('four stools at the ends of the reading table, facing it, each one a walk from the door', () => {
    expect(CLUB_SEATS).toHaveLength(4);
    for (const s of CLUB_SEATS) {
      // The table runs from x 122 to 180, its top at y 80, its front at 102.
      expect(s.facing).toBe(s.x < 150 ? 'right' : 'left');
      expect(s.x < 122 || s.x > 180).toBe(true);
      expect(Math.min(Math.abs(s.x - 122), Math.abs(s.x - 180))).toBeLessThan(14);
      expect(s.y > 84 && s.y < 112).toBe(true);
      const path = walkBetween(GUEST_DOOR, { x: s.x, y: s.y }, 'bookshop');
      const end = path[path.length - 1];
      expect(Math.hypot(end.x - s.x, end.y - s.y), JSON.stringify(s)).toBeLessThan(6);
    }
  });
});

describe('which book', () => {
  const titles = { walden: 'Walden', biancheng: '边城', shiji: '史记' };
  it("the guide's book from the shop's catalogue, else what is in the title marks, else none", () => {
    expect(clubBook('帮我为《边城》的读书会写一份讨论提纲，大概八人', titles)).toEqual({ book: 'biancheng', title: '边城' });
    expect(clubBook('A discussion guide for Walden, for ten people', titles)).toEqual({ book: 'walden', title: 'Walden' });
    expect(clubBook('帮我为《小王子》的读书会写提纲', titles)).toEqual({ book: null, title: '小王子' });
    expect(clubBook('A guide for "The Little Prince", please', titles)).toEqual({ book: null, title: 'The Little Prince' });
    expect(clubBook('帮我为《……》的读书会写一份讨论提纲', titles)).toEqual({ book: null, title: null });
    expect(clubBook('a club guide', titles)).toEqual({ book: null, title: null });
  });
});

describe('the words', () => {
  it('the board says which book tonight, after the festival', () => {
    const S = LOCALES.en.ui.boards as unknown as BoardStrings;
    const day = { day: FRI, holiday: null, fresh: [], back: 'salt', shelf: ['salt'] };
    const names = { flower: (id: string) => id, book: (id: string) => `[${id}]` };
    const list = (xs: string[]) => xs.join();
    expect(boardLine('bookshop', { ...day, club: { title: 'Walden' } }, S, names, list)).toBe(S.bookshop.club.replace('{book}', 'Walden'));
    expect(boardLine('bookshop', { ...day, club: { title: null } }, S, names, list)).toBe(S.bookshop.clubAny);
    expect(boardLine('bookshop', { ...day, club: { title: 'Walden' }, holiday: 'christmas' }, S, names, list)).toBe(S.bookshop.holiday.christmas);
    expect(boardLine('bookshop', { ...day, club: null }, S, names, list)).toBe(S.bookshop.back.replace('{book}', '[salt]'));
  });

  it('every line in both languages, short, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const C = L.ui.club;
      expect(C.open, lang).toContain('{book}');
      expect(C.remarks.length, lang).toBeGreaterThanOrEqual(9);
      const lines = [C.label, C.open, C.openAny, C.close, ...C.remarks, L.ui.boards.bookshop.club, L.ui.boards.bookshop.clubAny];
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
