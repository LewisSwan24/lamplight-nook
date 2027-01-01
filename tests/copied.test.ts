import { describe, expect, it } from 'vitest';
import { BOOKS, BOXES, changesOf, copiedPage, hadAlready, lacking, pickName, boxName, readCopied, twice, type BookId, type Copied } from '../app/shared/copied';
import { changeDesk, emptyDesk, type Desk } from '../app/shared/desk';
import { LOCALES } from '../app/shared/i18n';
import { kindLike } from '../app/shared/kindlike';
import { shopOf, template } from '../app/shared/templates';
import { stepOf, takeBack } from '../app/shared/undo';

const [DAY, NOW] = ['2027-01-04', Date.parse('2027-01-04T10:00:00')];
/** One line for each of the books, as the staff are told to write it. */
const ROWS: Record<BookId, Record<string, unknown>> = {
  purse: { day: '2027-01-03', sum: 38.5, kind: 'food', what: '超市' },
  dues: { what: '电费', day: '2027-01-20', sum: '126.40', every: 'month' },
  homework: { who: '小红', subject: '语文', what: '背诵第3课', day: '2027-01-05' },
  notes: { what: '家长会', day: '2027-01-08', at: '18:30' },
  weekly: { days: [1, 3], at: '08:00', to: '08:45', what: '数学' },
  bookings: { who: '王姐', what: '面包 2 个', day: '2027-01-06', at: '9:00', sum: 36, paid: 10, note: '13800000000' },
  stock: { name: '曲奇', n: 12, unit: '盒' },
  buying: { what: '牛奶 2 盒' },
  recipes: { name: '番茄炒蛋', serves: 2, need: ['番茄 2 个', '鸡蛋 3 个'], how: '先炒蛋，\n再炒番茄。' },
  people: { name: '陈师傅', born: '03-09', note: '修水管 13800000000' },
  decks: { deck: '第三课', q: 'apple', a: '苹果' },
  marks: { class: '三年级二班', test: '期末', full: 100, who: '小明', got: 92 },
};
const sheet = (rows: unknown[], left: unknown[] = []) => readCopied(JSON.stringify({ rows, left }))!;
const one = (book: BookId, more: Record<string, unknown> = {}): Copied => sheet([{ book, ...ROWS[book], ...more }]).rows[0];
const put = (rows: Copied[], desk: Desk = emptyDesk()) => changeDesk(desk, { do: 'copyIn', rows }, DAY, NOW);

describe('what the staff copied', () => {
  it.each(BOOKS)('a line for %s is whole, goes in, and is known there afterwards', (book) => {
    const row = one(book);
    expect(lacking(row)).toEqual([]);
    expect(hadAlready(row, emptyDesk())).toBe(false);
    const desk = put([row])!;
    expect(desk).not.toBeNull();
    expect(hadAlready(row, desk)).toBe(true);
  });
  it('writes what the line says, and nothing besides', () => {
    const desk = put(BOOKS.map((b) => one(b)))!;
    expect(desk.purse.map(({ id: _, ...l }) => l)).toEqual([{ day: '2027-01-03', sum: 3850, kind: 'food', note: '超市' }]);
    expect(desk.bills[0]).toMatchObject({ text: '电费', day: '2027-01-20', sum: 12640, every: 'month' });
    expect(desk.homework[0]).toMatchObject({ who: '小红', subject: '语文', text: '背诵第3课', due: '2027-01-05' });
    expect(desk.notes[0]).toMatchObject({ text: '家长会', due: '2027-01-08', at: '18:30' });
    expect(desk.weekly.list[0]).toMatchObject({ days: [0, 2], at: '08:00', to: '08:45', text: '数学' });
    expect(desk.bookings[0]).toMatchObject({ who: '王姐', at: '09:00', sum: 3600, paid: 1000 });
    expect(desk.stock[0]).toMatchObject({ name: '曲奇', n: 12, unit: '盒' });
    expect(desk.recipes[0]).toMatchObject({ name: '番茄炒蛋', need: ['番茄 2 个', '鸡蛋 3 个'], serves: 2 });
    expect(desk.people[0]).toMatchObject({ name: '陈师傅', born: '03-09' });
    expect(desk.decks[0].cards[0]).toMatchObject({ q: 'apple', a: '苹果' });
    expect(desk.marks[0]).toMatchObject({ name: '三年级二班', full: 100, who: ['小明'], tests: [{ name: '期末', got: [92] }] });
  });
  it('goes back out in one step', () => {
    const before = put([one('stock', { name: '旧的' })])!;
    const change = { do: 'copyIn' as const, rows: BOOKS.map((b) => one(b)) };
    const after = changeDesk(before, change, DAY, NOW)!;
    const step = stepOf(before, after, change, NOW)!;
    expect(takeBack(after, { ...step, id: 1 })).toEqual(before);
  });
  it('is all or nothing: one line that cannot go in keeps the others out too', () => {
    expect(put([one('purse'), { ...one('dues'), is: { ...one('dues').is, day: '' } }])).toBeNull();
    expect(put([])).toBeNull();
  });
  it('leaves empty what cannot be read, and says which', () => {
    expect(lacking(one('purse', { day: '看不清', sum: '??' }))).toEqual(['day', 'sum']);
    expect(lacking(one('purse', { kind: 'bitcoin' }))).toEqual([]);
    expect(one('purse', { kind: 'bitcoin' }).is.kind).toBe('other');
    expect(lacking(one('weekly', { at: '10:00', to: '09:00' }))).toEqual(['at', 'to']);
    expect(lacking(one('marks', { got: null }))).toEqual([]);
    expect(put([one('marks', { got: null })])!.marks[0].tests[0].got).toEqual([null]);
  });
  it('knows a line that is there already, and the same receipt photographed twice', () => {
    const desk = put([one('purse'), one('stock')])!;
    expect(hadAlready(one('purse', { what: '别的写法' }), desk)).toBe(true);
    expect(hadAlready(one('purse', { kind: 'refund' }), desk)).toBe(false);
    // Another number on the shelf is a new count, and goes onto the same line.
    expect(hadAlready(one('stock', { n: 7 }), desk)).toBe(false);
    expect(put([one('stock', { n: 7 })], desk)!.stock.map((s) => s.n)).toEqual([7]);
    expect(twice([one('purse'), one('purse'), one('purse', { sum: 9 })])).toEqual([false, true, false]);
  });
  it('a whole class and a whole timetable go into one book each, beside what was there', () => {
    const got = put([one('marks'), one('marks', { who: '小刚', got: 80 }), one('marks', { test: '期中', got: 88 })])!;
    expect(got.marks).toHaveLength(1);
    expect(got.marks[0].who).toEqual(['小明', '小刚']);
    expect(got.marks[0].tests).toEqual([{ name: '期末', got: [92, 80] }, { name: '期中', got: [88, null] }]);
    const week = put([one('weekly', { what: '英语', at: '09:00', to: '09:45' })], put([one('weekly')])!)!;
    expect(week.weekly.list.map((f) => f.text)).toEqual(['数学', '英语']);
  });
  it('takes no identity card, bank card or key into a book', () => {
    const row = one('people', { note: '11010519491231002X 6222020200112233445 sk-abcdefghijklmnopqrstuv 13800000000' });
    expect(row.is.note).not.toMatch(/11010519491231002X|sk-abc/);
    expect(row.is.note).toContain('13800000000');
    expect(sheet([], ['身份证 11010519491231002X']).left[0]).not.toContain('11010519491231002X');
  });
  it('makes nothing of what is no list, and passes over a book there is not', () => {
    for (const bad of ['', 'hello', '[]', '{"rows":3}', 'null']) expect(readCopied(bad)).toBeNull();
    expect(readCopied('\uFEFF```json\n{"rows":[{"book":"buying","what":"鸡蛋"}]}\n```')!.rows).toHaveLength(1);
    expect(sheet([{ book: 'pills', what: '降压药' }, { book: 'purse', kind: 'food' }, null, 3, { book: 'buying', what: { x: 1 } }]).rows).toEqual([]);
  });
});

describe('the kind of work', () => {
  it('is done at the counting house and told every book and box by its name, and what to leave alone', () => {
    expect(shopOf('copyin')).toBe('countinghouse');
    for (const lang of ['zh-CN', 'en'] as const) {
      const files = LOCALES[lang].ui.files;
      const said = template('copyin').steps({ language: lang, files, sourceName: '', original: '', revised: '', today: DAY }).join('\n');
      for (const b of BOOKS) for (const box of BOXES[b]) expect(said, `${b} ${box.key}`).toMatch(new RegExp(`"${b}":[^\\n]*\\b${box.key}\\b`));
      for (const must of [DAY, files.copied, /medicine/, /bank card/, /Never make up/, /unsure/, /"left"/]) expect(said).toMatch(must);
    }
  });
  it('every book, box and choice has its words', () => {
    for (const b of BOOKS) for (const box of BOXES[b]) {
      expect(boxName(b, box.key), `${b} ${box.key}`).toBeTruthy();
      for (const v of box.of ?? []) expect(pickName(box.key, v), `${box.key} ${v}`).toBeTruthy();
    }
  });
  it('writes the list out to be read', () => {
    const page = copiedPage('小票', sheet([{ book: 'purse', ...ROWS.purse, unsure: '日期有折痕' }, { book: 'buying', what: 'a|b' }], ['一张看不清的']));
    expect(page).toContain('| 2027-01-03 | 38.50 |');
    expect(page).toContain('日期有折痕');
    expect(page).toContain('a\\|b');
    expect(page).toContain('- 一张看不清的');
  });
  it.each(['把这几张小票记进账本', '照片里的课程表抄进每周固定的时间', '把这张通知录进日历', 'put these receipts into my accounts', 'copy this timetable into my calendar'])('%s', (said) => expect(kindLike(said)).toBe('copyin'));
  it.each(['做一张课程表', '小票长什么样的海报', 'make a timetable', 'write a letter to my accountant'])('not %s', (said) => expect(kindLike(said)).not.toBe('copyin'));
});
