import { describe, expect, it } from 'vitest';
import { asksOf, bookOf, closingWords, diffOf, guessDays, linesOf, rangesOf, stillAsked, type Papers } from '../app/shared/closing';
import { changeDesk, emptyDesk, readDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { readCopied } from '../app/shared/copied';
import type { PurseKind } from '../app/shared/purse';

const M = '2026-12';
const TODAY = '2027-01-02';
let clock = 1_800_000_000_000;
const put = (desk: Desk, ...changes: DeskChange[]): Desk => changes.reduce((d, c) => { const next = changeDesk(d, c, TODAY, (clock += 1000)); if (!next) throw new Error(`refused: ${JSON.stringify(c)}`); return next; }, desk);
const line = (day: string, sum: number, kind = 'income', note = ''): DeskChange => ({ do: 'keepLine', line: { day: `${M}-${day}`, sum, kind, note } } as DeskChange);
const days = (n: number, skip: number[] = []) => Array.from({ length: n }, (_, i) => i + 1).filter((d) => !skip.includes(d)).map((d) => String(d).padStart(2, '0'));
const none: Papers = [];
const keys = (desk: Desk, papers = none, today = TODAY) => asksOf(desk, M, today, papers).map((a) => a.key);

describe('closing a month: what is missing', () => {
  it('a day without takings is asked about once the shop is seen to be open on that day of the week', () => {
    // Open every day but Mondays (7, 14, 21, 28), and the 16th has nothing.
    const desk = put(emptyDesk(), ...days(31, [7, 14, 21, 28, 16]).map((d) => line(d, 10_000)));
    expect(guessDays(desk, M, TODAY)).toEqual([2, 3, 4, 5, 6, 7]);
    expect(keys(desk)).toEqual([`day:${M}-16`]);
    expect(keys(put(desk, line('16', 9_000)))).toEqual([]);
    // Money that came back is no takings.
    expect(keys(put(desk, line('16', 9_000, 'refund', 'tape')))).toEqual([`day:${M}-16`]);
  });
  it('somebody who is paid now and then has no such days, unless they say so', () => {
    const desk = put(emptyDesk(), line('03', 50_000), line('20', 70_000));
    expect(keys(desk)).toEqual([]);
    const set = put(desk, { do: 'closingDays', days: [7] });
    expect(keys(set)).toEqual(['06', '13', '27'].map((d) => `day:${M}-${d}`));
    expect(keys(put(set, { do: 'closingDays', days: [] }))).toEqual([]);
  });
  it('days to come are not missing', () => {
    const desk = put(emptyDesk(), { do: 'closingDays', days: [1, 2, 3, 4, 5, 6, 7] });
    expect(asksOf(desk, M, `${M}-03`, none).map((a) => a.key)).toEqual(['01', '02', '03'].map((d) => `day:${M}-${d}`));
  });
  it('the same line twice, and a line nobody could tell the meaning of', () => {
    const desk = put(emptyDesk(), line('03', 3_500, 'food', 'flour'), line('03', 3_500, 'food', 'flour'), line('04', 800, 'other'), line('05', 800, 'food'));
    const asks = asksOf(desk, M, TODAY, none);
    expect(asks.map((a) => a.kind)).toEqual(['twice', 'noWords']);
    expect(asks[0].id).toBe(desk.purse[1].id);
    expect(keys(put(desk, { do: 'dropLine', id: asks[0].id! }))).toHaveLength(1);
  });

  const sheet = readCopied(JSON.stringify({ rows: [
    { book: 'purse', day: `${M}-05`, sum: '128.00', kind: 'food', what: 'flour' },
    { book: 'purse', day: `${M}-06`, sum: '', kind: 'home', what: 'tape', unsure: 'creased' },
    { book: 'purse', day: '2026-11-30', sum: '9.00', kind: 'home', what: 'string' },
    { book: 'stock', name: 'flour', n: 4 },
  ] }))!;
  const papers: Papers = [{ work: 'c1766000000000', title: 'Receipts', date: `${M}-08`, rows: sheet.rows }];
  it('a receipt without an amount, copied off a photo and never put in, is asked about until it is', () => {
    const one = put(emptyDesk(), { do: 'copyIn', rows: [{ book: 'purse', is: sheet.rows[0].is, at: 'c1766000000000:0' }] });
    expect(one.purse[0]).toMatchObject({ sum: 12_800, from: 'c1766000000000:0' });
    const asks = asksOf(one, M, TODAY, papers);
    expect(asks).toMatchObject([{ key: 'row:c1766000000000:1', kind: 'notIn', day: `${M}-06`, what: 'tape' }]);
    // Put right by hand, with another sum and another day: it is known by where it came from.
    const two = put(one, { do: 'keepLine', line: { day: `${M}-07`, sum: 700, kind: 'home', note: 'tape', from: 'c1766000000000:1' } });
    expect(keys(two, papers)).toEqual([]);
    // And still is once the line has been changed in the accounts.
    expect(keys(put(two, { do: 'keepLine', id: two.purse[1].id, line: { day: `${M}-07`, sum: 750, kind: 'home', note: 'wide tape' } }), papers)).toEqual([]);
  });
  it('lines copied in before the shop kept where they came from are known by day and sum', () => {
    expect(keys(put(emptyDesk(), line('05', 12_800, 'food', 'flour')), papers)).toEqual(['row:c1766000000000:1']);
  });

  const sold = (to: string, day: string, more = {}) => ({ do: 'keepReceipt', receipt: { no: 'A1', day, to, lines: [{ what: 'logo', n: 1, each: 80_000 }], ...more } }) as DeskChange;
  it('an invoice not paid, and one of which nothing is said; a quote is neither', () => {
    const desk = put(emptyDesk(), sold('Lee', `${M}-10`, { paid: 30_000 }), sold('Wong', `${M}-11`), sold('Ng', `${M}-12`, { quote: true }), sold('Ho', '2026-11-12', { paid: 0 }));
    expect(asksOf(desk, M, TODAY, none).map((a) => [a.kind, a.who, a.sum])).toEqual([['owed', 'Lee', 50_000], ['unsaid', 'Wong', 80_000]]);
    const paid = put(desk, { do: 'settleReceipt', id: desk.receipts.list[0].id, purse: true, on: `${M}-28` });
    expect(paid.purse).toMatchObject([{ day: `${M}-28`, sum: 50_000, kind: 'income' }]);
  });
  it('one paid of which the accounts know nothing, but not in a shop that writes down the takings of a day', () => {
    const desk = put(emptyDesk(), sold('Lee', `${M}-10`, { paid: 80_000 }));
    expect(asksOf(desk, M, TODAY, none).map((a) => a.kind)).toEqual(['notBooked']);
    expect(keys(put(desk, line('12', 80_000)))).toEqual([]);
    expect(keys(put(desk, { do: 'closingDays', days: [1] }, ...['07', '14', '21', '28'].map((d) => line(d, 100))))).toEqual([]);
  });
  it('orders not fetched or without a price, a bill not ticked off, hours without a rate or not on an invoice, and the count', () => {
    const desk = put(emptyDesk(),
      { do: 'keepBooking', booking: { who: 'Ann', what: '1 cake', day: `${M}-20`, sum: 20_000 } },
      { do: 'keepBooking', booking: { who: 'Ben', what: '2 pies', day: `${M}-21`, came: `${M}-21` } },
      { do: 'keepDue', due: { text: 'Rent', day: `${M}-25`, sum: 90_000, every: 'month', before: 3 } },
      { do: 'addWork', work: { who: 'Lee', day: `${M}-02`, minutes: 120 } }, { do: 'addWork', work: { who: 'Ng', day: `${M}-03`, minutes: 60 } }, { do: 'workRate', who: 'Ng', rate: 10_000 },
      { do: 'keepStock', stock: { name: 'boxes', n: 40, unit: '', moves: [] } });
    expect(asksOf(desk, M, TODAY, none).map((a) => [a.at, a.kind, a.who ?? a.what ?? ''])).toEqual([['shelf', 'bill', 'Rent'], ['orderbook', 'order', 'Ann'], ['orderbook', 'noPrice', 'Ben'], ['timecards', 'noRate', 'Lee'], ['timecards', 'notBilled', 'Ng'], ['workbench', 'count', '']]);
    const billed = put(desk, { do: 'keepReceipt', receipt: { no: '', day: TODAY, to: 'Ng', lines: [{ what: 'Work in December', n: 1, each: 10_000 }], paid: 0 } });
    expect(asksOf(billed, M, TODAY, none).some((a) => a.kind === 'notBilled')).toBe(false);
    const came = put(desk, { do: 'cameBooking', id: desk.bookings[0].id, purse: true, on: `${M}-20` });
    expect(came.bookings[0]).toMatchObject({ came: `${M}-20` });
    expect(came.purse[0].day).toBe(`${M}-20`);
    expect(put(desk, { do: 'paidDue', id: desk.bills[0].id, purse: true, on: `${M}-25` }).purse[0].day).toBe(`${M}-25`);
  });
});

describe('closing a month: the answers', () => {
  const desk = put(emptyDesk(), { do: 'closingDays', days: [7] }, line('03', 50_000, 'income', 'Lee'), line('04', 2_000, 'health', 'chemist'), line('05', 3_000, 'food', 'flour'), line('05', 500, 'gift', 'card'));
  const all = keys(desk);
  it('left open on purpose with why, or said to be right, or asked again', () => {
    const one = put(desk, { do: 'closingSay', month: M, keys: [all[0]], as: 'open', why: ' waiting for the slip ' }, { do: 'closingSay', month: M, keys: [all[1]], as: 'fine' });
    expect(one.closing.months[M]).toMatchObject({ open: { [all[0]]: 'waiting for the slip' }, fine: [all[1]] });
    expect(stillAsked(one, M, TODAY, none).map((a) => a.key)).toEqual(all.slice(2));
    expect(stillAsked(put(one, { do: 'closingSay', month: M, keys: [all[0]], as: null }), M, TODAY, none).map((a) => a.key)).toEqual([all[0], ...all.slice(2)]);
  });
  it('what is spent at the doctor’s stays at home, and so does any line or kind one says', () => {
    expect(linesOf(desk, M).map((l) => [l.n, l.note])).toEqual([[1, 'Lee'], [2, 'flour'], [3, 'card']]);
    const less = put(desk, { do: 'closingWithout', kinds: ['gift'] }, { do: 'closingApart', month: M, id: desk.purse[2].id, goes: false });
    expect(linesOf(less, M).map((l) => l.note)).toEqual(['Lee', 'chemist']);
    expect(linesOf(put(less, { do: 'closingApart', month: M, id: desk.purse[2].id, goes: null }), M)).toHaveLength(3);
    // Kept back by itself, it stays at home whatever is said of its kind after.
    for (const kinds of [['gift', 'food'], ['food'], []] as PurseKind[][]) expect(linesOf(put(less, { do: 'closingWithout', kinds }), M).map((l) => l.note)).not.toContain('flour');
  });
  it('closed, it knows what it was closed with; changed after, it says what; opened again, the answers stay', () => {
    const said = put(desk, { do: 'closingSay', month: M, keys: all, as: 'fine' }, { do: 'closeMonth', month: M });
    expect(said.closing.months[M].closed).toBe(TODAY);
    expect(diffOf(said, M)).toEqual({ added: [], changed: [], gone: 0 });
    const on = put(said, line('09', 100, 'food', 'salt'), { do: 'keepLine', id: desk.purse[2].id, line: { day: `${M}-05`, sum: 3_100, kind: 'food', note: 'flour' } }, { do: 'dropLine', id: desk.purse[0].id });
    expect(diffOf(on, M)).toMatchObject({ added: [{ note: 'salt' }], changed: [{ note: 'flour' }], gone: 1 });
    const open = put(on, { do: 'openMonth', month: M });
    expect(open.closing.months[M].closed).toBeUndefined();
    expect(open.closing.months[M].fine).toEqual(all);
    expect(changeDesk(desk, { do: 'openMonth', month: M }, TODAY, 1)).toBeNull();
  });
  it('is kept with the save, and a save from before opens without it', () => {
    const said = put(desk, { do: 'closingSay', month: M, keys: all, as: 'open', why: 'x' }, { do: 'closeMonth', month: M });
    expect(readDesk(JSON.parse(JSON.stringify(said))).closing).toEqual(said.closing);
    const { closing: _, ...old } = emptyDesk();
    expect(readDesk(old).closing).toEqual({ without: ['health'], months: {} });
    expect(readDesk({ closing: { days: [9, 'x'], without: 3, months: { nonsense: {}, [M]: { open: [], fine: 'x', closed: 'yes' } } } }).closing).toEqual({ days: [], without: ['health'], months: {} });
  });
  it('says so in the first days of a month, but only to somebody who closes their months', () => {
    expect(closingWords(desk, TODAY)).toBeNull();
    const nov = put(desk, { do: 'closeMonth', month: '2026-11' });
    expect(closingWords(nov, TODAY)).toBe(M);
    expect(closingWords(nov, '2027-01-20')).toBeNull();
    expect(closingWords(put(nov, { do: 'closeMonth', month: M }), TODAY)).toBeNull();
  });
});

describe('closing a month: what is handed over', () => {
  const photo = readCopied(JSON.stringify({ rows: [{ book: 'purse', day: `${M}-05`, sum: '30.00', kind: 'food', what: 'flour' }, { book: 'purse', day: `${M}-06`, sum: '12.00', kind: 'health', what: 'plasters' }, { book: 'purse', day: `${M}-08`, sum: '8.00', kind: 'food', what: 'eggs' }] }))!.rows;
  const papers: Papers = [{ work: 'c1:x', title: 'x', date: `${M}-08`, rows: [] }, { work: 'c17', title: 'Receipts', date: `${M}-08`, rows: photo }];
  const at = (i: number): DeskChange => ({ do: 'copyIn', rows: [{ book: 'purse', is: photo[i].is, at: `c17:${i}` }] });
  const desk = put(emptyDesk(), { do: 'keepGiver', giver: { name: 'Lee & Co', tel: '', note: '' } }, line('03', 50_000, 'income', 'logo <b>'), at(0), line('07', 900, 'food', '=1+1'), at(2),
    { do: 'keepReceipt', receipt: { no: 'A1', day: `${M}-10`, to: 'Ann', lines: [{ what: 'logo', n: 2, each: 25_000 }], paid: 20_000 } },
    { do: 'keepStock', stock: { name: 'boxes', n: 40, unit: '', moves: [{ day: `${M}-20`, by: 10 }, { day: `${M}-22`, by: -4 }, { day: '2027-01-01', by: -6 }] } });
  const book = bookOf(desk, M, TODAY, papers);
  it('every sum on the summary is the sum of the lines it names', () => {
    expect(book.sums).toMatchObject({ in: 50_000, out: 4_700, left: 45_300 });
    expect(book.kinds).toEqual([{ kind: 'income', into: true, sum: 50_000, lines: [1] }, { kind: 'food', into: false, sum: 4_700, lines: [2, 3, 4] }]);
    for (const k of book.kinds) expect(k.lines.reduce((n, i) => n + book.lines[i - 1].sum, 0)).toBe(k.sum);
  });
  it('a photo goes by the lines that were copied from it', () => {
    const groceries = papers.map((p) => ({ ...p, rows: p.rows.map((r) => ({ ...r, is: { ...r.is, kind: 'food' } })) }));
    expect(bookOf(desk, M, TODAY, groceries).photos).toEqual([{ work: 'c17', date: `${M}-08`, lines: [2, 4], mixed: false, goes: true }]);
  });
  it('it stays at home when it shows something from the chemist, in the accounts or not', () => {
    expect(book.photos).toMatchObject([{ mixed: true, goes: false }]);
  });
  it('one that shows a line kept at home as well stays there too, until one says otherwise', () => {
    const mixed = put(desk, at(1));
    expect(bookOf(mixed, M, TODAY, papers).photos).toMatchObject([{ lines: [2, 4], mixed: true, goes: false }]);
    expect(bookOf(put(mixed, { do: 'closingApart', month: M, id: 'photo:c17', goes: true }), M, TODAY, papers).photos).toMatchObject([{ goes: true }]);
  });
  it('the stock is as it was on the last day, with what came and went in the month', () => {
    expect(book.stock).toEqual([{ name: 'boxes', unit: '', n: 46, came: 10, went: 4, sure: true }]);
  });
  it('an invoice left open stands there as owed', () => {
    expect(book.invoices).toMatchObject([{ no: 'A1', sum: 50_000, paid: 20_000, left: 30_000 }]);
    expect(book.owing).toMatchObject([{ who: 'Ann', sum: 30_000 }]);
  });
  it('writes line numbers as a person would', () => {
    expect(rangesOf([2, 3, 4, 9, 11, 12])).toEqual(['2-4', '9', '11', '12']);
    expect(rangesOf([])).toEqual([]);
  });
});

it('a folder made once more holds the kinds the month was closed with', () => {
  const day = `${M}-06`;
  const desk = put(emptyDesk(), { do: 'keepLine', line: { day, sum: 900, kind: 'gift', note: '' } }, { do: 'closeMonth', month: M }, { do: 'closingWithout', kinds: ['gift'] }, { do: 'closeMonth', month: M });
  expect(linesOf(desk, M)).toHaveLength(1);
  expect(Object.values(desk.closing.months[M].had!)).toEqual([-900]);
  expect(diffOf(desk, M)).toEqual({ added: [], changed: [], gone: 0 });
});
