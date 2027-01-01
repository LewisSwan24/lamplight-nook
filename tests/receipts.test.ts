import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { fromBooking, nextNo, readReceipt, soldIn, sumOf, toPay, unpaid, type Receipt } from '../app/shared/receipts';

const D = '2026-12-29';
const r = (more: Partial<Receipt> = {}): Receipt => ({ id: 'r1', no: '20261229-01', day: D, to: '王姐', lines: [{ what: '曲奇', n: 2, unit: '盒', each: 2800 }], ...more });
describe('a line of what was sold', () => {
  it.each([
    ['曲奇 2 盒 28', { what: '曲奇', n: 2, unit: '盒', each: 2800 }],
    ['曲奇两盒，每盒28元', { what: '曲奇', n: 2, unit: '盒', each: 2800 }],
    ['曲奇两盒 每盒¥128', { what: '曲奇', n: 2, unit: '盒', each: 12800 }],
    ['曲奇 2 盒 共 56', { what: '曲奇', n: 2, unit: '盒', each: 2800 }],
    ['生日蛋糕 168.5', { what: '生日蛋糕', n: 1, each: 16850 }],
    ['运费 ¥12', { what: '运费', n: 1, each: 1200 }],
    ['沙发 1 张 ¥1,280', { what: '沙发', n: 1, unit: '张', each: 128000 }],
    ['2 cakes @ 15.50', { what: 'cakes', n: 2, each: 1550 }],
    ['Delivery $8', { what: 'Delivery', n: 1, each: 800 }],
    ['3 cups total 10', { what: '3 cups', n: 1, each: 1000 }],
    // A year or a month in the name is no number of things.
    ['2026年12月工时 2.5 小时 120', { what: '2026年12月工时', n: 2.5, unit: '小时', each: 12000 }],
    ['Work in December 2026 2.5 hours 120', { what: 'Work in December 2026', n: 2.5, unit: 'hours', each: 12000 }],
    ['12月房租 1500', { what: '12月房租', n: 1, each: 150000 }],
    ['2027年历 3 本 25', { what: '2027年历', n: 3, unit: '本', each: 2500 }],
    ['月饼 3 盒 88', { what: '月饼', n: 3, unit: '盒', each: 8800 }],
    ['2000 flyers 0.1', { what: 'flyers', n: 2000, each: 10 }],
  ])('%s', (said, sold) => { expect(soldIn(said)).toEqual(sold); });
  it('without a price, or with nothing but one, is none', () => { for (const s of ['曲奇', '28', '', '曲奇两盒']) expect(soldIn(s), s).toBeNull(); });
});
describe('adding up', () => {
  it('to the hundredth, what is taken off and what was paid', () => {
    expect(sumOf({ lines: [{ what: 'a', n: 3, each: 10 }, { what: 'b', n: 0.1, each: 20 }] })).toBe(32);
    expect([sumOf(r({ off: 600 })), toPay(r({ off: 600, paid: 2000 })), toPay(r({ paid: 9999 })), sumOf(r({ off: 99999 }))]).toEqual([5000, 3000, 0, 0]);
  });
  it('the numbers of a day run on, whatever was thrown away between', () => {
    expect(nextNo([], D)).toBe('20261229-01');
    expect(nextNo([r(), r({ no: '20261229-09' }), r({ no: '20261228-30' }), r({ no: 'A7' })], D)).toBe('20261229-10');
  });
  it('out of an order: one thing at its price for one, several for the whole', () => {
    const b = { id: 'b1', who: '王姐', what: '曲奇 2 盒', day: D, sum: 5600, paid: 1000 };
    expect(fromBooking(b, D)).toEqual({ day: D, to: '王姐', lines: [{ what: '曲奇', n: 2, unit: '盒', each: 2800 }], paid: 1000 });
    expect(fromBooking({ ...b, what: '蛋糕 1 个、曲奇 2 盒', came: D }, D)).toEqual({ day: D, to: '王姐', lines: [{ what: '蛋糕 1 个、曲奇 2 盒', n: 1, each: 5600 }], paid: 5600 });
    expect(fromBooking({ ...b, sum: undefined }, D)).toBeNull();
    // Nothing paid yet is something to say.
    expect(fromBooking({ ...b, paid: undefined }, D)).toMatchObject({ paid: 0 });
  });
});
describe('who still owes', () => {
  const list = [r({ id: 'r1', day: '2026-12-20', to: '王总', paid: 0 }), r({ id: 'r2', day: '2026-12-01', to: '李姐', paid: 2000 }), r({ id: 'r3', paid: 5600 }), r({ id: 'r4' }), r({ id: 'r5', quote: true, paid: 0 })];
  it('the oldest first; one with nothing said of paying, and a quote, owe nothing', () => {
    expect(unpaid(list).map((x) => x.id)).toEqual(['r2', 'r1']);
    expect(readReceipt({ ...r(), paid: 0 })).toMatchObject({ paid: 0 });
  });
  it('and when they pay it is paid once, in the accounts if wanted', () => {
    const desk = { ...emptyDesk(), receipts: { ...emptyDesk().receipts, list } };
    const done = changeDesk(desk, { do: 'settleReceipt', id: 'r2', purse: true }, D, 9)!;
    expect(unpaid(done.receipts.list).map((x) => x.id)).toEqual(['r1']);
    expect(done.purse.map((l) => [l.kind, l.sum, l.note?.startsWith('李姐')])).toEqual([['income', 3600, true]]);
    expect(changeDesk(done, { do: 'settleReceipt', id: 'r2', purse: true }, D, 9)).toBeNull();
    expect(changeDesk(desk, { do: 'settleReceipt', id: 'r1' }, D, 9)!.purse).toEqual([]);
    expect(changeDesk(desk, { do: 'settleReceipt', id: 'r5' }, D, 9)).toBeNull();
  });
});
it('kept on the desk, made again in its place, and read back from a file', () => {
  const { id: _, ...rest } = r();
  const one = changeDesk(emptyDesk(), { do: 'keepReceipt', receipt: rest }, D, 5)!;
  expect(one.receipts.list).toEqual([{ ...rest, id: 'r5' }]);
  const two = changeDesk(one, { do: 'keepReceipt', receipt: { ...rest, to: '李姐' }, id: 'r5' }, D, 6)!;
  expect(two.receipts.list.map((x) => [x.id, x.to])).toEqual([['r5', '李姐']]);
  const three = changeDesk(two, { do: 'keepGiver', giver: { name: '巷口面包', tel: '', note: '' } }, D, 7)!;
  expect(readDesk(JSON.parse(JSON.stringify(three))).receipts).toEqual(three.receipts);
  expect(changeDesk(three, { do: 'dropReceipt', id: 'r5' }, D, 8)!.receipts).toMatchObject({ list: [], giver: { name: '巷口面包' } });
  expect(readReceipt({ ...rest, lines: [{ what: '', n: 1, each: 1 }] })).toBeNull();
  const { receipts: __, ...old } = emptyDesk();
  expect(readDesk(old).receipts.list).toEqual([]);
});
