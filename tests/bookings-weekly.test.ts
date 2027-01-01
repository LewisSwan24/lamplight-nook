import { describe, expect, it } from 'vitest';
import { bookingIn, nextWeek, readBookings, stillOpen } from '../app/shared/bookings';
import { changeDesk, emptyDesk, readDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { meant } from '../app/shared/oneline';
import { onDay } from '../app/shared/onday';

const NOW = new Date('2026-12-29T10:00:00');
const after = (desk: Desk, today: string, ...all: DeskChange[]) => all.reduce((d, c) => changeDesk(d, c, today, NOW.getTime())!, desk);
const want = { who: '王姐', what: '面包 1 个', day: '2027-01-02', at: '09:00', sum: 1800, weekly: true as const };

describe('the same every week', () => {
  it.each([
    ['王姐 每周六上午9点 面包 1 个 18', { who: '王姐', what: '面包 1 个', day: '2027-01-02', at: '09:00', sum: 1800, weekly: true }],
    ['李老师，每星期三，牛奶 2 瓶', { who: '李老师', what: '牛奶 2 瓶', day: '2026-12-30', weekly: true }],
    ['Mrs Lee, 1 loaf, every Saturday 9am, $6', { who: 'Mrs Lee', what: '1 loaf', day: '2027-01-02', at: '09:00', sum: 600, weekly: true }],
  ])('%s', (line, said) => { expect(bookingIn(line, NOW)).toEqual(said); });
  it('is only what was said to be so', () => { expect(bookingIn('王姐 周六 每日坚果 1 袋', NOW)).toEqual({ who: '王姐', what: '每日坚果 1 袋', day: '2027-01-02' }); });

  it('picked up, the next one stands a week later, unpaid; the one before is over', () => {
    const one = after(emptyDesk(), '2026-12-29', { do: 'keepBooking', booking: { ...want, paid: 1800 } });
    const two = after(one, '2027-01-02', { do: 'cameBooking', id: one.bookings[0].id });
    expect(two.bookings).toHaveLength(2);
    expect(two.bookings[0]).toMatchObject({ came: '2027-01-02', paid: 1800 });
    expect(two.bookings[0].weekly).toBeUndefined();
    expect(stillOpen(two.bookings)).toEqual([{ id: two.bookings[1].id, ...want, day: '2027-01-09' }]);
    // One without it ends there.
    const once = after(emptyDesk(), '2026-12-29', { do: 'keepBooking', booking: { ...want, weekly: undefined } });
    expect(stillOpen(after(once, '2027-01-02', { do: 'cameBooking', id: once.bookings[0].id }).bookings)).toEqual([]);
  });
  it('early or late, it keeps its day of the week and is never in the past', () => {
    expect([nextWeek('2027-01-02', '2027-01-01'), nextWeek('2027-01-02', '2027-01-04'), nextWeek('2027-01-02', '2027-01-09'), nextWeek('2027-01-02', '2027-01-20')]).toEqual(['2027-01-09', '2027-01-09', '2027-01-09', '2027-01-23']);
  });
  it('a week can be left out, what was paid stays paid', () => {
    const one = after(emptyDesk(), '2026-12-29', { do: 'keepBooking', booking: { ...want, paid: 500 } });
    const id = one.bookings[0].id;
    expect(after(one, '2026-12-29', { do: 'skipBooking', id }).bookings).toEqual([{ id, ...want, paid: 500, day: '2027-01-09' }]);
    const once = after(emptyDesk(), '2026-12-29', { do: 'keepBooking', booking: { ...want, weekly: undefined } });
    expect(changeDesk(once, { do: 'skipBooking', id: once.bookings[0].id }, '2026-12-29', 1)).toBeNull();
  });
  it('the calendar has the later weeks too, not the ones before; a saved desk keeps it', () => {
    const desk = after(emptyDesk(), '2026-12-29', { do: 'keepBooking', booking: want });
    const has = (day: string) => onDay(desk, day, '2026-12-29', new Map()).length;
    expect([has('2027-01-02'), has('2027-01-16'), has('2027-01-15'), has('2026-12-26')]).toEqual([1, 1, 0, 0]);
    expect(readDesk(JSON.parse(JSON.stringify(desk))).bookings).toEqual(desk.bookings);
    expect(readBookings([{ id: 'b1', ...want, weekly: 'yes' }])[0].weekly).toBeUndefined();
  });
  it('one line written anywhere says that it is every week', () => {
    expect(meant('王姐每周六来取面包 1 个', emptyDesk(), '2026-12-29', NOW)[0]).toMatchObject({ to: 'booking', what: expect.stringContaining('01-02'), change: { booking: { who: '王姐', what: '面包 1 个', weekly: true } } });
  });
});
