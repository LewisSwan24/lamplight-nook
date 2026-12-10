import { describe, expect, it } from 'vitest';
import type { Photo } from '../app/shared/album';
import { reviewPage, yearDone, yearReview, type ReviewWords } from '../app/shared/review';
import type { CommissionMemo, RoundStat } from '../app/shared/types';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J24: the year's review. Once the year's story is told, the record's last page sums up that year: how many
// were made, who on the staff was on the most, the longest one, a bar and a picture for each month. It can be saved
// as one web page to keep.

const year = Array.from({ length: 12 }, (_, i) => ({ day: `2027-${String(i + 1).padStart(2, '0')}-05`, done: i * 3 }));
const round = (date: string, seconds: number): RoundStat => ({ date, seconds, helpers: {}, waits: 0, waitedSeconds: 0 } as RoundStat);
const memo = (id: string, date: string, more: Partial<CommissionMemo> = {}): CommissionMemo =>
  ({ id, title: `Work ${id}`, date, result: 'done', choices: {}, folder: `/f/${id}`, ...more } as CommissionMemo);

describe('the year in review', () => {
  it('comes once the twelve chapters are told', () => {
    expect(yearDone(year)).toBe(true);
    expect(yearDone(year.slice(0, 11))).toBe(false);
    expect(yearReview([], year.slice(0, 11), [])).toBeNull();
  });

  it('counts what was made in the year, by month, with the longest one and who was on the most', () => {
    const memos = [
      memo('a', '2027-01-10', { rounds: [round('2027-01-10', 600)] }),
      memo('b', '2027-01-20', { rounds: [round('2027-01-20', 300), round('2027-02-02', 2400)], form: { template: 'poster' } as CommissionMemo['form'] }),
      memo('c', '2027-03-01', { form: { template: 'poster' } as CommissionMemo['form'] }),
      memo('d', '2027-03-02', { result: 'failed' }),
      // Before the year, and after it: not counted.
      memo('e', '2026-12-30'),
      memo('f', '2027-12-06'),
    ];
    const r = yearReview(memos, year, [])!;
    expect(r.from).toBe('2027-01-05');
    expect(r.to).toBe('2027-12-05');
    expect(r.done).toBe(3);
    expect(r.longest).toEqual({ title: 'Work b', minutes: 45 });
    expect(r.top.who).not.toBe('adeng');
    expect(r.top.n).toBe(2);
    expect(r.months).toHaveLength(12);
    expect(r.months[0]).toMatchObject({ month: '2027-01', done: 2 });
    expect(r.months[2]).toMatchObject({ month: '2027-03', done: 1 });
    expect(r.months.at(-1)!.month).toBe('2027-12');
  });

  it('puts the first picture of each month beside it', () => {
    const album: Photo[] = [{ day: '2027-02-09', part: 'grown', id: 'plant' }, { day: '2027-02-01', part: 'year', id: 'year-2' }, { day: '2027-05-05', part: 'holidays', id: 'dragon_boat' }];
    const r = yearReview([], year, album)!;
    expect(r.months[1].photo).toEqual(album[1]);
    expect(r.months[4].photo).toEqual(album[2]);
    expect(r.months[0].photo).toBeNull();
    // Nothing made: no longest, and Wick was there anyway.
    expect(r.done).toBe(0);
    expect(r.longest).toBeNull();
  });

  it('saves as one page that keeps its titles as text', () => {
    const memos = [memo('a', '2027-01-10', { title: '<script>alert(1)</script>', rounds: [round('2027-01-10', 120)] })];
    const r = yearReview(memos, year, [{ day: '2027-01-06', part: 'year', id: 'year-1' }])!;
    const words = (en.ui.chronicle as unknown as { review: ReviewWords }).review;
    const html = reviewPage(r, words, { name: 'Lamplight Nook', staff: (who) => who, month: (m) => m, day: (d) => d, photos: { 'year-1': 'data:image/png;base64,AAAA' } });
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
    expect(html).not.toContain('<script>alert');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('data:image/png;base64,AAAA');
    expect(html.match(/class="month"/g)).toHaveLength(12);
    expect(html).not.toMatch(/https?:\/\//);
  });

  it('has its words in both languages', () => {
    for (const L of [en, zh]) {
      const C = L.ui.chronicle as unknown as { parts: Record<string, string>; hints: Record<string, string>; review: Record<string, string> };
      expect(C.parts.review).toBeTruthy();
      expect(C.hints.review).toBeTruthy();
      for (const k of ['title', 'done', 'top', 'longest', 'nothing', 'export', 'exported', 'file']) expect(C.review[k], k).toBeTruthy();
    }
  });
});
