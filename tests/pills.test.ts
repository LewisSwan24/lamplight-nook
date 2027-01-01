import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { daysLeft, ofDay, pillsRinging, readPills, record, runsOut, take, untake, type Pill } from '../app/shared/pills';

const D = '2026-12-29';
const p = (more: Partial<Pill> = {}): Pill => ({ id: 'q1', name: '降压药', at: ['08:00', '20:00'], each: 1, taken: [], ...more });
describe('what the label says', () => {
  it('the same one is ticked once, with the hour it really was, and can be taken back', () => {
    const one = take(p({ left: 10, each: 2 }), D, '08:00', '08:25')!;
    expect(one).toMatchObject({ left: 8, taken: [{ day: D, at: '08:00', when: '08:25' }] });
    expect(take(one, D, '08:00', '09:00')).toBeNull();
    expect(take(one, D, '12:00', '12:00')).toBeNull();
    expect(untake(one, D, '08:00')).toEqual(p({ left: 10, each: 2 }));
    expect(untake(p(), D, '08:00')).toBeNull();
  });
  it('a day by the hour, up to the last day of each', () => {
    const all = [p(), p({ id: 'q2', name: '维生素', at: ['12:00'], until: '2026-12-28' }), p({ id: 'q3', name: '钙片', at: ['12:00'], until: D })];
    expect(ofDay(all, D).map((x) => [x.pill.name, x.at])).toEqual([['降压药', '08:00'], ['钙片', '12:00'], ['降压药', '20:00']]);
  });
  it('how long it lasts, told only when there is not enough for as long as it goes on', () => {
    expect([daysLeft(p({ left: 13 })), daysLeft(p({ left: 13, each: 2 })), daysLeft(p())]).toEqual([6, 3, null]);
    expect([runsOut(p({ left: 13 }), D), runsOut(p({ left: 14 }), D), runsOut(p(), D)]).toEqual([true, false, false]);
    // Three days to go, and enough for three.
    expect(runsOut(p({ left: 6, until: '2026-12-31' }), D)).toBe(false);
    expect(runsOut(p({ left: 5, until: '2026-12-31' }), D)).toBe(true);
    expect(runsOut(p({ left: 0, until: '2026-12-28' }), D)).toBe(false);
    // Half a tablet twice a day.
    expect(daysLeft(p({ left: 3, each: 0.5 }))).toBe(3);
  });
  it('is called at its hour unless it has been taken already', () => {
    const [from, to] = [new Date(`${D}T07:59:30`).getTime(), new Date(`${D}T08:00:00`).getTime()];
    expect(pillsRinging([p()], from, to, D).map((x) => x.at)).toEqual(['08:00']);
    expect(pillsRinging([take(p(), D, '08:00', '07:40')!], from, to, D)).toEqual([]);
  });
  it('the days as they went', () => {
    const b = take(take(p(), '2026-12-28', '08:00', '08:05')!, D, '20:00', '21:10')!;
    expect(record(b, D, 14)).toEqual(['2026-12-28  08:05  \u2013', '2026-12-29  \u2013  21:10']);
  });
  it('is read back from a file, the damaged left out', () => {
    expect(readPills([p(), p({ id: 'x' as never }), p({ id: 'q2', at: ['25:00'] }), { ...p({ id: 'q3' }), each: -1, left: 'x', taken: [{ day: D, at: '08:00' }] }])).toEqual([p(), p({ id: 'q3' })]);
    const { pills: _, ...old } = emptyDesk();
    expect(readDesk(old).pills).toEqual([]);
  });
});
it('on the desk it is changed without losing what was taken', () => {
  const { id: _, ...rest } = p({ left: 10 });
  const one = changeDesk(emptyDesk(), { do: 'keepPill', pill: rest }, D, 5)!;
  const two = changeDesk(one, { do: 'takePill', id: 'q5', at: '08:00', when: '08:10' }, D, 6)!;
  expect(two.pills[0].left).toBe(9);
  expect(changeDesk(two, { do: 'takePill', id: 'q5', at: '08:00', when: '08:11' }, D, 7)).toBeNull();
  const three = changeDesk(two, { do: 'keepPill', id: 'q5', pill: { ...rest, dose: '饭后', left: 30 } }, D, 8)!;
  expect(three.pills[0]).toMatchObject({ dose: '饭后', left: 30, taken: [{ at: '08:00', when: '08:10' }] });
  expect(changeDesk(three, { do: 'untakePill', id: 'q5', at: '08:00' }, D, 9)!.pills[0].taken).toEqual([]);
});
