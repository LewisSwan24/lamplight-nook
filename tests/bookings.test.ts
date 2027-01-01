import { describe, expect, it } from 'vitest';
import { bookingIn, hadBefore, itemsIn, monthOf, owed, readBookings, stillOpen, toMake, type Booking } from '../app/shared/bookings';
import { changeDesk, emptyDesk, readDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { calendarFile } from '../app/shared/ics-out';
import { onDay } from '../app/shared/onday';

const NOW = new Date('2026-12-29T10:00:00');
const b = (n: number, more: Partial<Booking> = {}): Booking => ({ id: `b${n}`, who: '王姐', what: '蛋糕', day: '2027-01-02', ...more });

describe('what is said over the counter', () => {
  it.each([
    ['王姐 周六下午3点 生日蛋糕 1 个 288 定金 100', { who: '王姐', day: '2027-01-02', at: '15:00', what: '生日蛋糕 1 个', sum: 28800, paid: 10000 }],
    ['李老师订了曲奇两盒、蛋挞 12 个，1月5日来取，一共 96 元，付清了', { who: '李老师', day: '2027-01-05', what: '曲奇两盒、蛋挞 12 个', sum: 9600, paid: 9600 }],
    ['小陈，明天上午10:30，花束 1 束，13812345678', { who: '小陈', day: '2026-12-30', at: '10:30', what: '花束 1 束', note: '13812345678' }],
    ['王姐 明天下午3点 生日蛋糕 1 个 288 定金 100 13812345678', { who: '王姐', what: '生日蛋糕 1 个', sum: 28800, paid: 10000, note: '13812345678' }],
    ['小陈 明天 花束 1 束 88元 +86 13812345678', { who: '小陈', what: '花束 1 束', sum: 8800, note: '+86 13812345678' }],
    ['Mrs Lee, 2 birthday cakes, Saturday 3pm, $80, deposit 20', { who: 'Mrs Lee', day: '2027-01-02', at: '15:00', what: '2 birthday cakes', sum: 8000, paid: 2000 }],
    ['Tom ordered 24 cookies and 1 pie for tomorrow, paid in full, $60', { who: 'Tom', day: '2026-12-30', sum: 6000, paid: 6000 }],
    ['王姐，周六下午三点半，生日蛋糕 1 个，曲奇 2 盒，288，定金100', { who: '王姐', day: '2027-01-02', at: '15:30', what: '生日蛋糕 1 个、曲奇 2 盒', sum: 28800, paid: 10000 }],
    ['刘先生 1/6 蛋糕一个 写“生日快乐” 168元 已付50', { who: '刘先生', day: '2027-01-06', what: '蛋糕一个 写“生日快乐”', sum: 16800, paid: 5000 }],
    ['Anna, 3 loaves, Jan 4 at 9am, $18.50', { who: 'Anna', what: '3 loaves', day: '2027-01-04', at: '09:00', sum: 1850 }],
    ['王姐', { who: '王姐' }],
  ])('%s', (line, want) => { expect(bookingIn(line, NOW)).toMatchObject(want); });
  it('and what is not said is not made up', () => {
    expect(bookingIn('王姐 蛋糕 1 个', NOW)).toEqual({ who: '王姐', what: '蛋糕 1 个' });
    expect(bookingIn('', NOW)).toEqual({});
  });
});
describe('the book', () => {
  it('knows what has to be ready, the same thing counted together', () => {
    expect(itemsIn('生日蛋糕 1 个、曲奇两盒')).toEqual([{ name: '生日蛋糕', n: 1, unit: '个' }, { name: '曲奇', n: 2, unit: '盒' }]);
    expect(itemsIn('2027年历 3 本、12月的花束')).toEqual([{ name: '2027年历', n: 3, unit: '本' }, { name: '12月的花束', n: 1, unit: '' }]);
    expect(toMake([b(1, { what: '曲奇 2 盒、蛋糕 1 个' }), b(2, { what: '曲奇 3 盒' }), b(3, { what: '贺卡' })])).toEqual([{ name: '曲奇', n: 5, unit: '盒' }, { name: '蛋糕', n: 1, unit: '个' }, { name: '贺卡', n: 1, unit: '' }]);
    expect(toMake([b(1, { what: '1 cake' }), b(2, { what: '2 cakes and 6 cookies' })])).toEqual([{ name: 'cakes', n: 3, unit: '' }, { name: 'cookies', n: 6, unit: '' }]);
  });
  it('and what is still to pay, by the hour they come', () => {
    expect([owed({ sum: 28800, paid: 10000 }), owed({ sum: 100, paid: 200 }), owed({ paid: 100 })]).toEqual([18800, 0, null]);
    expect(stillOpen([b(1, { at: '15:00' }), b(2), b(3, { at: '09:00' }), b(4, { day: '2027-01-01' }), b(5, { came: '2026-12-28' })]).map((x) => x.id)).toEqual(['b4', 'b3', 'b1', 'b2']);
  });
  it('reads what an older or a damaged file has, and lets go of the oldest that were handed over, never of one still open', () => {
    expect(readBookings([b(1), { id: 'x', who: 'a', what: 'b', day: '2027-01-01' }, { ...b(2), day: '2027-13-01' }, { ...b(3), sum: -5, paid: 1.5, at: '25:00' }, null])).toEqual([b(1), b(3)]);
    const many = [...Array.from({ length: 499 }, (_, i) => b(i + 1)), b(900, { came: '2026-01-01' }), b(901, { came: '2026-12-01' })];
    const kept = readBookings(many);
    expect(kept).toHaveLength(500);
    expect(kept.some((x) => x.id === 'b900')).toBe(false);
  });
});
describe('someone who comes again', () => {
  const all = [b(1, { day: '2026-11-01', came: '2026-11-01', what: '曲奇 1 盒' }), b(2, { day: '2026-12-20', what: '蛋糕 1 个', sum: 16800, paid: 16800, came: '2026-12-20', note: '138' }), b(3, { who: '李姐' }), b(4, { who: 'Mrs Lee', day: '2026-12-01' })];
  it('is known by name, with how often and what it was the last time', () => {
    expect(hadBefore(all, ' 王姐 ')).toEqual({ times: 2, last: all[1] });
    expect(hadBefore(all, 'mrs lee')?.last.id).toBe('b4');
    // Not the one that is being changed, and nobody for a name begun.
    expect(hadBefore(all, '李姐', 'b3')).toBeNull();
    expect([hadBefore(all, '王'), hadBefore(all, '')]).toEqual([null, null]);
  });
});
describe('on the desk', () => {
  const at = new Date('2026-12-29T10:00:00');
  const after = (desk: Desk, ...all: DeskChange[]) => all.reduce((d, c) => changeDesk(d, c, '2026-12-29', at.getTime())!, desk);
  const want = { who: '王姐', what: '蛋糕 1 个', day: '2027-01-02', at: '15:00', sum: 28800, paid: 10000 };
  it('money goes into the accounts as it comes in, each part once', () => {
    const one = after(emptyDesk(), { do: 'keepBooking', booking: want, purse: true });
    const id = one.bookings[0].id;
    expect(one.purse.map((l) => [l.kind, l.sum, l.note])).toEqual([['income', 10000, '王姐 蛋糕 1 个']]);
    const more = after(one, { do: 'keepBooking', id, booking: { ...want, paid: 15000 }, purse: true }, { do: 'cameBooking', id, purse: true });
    expect(more.purse.map((l) => l.sum)).toEqual([10000, 5000, 13800]);
    expect(more.bookings).toEqual([{ id, ...want, paid: 28800, came: '2026-12-29' }]);
    // It is handed over only once.
    expect(changeDesk(more, { do: 'cameBooking', id, purse: true }, '2026-12-29', at.getTime())).toBeNull();
    expect(after(emptyDesk(), { do: 'keepBooking', booking: want }).purse).toEqual([]);
  });
  it('one stands on its day in the calendar until it has been picked up, and in the calendar file', () => {
    const desk = after(emptyDesk(), { do: 'keepBooking', booking: want });
    expect(onDay(desk, '2027-01-02', '2026-12-29', new Map())).toEqual([{ kind: 'booking', text: '15:00 王姐 \u00B7 蛋糕 1 个' }]);
    expect(onDay(after(desk, { do: 'cameBooking', id: desk.bookings[0].id }), '2027-01-02', '2026-12-29', new Map())).toEqual([]);
    const ics = calendarFile({ notes: [], counts: [], schedules: [] }, 'x', at, { people: [], bills: [], projects: [], weekly: [], born: '', plan: {}, bookings: desk.bookings } as never);
    expect(ics.text).toContain('DTSTART:20270102T150000');
  });
  it('an old desk without the book opens with an empty one', () => {
    const { bookings: _, ...old } = emptyDesk();
    expect(readDesk(old).bookings).toEqual([]);
  });
});

it('a month of what was picked up: how many, how much, and what sold most', () => {
  const all = [b(1, { what: '曲奇 2 盒、蛋糕 1 个', sum: 9000, came: '2026-12-03' }), b(2, { what: '曲奇 3 盒', sum: 6000, came: '2026-12-20' }), b(3, { what: '蛋挞 12 个', came: '2026-12-21' }), b(4, { what: '曲奇 9 盒', sum: 100, came: '2026-11-30' }), b(5, { what: '曲奇 9 盒', sum: 100 })];
  expect(monthOf(all, '2026-12')).toEqual({ n: 3, sum: 15000, most: [{ name: '蛋挞', n: 12, unit: '个' }, { name: '曲奇', n: 5, unit: '盒' }, { name: '蛋糕', n: 1, unit: '个' }] });
  expect(monthOf(all, '2027-01')).toBeNull();
});
