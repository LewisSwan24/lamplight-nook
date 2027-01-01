import { describe, expect, it } from 'vitest';
import { eventsOn, weekAfter } from '../app/renderer/game/today';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { issue } from '../app/shared/gazette';
import { FIRST, frontPage } from '../app/shared/tools';

const so = { club: false, round: false, concerts: false };
const feasts = (date: Date) => eventsOn(date, so).flatMap((e) => (e.kind === 'holiday' || e.kind === 'dressed' ? [[e.kind, e.holiday]] : []));

describe('festivals on the card of the day (K7)', () => {
  it('names a festival on its own day, and says the town is dressed for it on the days round it', () => {
    expect(feasts(new Date(2026, 11, 18, 12))).toEqual([['dressed', 'christmas']]);
    expect(feasts(new Date(2026, 11, 25, 12))).toEqual([['holiday', 'christmas']]);
    expect(feasts(new Date(2026, 11, 27, 12))).toEqual([['dressed', 'christmas']]);
    expect(feasts(new Date(2027, 1, 6, 12))).toEqual([['holiday', 'new_year']]);
    expect(feasts(new Date(2027, 2, 10, 12))).toEqual([]);
  });
  it('puts it on the right one of the days to come, and in the paper the week before', () => {
    const week = weekAfter(new Date(2026, 11, 20, 12), so).filter((d) => d.events.some((e) => e.kind === 'holiday')).map((d) => d.date.getDate());
    expect(week).toEqual([25]);
    const paper = issue('2026-12-14', '2026-11-02', { works: [], record: [], concerts: false } as never);
    expect(paper.coming.filter((c) => 'holiday' in c)).toEqual([{ day: '2026-12-25', holiday: 'christmas' }]);
  });
});

describe('the first page of what there is in the shop (K182, K441)', () => {
  const tools = (pins: string[], last: string[]) => ({ pins, last, tried: [] });
  it('has something to click on the first day, then what you use, then only what you put there', () => {
    expect(frontPage(tools([], []))).toEqual([...FIRST]);
    expect(frontPage(tools([], ['cat', 'notes']))).toEqual(['cat', 'notes', 'order', 'today', 'purse', 'picture']);
    expect(frontPage(tools(['sudoku'], ['cat']))).toEqual(['sudoku', 'cat']);
  });
});

it('remembers which version a shop was first opened with, so a newcomer is not told what is new (K315)', () => {
  const came = changeDesk(emptyDesk(), { do: 'readNews', of: '2.1', first: true }, '2026-12-27', 0)!;
  expect([came.news, came.since]).toEqual(['2.1', '2.1']);
  expect(readDesk(JSON.parse(JSON.stringify(came))).since).toBe('2.1');
  expect(changeDesk(emptyDesk(), { do: 'readNews', of: '2.1' }, '2026-12-27', 0)!.since).toBeUndefined();
});
