import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { chronicle } from '../app/shared/chronicle';
import { CLUB_ANSWERS, NIGHTS_KEPT, readNights, withNight } from '../app/shared/clubnights';
import { addDays } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { ASKER, askNow, CLUB_DAY, CLUB_SEATS, CLUB_SIZE, clubBeat, SEAT_OF, STOOL_SEAT } from '../app/renderer/game/bookclub';

// plan-2.0.md J42: the book club's empty stool. Sit on it, hear a round, and the reader beside you asks whether you
// have read the book; your answer and the evening go into the town record.

const FRI = '2027-04-16';
const at = (hm: string, s = 0) => new Date(`${FRI}T${hm}:${String(s).padStart(2, '0')}`);

describe('the stool', () => {
  it('is the fourth, nobody else sits on it, and the one asking sits beside it', () => {
    expect(STOOL_SEAT).toBe(3);
    expect(SEAT_OF).not.toContain(STOOL_SEAT);
    const stool = CLUB_SEATS[STOOL_SEAT];
    const asker = CLUB_SEATS[SEAT_OF[ASKER]];
    // Same end of the table.
    expect(Math.sign(stool.x - 150)).toBe(Math.sign(asker.x - 150));
  });

  it('asks once every reader has had a turn since you sat, and only while they talk', () => {
    const talk = clubBeat(at('18:30'))!;
    expect(talk.phase).toBe('talk');
    const sat = talk.turn;
    expect(askNow(sat, talk)).toBe(false);
    const later = (k: number) => ({ ...talk, turn: sat + k });
    expect(askNow(sat, later(CLUB_SIZE))).toBe(false);
    expect(askNow(sat, later(CLUB_SIZE + 1))).toBe(true);
    // Sat down while Uncle Page was opening: the first three turns are a round.
    expect(askNow(-1, { ...talk, turn: CLUB_SIZE - 1 })).toBe(false);
    expect(askNow(-1, { ...talk, turn: CLUB_SIZE })).toBe(true);
    expect(askNow(sat, { ...later(9), phase: 'close' })).toBe(false);
    expect(askNow(sat, null)).toBe(false);
  });
});

describe('the evenings kept', () => {
  it('a Friday each, once, with the book and the answer; the latest fifty-two', () => {
    expect(new Date(`${FRI}T12:00`).getDay()).toBe(CLUB_DAY);
    expect(CLUB_ANSWERS).toEqual(['read', 'half', 'not']);
    const one = withNight([], { day: FRI, book: 'Walden', answer: 'half' })!;
    expect(one).toEqual([{ day: FRI, book: 'Walden', answer: 'half' }]);
    expect(withNight(one, { day: FRI, book: 'Walden', answer: 'read' })).toBeNull();
    expect(withNight(one, { day: addDays(FRI, 1), book: null, answer: 'read' })).toBeNull();
    expect(withNight(one, { day: addDays(FRI, 7), book: null, answer: 'maybe' as never })).toBeNull();
    let log = one;
    for (let w = 1; w <= 60; w++) log = withNight(log, { day: addDays(FRI, 7 * w), book: null, answer: 'not' })!;
    expect(log).toHaveLength(NIGHTS_KEPT);
    expect(log.at(-1)!.day).toBe(addDays(FRI, 7 * 60));
    expect(readNights([...one, { day: FRI, answer: 'x' }, null, { day: 3 }])).toEqual(one);
  });

  it('the shop writes it down once a Friday', () => {
    const s = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-club-')), 'memory.json'));
    (s as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    expect(s.sitClub('read', 'Walden', at('18:40'))).toBe(true);
    expect(s.sitClub('half', 'Walden', at('19:10'))).toBe(false);
    expect(s.sitClub('read', 'Walden', new Date(`${addDays(FRI, 1)}T18:40`))).toBe(false);
    expect(s.shopState(at('19:00')).town?.clubNights).toEqual([{ day: FRI, book: 'Walden', answer: 'read' }]);
  });

  it('a page of the record, the evenings in order', () => {
    const town = { ...emptyTown(), clubNights: [{ day: FRI, book: 'Walden', answer: 'read' as const }, { day: addDays(FRI, 7), book: null, answer: 'not' as const }] };
    const page = chronicle({ shop: { done: 1, grown: [], told: [], town } as never, postcards: [] }).find((p) => p.id === 'club')!;
    expect(page.entries).toEqual([
      { id: 'club-1', date: FRI, who: 'Walden' },
      { id: 'club-2', date: addDays(FRI, 7), who: undefined },
    ]);
  });
});

describe('the words', () => {
  it('in both languages, short, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const C = L.ui.club;
      const R = L.ui.chronicle;
      expect(C.ask).toContain('{book}');
      expect(R.clubNight).toContain('{book}');
      const lines = [C.stool, C.ask, C.askAny, ...CLUB_ANSWERS.map((a) => C.answers[a]), ...CLUB_ANSWERS.map((a) => C.replies[a]), R.parts.club, R.hints.club, R.clubNight, R.clubNightAny];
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
