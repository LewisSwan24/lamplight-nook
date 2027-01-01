import { describe, expect, it } from 'vitest';
import { notListed } from '../app/shared/buying';
import type { Booking } from '../app/shared/bookings';
import { changeDesk, emptyDesk, readDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { goesWith, isLow, lastsFor, moved, readStocks, shortFor, stockIn, toGet, type Stock } from '../app/shared/stock';

const s = (more: Partial<Stock> = {}): Stock => ({ id: 'k1', name: '曲奇', n: 10, unit: '盒', moves: [], ...more });
const DAY = '2026-12-29';
describe('what there is', () => {
  it.each([
    ['包装盒 40 个 少于 10 提醒', { name: '包装盒', n: 40, unit: '个', least: 10 }],
    ['曲奇三盒', { name: '曲奇', n: 3, unit: '盒' }],
    ['Gift boxes\t40\t10', { name: 'Gift boxes', n: 40, unit: '', least: 10 }],
    ['大米, 2, 袋, 1', { name: '大米', n: 2, unit: '袋', least: 1 }],
    ['40 gift boxes below 10', { name: 'gift boxes', n: 40, least: 10 }],
  ])('%s', (line, want) => { expect(stockIn(line)).toMatchObject(want); });
  it('and a line that does not say how many is none', () => { expect([stockIn('曲奇'), stockIn('')]).toEqual([null, null]); });
  it('goes up and down, never below nothing, one line a day each way', () => {
    const a = moved(moved(s(), -2, DAY), -3, DAY);
    expect(a).toMatchObject({ n: 5, moves: [{ day: DAY, by: -5 }] });
    expect(moved(a, -9, DAY)).toMatchObject({ n: 0, moves: [{ day: DAY, by: -10 }] });
    expect(moved(a, 20, DAY).moves).toHaveLength(2);
    expect(moved(s({ n: 0 }), -1, DAY)).toEqual(s({ n: 0 }));
  });
  it('is told when it runs low, how long it lasts, and how many to get', () => {
    expect([isLow(s({ least: 10 })), isLow(s({ least: 9 })), isLow(s())]).toEqual([true, false, false]);
    expect(lastsFor(s({ moves: [{ day: '2026-12-09', by: -10 }, { day: '2026-12-19', by: -10 }] }), DAY)).toBe(10);
    // One going, or three days, tells nothing yet.
    expect(lastsFor(s({ moves: [{ day: '2026-12-09', by: -10 }] }), DAY)).toBeNull();
    expect(lastsFor(s({ moves: [{ day: '2026-12-27', by: -5 }, { day: '2026-12-28', by: -5 }] }), DAY)).toBeNull();
    expect([toGet(s({ n: 3, least: 10 })), toGet(s({ n: 3, least: 10, pack: 12 })), toGet(s({ n: 0 }))]).toEqual([17, 24, 1]);
  });
  it('is held against what is booked', () => {
    const open = [{ what: '曲奇 8 盒、蛋糕 1 个' }, { what: '曲奇 5 盒' }].map((x, i): Booking => ({ id: `b${i}`, who: 'a', day: DAY, ...x }));
    expect(shortFor([s()], open)).toEqual([{ name: '曲奇', unit: '盒', short: 3 }]);
    expect(goesWith([s()], '曲奇 8 盒、蛋糕 1 个')).toEqual([{ id: 'k1', by: -8 }]);
    // Three boxes are not three pieces.
    expect(goesWith([s()], '曲奇 3 块')).toEqual([]);
  });
  it('is read back from a file, the damaged left out', () => {
    expect(readStocks([s(), s({ id: 'x' as never }), s({ id: 'k2', n: -1 }), { id: 'k3', name: 'a', n: 1 }])).toEqual([s(), { id: 'k3', name: 'a', n: 1, unit: '', moves: [] }]);
    const { stock: _, ...old } = emptyDesk();
    expect(readDesk(old).stock).toEqual([]);
  });
});
describe('on the desk', () => {
  const after = (desk: Desk, ...all: DeskChange[]) => all.reduce((d, c, i) => changeDesk(d, c, DAY, 1000 + i)!, desk);
  it('the same thing written again is counted anew, and what leaves with a booking comes off', () => {
    const one = after(emptyDesk(), { do: 'keepStock', stock: { name: '曲奇', n: 10, unit: '盒', moves: [] } });
    expect(changeDesk(one, { do: 'keepStock', stock: { name: '曲奇', n: 4, unit: '盒', moves: [] } }, DAY, 5000)!.stock).toMatchObject([{ n: 4, moves: [{ day: DAY, by: -6 }] }]);
    const booked = after(one, { do: 'keepBooking', booking: { who: '王姐', what: '曲奇 2 盒', day: DAY } });
    expect(after(booked, { do: 'cameBooking', id: booked.bookings[0].id, stock: true }).stock[0].n).toBe(8);
    expect(after(booked, { do: 'cameBooking', id: booked.bookings[0].id }).stock[0].n).toBe(10);
  });
  it('what runs low goes on the list to buy once', () => {
    const low = after(emptyDesk(), { do: 'keepStock', stock: { name: '曲奇', n: 1, unit: '盒', least: 3, moves: [] } });
    const bought = after(low, { do: 'buyStock', ids: [low.stock[0].id] });
    expect(bought.buying.list.map((x) => x.text)).toEqual(['曲奇 5 盒']);
    expect(changeDesk(bought, { do: 'buyStock', ids: [low.stock[0].id] }, DAY, 9000)).toBeNull();
  });
});

it('what is short goes on the list once, however often it is asked for', () => {
  const buying = changeDesk(emptyDesk(), { do: 'addBuy', texts: ['曲奇 3 盒'] }, DAY, 5)!.buying;
  expect(notListed(buying, ['曲奇 3 盒', '包装盒 2 个'])).toEqual(['包装盒 2 个']);
  // Bought already, it may be asked for again.
  expect(notListed({ ...buying, list: buying.list.map((t) => ({ ...t, got: true as const })) }, ['曲奇 3 盒'])).toEqual(['曲奇 3 盒']);
});
