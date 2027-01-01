import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { workIn } from '../app/shared/workin';
import { beyond, byWho, hoursOf, inMonth, paidFor, paidLow, readWorktime, workCsv, type Work, type Worktime } from '../app/shared/worktime';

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
describe('hours paid for beforehand', () => {
  const at = new Date(2026, 11, 29, 9, 0).getTime();
  const w = (n: number, who: string, day: string, minutes: number): Work => ({ id: `w${n}`, who, day, minutes });
  const paid = { 小明妈妈: [{ day: '2026-12-01', minutes: 600 }] };
  const t = (list: Work[], p: Worktime['paid'] = paid): Worktime => ({ list, rates: {}, paid: p });
  it('what is worked from that day on is taken off, for that one alone', () => {
    const one = t([w(1, '小明妈妈', '2026-11-30', 300), w(2, '小明妈妈', '2026-12-01', 90), w(3, '李姐', '2026-12-02', 500), w(4, '小明妈妈', '2026-12-08', 120)]);
    expect(paidFor(one)).toEqual([{ who: '小明妈妈', paid: 600, used: 210, left: 390 }]);
    expect(beyond(one, '小明妈妈')).toEqual(new Map([['w1', 300], ['w2', 0], ['w4', 0]]));
    expect(beyond(one, '李姐')).toBeNull();
  });
  it('only what goes beyond it is on the bill, in the month it does', () => {
    const one = t([w(1, '小明妈妈', '2026-12-10', 540), w(2, '小明妈妈', '2026-12-20', 120), w(3, '小明妈妈', '2027-01-04', 60)]);
    expect(paidFor(one)[0].left).toBe(-120);
    expect(byWho(inMonth(one.list, '2026-12'), { 小明妈妈: 10000 }, one)).toEqual([{ who: '小明妈妈', minutes: 660, bill: 60, sum: 10000 }]);
    expect(byWho(inMonth(one.list, '2027-01'), { 小明妈妈: 10000 }, one)).toEqual([{ who: '小明妈妈', minutes: 60, bill: 60, sum: 10000 }]);
  });
  it('is written down, added to, taken away and read again; an older save has none', () => {
    const one = changeDesk(emptyDesk(), { do: 'payHours', who: '小明妈妈', minutes: 600 }, D, at)!;
    const two = changeDesk(one, { do: 'payHours', who: '小明妈妈', minutes: 300 }, D, at)!;
    expect(readDesk(JSON.parse(JSON.stringify(two))).worktime.paid).toEqual({ 小明妈妈: [{ day: D, minutes: 600 }, { day: D, minutes: 300 }] });
    expect(changeDesk(two, { do: 'payHours', who: '小明妈妈', minutes: null }, D, at)!.worktime.paid).toBeUndefined();
    for (const minutes of [0, -60, NaN, 1e9]) expect(changeDesk(one, { do: 'payHours', who: '小明妈妈', minutes }, D, at)).toBeNull();
    expect(changeDesk(one, { do: 'payHours', who: ' ', minutes: 60 }, D, at)).toBeNull();
    expect(readWorktime({ list: [], rates: {} }).paid).toBeUndefined();
    expect(readWorktime({ list: [], rates: {}, paid: { A: 'x', B: [{ day: 'no', minutes: 5 }], C: [{ day: D, minutes: 60 }] } }).paid).toEqual({ C: [{ day: D, minutes: 60 }] });
    // The clock and a line written after leave it alone.
    const on = changeDesk(changeDesk(one, { do: 'beginWork', who: '小明妈妈' }, D, at)!, { do: 'endWork', keep: true }, D, at + 90 * 60_000)!;
    expect(paidFor(on.worktime)[0]).toMatchObject({ used: 90, left: 510 });
  });
  it('says so once there is not enough for another time like the last, and lets it be when it is long over', () => {
    const near = t([w(1, '小明妈妈', '2026-12-10', 420), w(2, '小明妈妈', '2026-12-28', 120)]);
    expect(paidLow(near, D)).toMatchObject({ who: '小明妈妈', left: 60 });
    expect(paidLow(t([w(1, '小明妈妈', '2026-12-28', 120)]), D)).toBeNull();
    expect(paidLow(near, '2027-02-01')).toBeNull();
    expect(paidLow(t([]), D)).toBeNull();
  });
});
