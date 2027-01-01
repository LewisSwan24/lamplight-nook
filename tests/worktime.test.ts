import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { workIn } from '../app/shared/workin';
import { byWho, hoursOf, inMonth, readWorktime, workCsv, type Work } from '../app/shared/worktime';

// A Tuesday.
const D = '2026-12-29';
describe('a line of work', () => {
  it.each([
    ['王总 改海报 2.5小时', { who: '王总', what: '改海报', day: D, minutes: 150 }],
    ['昨天 王总 改海报 两个半小时', { who: '王总', what: '改海报', day: '2026-12-28', minutes: 150 }],
    ['周五 李姐 录音 9:30-11:45', { who: '李姐', what: '录音', day: '2026-12-25', minutes: 135 }],
    ['周二 李姐 1小时20分钟', { who: '李姐', day: D, minutes: 80 }],
    ['12月20日，李姐，下午2点到4点', { who: '李姐', day: '2026-12-20', minutes: 120 }],
    ['Ann logo sketches 1.5 hours', { who: 'Ann', what: 'logo sketches', day: D, minutes: 90 }],
    ['Mon Ann 45 min', { who: 'Ann', day: '2026-12-28', minutes: 45 }],
    ['1/3 Ben call 1h', { who: 'Ben', what: 'call', day: '2026-01-03', minutes: 60 }],
  ])('%s', (said, work) => { expect(workIn(said, D)).toEqual(work); });
  it('without a time, or without a name, is none', () => { for (const s of ['王总 改海报', '2小时', '', '昨天']) expect(workIn(s, D), s).toBeNull(); });
});
describe('what it comes to', () => {
  const w = (n: number, who: string, day: string, minutes: number): Work => ({ id: `w${n}`, who, day, minutes });
  const all = [w(1, '王总', '2026-12-03', 100), w(2, '李姐', '2026-12-04', 200), w(3, '王总', '2026-12-05', 50), w(4, '王总', '2026-11-30', 600)];
  it('by month and by name, at the price of an hour; the hours on the bill times the price are the sum', () => {
    const [a, b] = byWho(inMonth(all, '2026-12'), { 王总: 12000 });
    expect([a, b]).toEqual([{ who: '李姐', minutes: 200, sum: null }, { who: '王总', minutes: 150, sum: 30000 }]);
    const odd = byWho([w(1, 'A', D, 100)], { A: 10000 })[0];
    expect(odd.sum).toBe(Math.round(hoursOf(100) * 10000));
  });
  it('a table in which no name is a formula', () => { expect(workCsv([w(1, '=1+1', D, 90)], ['a']).split('\r\n')[1]).toBe('"2026-12-29","\'=1+1","","1.5"'); });
});
describe('on the desk', () => {
  const at = new Date(2026, 11, 29, 9, 0).getTime();
  it('begun, still going after the shop was closed, and stopped', () => {
    const one = changeDesk(emptyDesk(), { do: 'beginWork', who: '王总', what: '改海报' }, D, at)!;
    expect(readDesk(JSON.parse(JSON.stringify(one))).worktime.going).toEqual({ who: '王总', what: '改海报', from: at });
    expect(changeDesk(one, { do: 'beginWork', who: '李姐' }, D, at + 1)).toBeNull();
    const over = changeDesk(one, { do: 'endWork', keep: true }, D, at + 95 * 60_000)!;
    expect(over.worktime).toMatchObject({ list: [{ who: '王总', what: '改海报', day: D, minutes: 95 }] });
    expect(over.worktime.going).toBeUndefined();
    expect(changeDesk(one, { do: 'endWork', keep: false }, D, at + 1)!.worktime.list).toEqual([]);
  });
  it('past midnight it is of the day it was begun', () => {
    const late = new Date(2026, 11, 29, 23, 0).getTime();
    const one = changeDesk(emptyDesk(), { do: 'beginWork', who: 'A' }, D, late)!;
    expect(changeDesk(one, { do: 'endWork', keep: true }, '2026-12-30', late + 2 * 3_600_000)!.worktime.list).toMatchObject([{ day: D, minutes: 120 }]);
  });
  it('the price of an hour is set and taken away, and a damaged file read', () => {
    const one = changeDesk(emptyDesk(), { do: 'workRate', who: '王总', rate: 12000 }, D, at)!;
    expect(one.worktime.rates).toEqual({ 王总: 12000 });
    expect(changeDesk(one, { do: 'workRate', who: '王总', rate: null }, D, at)!.worktime.rates).toEqual({});
    expect(readWorktime({ list: [{ id: 'w1', who: 'A', day: D, minutes: -3 }, null], going: { who: '' }, rates: { A: 'x' } })).toEqual({ list: [], rates: {} });
    const { worktime: _, ...old } = emptyDesk();
    expect(readDesk(old).worktime).toEqual({ list: [], rates: {} });
  });
});
