import { describe, expect, it } from 'vitest';
import { pickupsFor } from '../app/shared/pickups';
import type { Booking } from '../app/shared/bookings';

const D = '2026-12-30';
const money = (n: number) => `¥${n / 100}`;
const all: Booking[] = [
  { id: 'b1', who: '王姐', what: '蛋糕 1 个', day: D, at: '15:00', sum: 28800, paid: 10000, note: '13800000000' },
  { id: 'b2', who: '陈老师', what: '曲奇 2 盒', day: D, at: '09:30', sum: 6000, paid: 6000 },
  { id: 'b3', who: '小周', what: '面包 1 个', day: '2026-12-31', weekly: true },
  { id: 'b4', who: '老李', what: '月饼 1 盒', day: '2026-12-28', sum: 9900 },
  { id: 'b5', who: '以后的人', what: '面包 1 个', day: '2027-01-03' },
  { id: 'b6', who: '取过的人', what: '面包 1 个', day: D, came: D },
];
describe('who comes for what, on a phone', () => {
  it('has the ones not come for, today by the clock, and tomorrow; nobody else', () => {
    const g = pickupsFor(all, D, money);
    expect(g.map((x) => x.list.map((r) => r.id))).toEqual([['b4'], ['b2', 'b1'], ['b3']]);
    expect(JSON.stringify(g)).not.toMatch(/以后的人|取过的人/);
  });
  it('says what is still to pay where it is handed over', () => {
    const [late, today, next] = pickupsFor(all, D, money);
    expect(today.list[1]).toMatchObject({ name: '15:00 王姐 蛋糕 1 个', small: expect.stringMatching(/¥100.*¥188.*13800000000/), take: expect.stringContaining('¥188') });
    expect(today.list[0].take).not.toContain('¥');
    expect(late.list[0].take).toContain('¥99');
    expect(next.list[0].take).not.toContain('¥');
  });
  it('has the number to call and the words to send, where there is a number', () => {
    const row = (note?: string) => pickupsFor([{ ...all[0], note }], D, money)[0].list[0];
    expect(row('13800000000').tel).toBe('13800000000');
    expect(row('微信同号 138-0000-0000').tel ?? '').toMatch(/^(13800000000)?$/);
    expect(row('+61 412 345 678').tel).toMatch(/^\+61412345678$/);
    expect(row('13800000000').words).toMatch(/王姐/);
    expect(row('13800000000').words).toMatch(/蛋糕/);
    for (const none of [undefined, '少放糖', '2 层']) { expect(row(none).tel).toBeUndefined(); expect(row(none).words).toBeUndefined(); }
  });
  it('is empty with nothing to come for', () => expect(pickupsFor([], D, money)).toEqual([]));
});
