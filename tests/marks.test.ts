import { describe, expect, it } from 'vitest';
import { changed, markCsv, markRows, marksIn, readMarkBooks, summed, withMarks, type MarkBook } from '../app/shared/marks';
import { markLines, mixed } from '../app/shared/marks';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';

const book = (more: Partial<MarkBook> = {}): MarkBook => ({ id: 'm1', name: '三班', full: 100, who: ['小明', '小红', '小刚'], tests: [{ name: '期中', got: [90, 72, null] }, { name: '期末', got: [78, 74, 60] }], ...more });
describe('marks pasted in', () => {
  it('a table with its head, the number of each and the total left out', () => {
    expect(marksIn('学号\t姓名\t语文\t数学\t总分\n1\t小明\t92\t88\t180\n2\t小红\t缺考\t95\t95\n平均分\t\t92\t91.5\t', '小测')).toEqual({ who: ['小明', '小红'], tests: [{ name: '语文', got: [92, null] }, { name: '数学', got: [88, 95] }] });
  });
  it('a name and a mark a line, with no head', () => {
    expect(marksIn('小明 92\n小红 缺\n小刚 77.5', '听写')).toEqual({ who: ['小明', '小红', '小刚'], tests: [{ name: '听写', got: [92, null, 77.5] }] });
    expect(marksIn('Ann Lee, 18\nBen, absent', 'Quiz')).toEqual({ who: ['Ann Lee', 'Ben'], tests: [{ name: 'Quiz', got: [18, null] }] });
  });
  it('and no table is none', () => { expect([marksIn('', 'x'), marksIn('今天天气很好', 'x'), marksIn('小明\n小红', 'x')]).toEqual([null, null, null]); });
});
describe('the book', () => {
  it('takes in the next test by name, whatever order it comes in', () => {
    const b = withMarks(book(), { who: ['小刚', '小丽', '小明'], tests: [{ name: '月考', got: [66, 88, 91] }, { name: '期末', got: [61, 70, 79] }] });
    expect(b.who).toEqual(['小明', '小红', '小刚', '小丽']);
    expect(b.tests).toEqual([{ name: '期中', got: [90, 72, null, null] }, { name: '期末', got: [79, 74, 61, 70] }, { name: '月考', got: [91, null, 66, 88] }]);
  });
  it('sums up one test', () => {
    expect(summed(book(), book().tests[0])).toEqual({ there: 2, mean: 81, middle: 81, most: 90, least: 72, away: ['小刚'], bands: [{ from: 90, to: 100, n: 1 }, { from: 80, to: 90, n: 0 }, { from: 70, to: 80, n: 1 }, { from: 60, to: 70, n: 0 }, { from: 0, to: 60, n: 0 }] });
    expect(summed(book(), { name: 'x', got: [null, null, null] })).toBeNull();
    // Every mark is in one band, the full one and one above it too.
    expect(summed(book({ full: 20 }), { name: 'x', got: [20, 21, 0] })!.bands.map((x) => x.n)).toEqual([2, 0, 0, 0, 1]);
  });
  it('says who went up or down by a good deal, and nothing of one with nothing before', () => {
    expect(changed(book(), 1)).toEqual([{ who: '小明', by: -12 }]);
    expect(changed(book(), 0)).toEqual([]);
  });
  it('a name that would be a formula stays a name', () => {
    expect(markCsv([['-1+cmd|x', '=1+1', '@a', '92.5', '说"好"']])).toBe('"\'-1+cmd|x","\'=1+1","\'@a","92.5","说""好"""');
  });
  it('comes out as a table, and back out of a file', () => {
    expect(markRows(book(), { name: '姓名', mean: '平均' })).toEqual([['姓名', '期中', '期末', '平均'], ['小明', '90', '78', '84'], ['小红', '72', '74', '73'], ['小刚', '', '60', '60'], ['平均', '81', '70.7', '75.9']]);
    expect(readMarkBooks([book(), { ...book(), id: 'x' }, { ...book(), id: 'm2', full: 0 }, { ...book(), id: 'm3', who: [] }, { ...book(), id: 'm4', tests: [{ name: 'a', got: [1] }] }])).toEqual([book(), { ...book(), id: 'm4', tests: [{ name: 'a', got: [1, null, null] }] }]);
  });
});
describe('on the desk', () => {
  it('a class is kept, added to, and gone with its last test; an older desk has none', () => {
    const D = '2026-12-29';
    const { id, ...rest } = book();
    const one = changeDesk(emptyDesk(), { do: 'keepMarks', book: rest }, D, 5)!;
    expect(one.marks).toEqual([{ ...rest, id: 'm5' }]);
    const less = changeDesk(one, { do: 'dropTest', id: 'm5', test: '期中' }, D, 6)!;
    expect(less.marks[0].tests.map((t) => t.name)).toEqual(['期末']);
    expect(changeDesk(less, { do: 'dropTest', id: 'm5', test: '期末' }, D, 7)!.marks).toEqual([]);
    expect(changeDesk(one, { do: 'keepMarks', book: rest, id }, D, 8)).toBeNull();
    const { marks: _, ...old } = emptyDesk();
    expect(readDesk(old).marks).toEqual([]);
  });
});

it('for comments each is a number and never a name: this mark, the one before, the mean', () => {
  const book = { id: 'm1', name: '三年二班', full: 100, who: ['小明', '小红', '小刚'], tests: [{ name: '期中', got: [92, null, 55] }, { name: '期末', got: [78, 95, null] }] };
  const said = markLines(book, 1, { no: '{n} 号：', test: '{test} {got}', away: '{test} 缺考', mean: '平均 {mean}', and: '，' });
  expect(said).toEqual(['1 号：期中 92，期末 78，平均 85', '2 号：期中 缺考，期末 95，平均 95', '3 号：期中 55，期末 缺考，平均 55']);
  expect(said.join()).not.toMatch(/小明|小红|小刚|三年二班/);
});

describe('groups that work together', () => {
  const of = (got: (number | null)[]) => ({ id: 'm1', name: 'x', full: 100, who: got.map((_, i) => `p${i}`), tests: [{ name: 't', got }] });
  it('mix the strong with the weak, and everybody is in one', () => {
    const b = of([90, 80, 70, 60, 50, 40, 30, 20]);
    const all = mixed(b, 4);
    expect(all.map((g) => g.length)).toEqual([4, 4]);
    const mean = (g: string[]) => g.reduce((n, w) => n + b.tests[0].got[Number(w.slice(1))]!, 0) / g.length;
    expect(Math.abs(mean(all[0]) - mean(all[1]))).toBeLessThanOrEqual(5);
    expect(all.flat().sort()).toEqual([...b.who].sort());
  });
  it('say nothing of who is best: in each the names stand as in the class', () => {
    const b = of([20, 90, 30, 80, 40, 70, 50, 60]);
    for (const g of mixed(b, 4)) expect(g).toEqual([...g].sort());
    expect(mixed(b, 4)[0][0]).toBe('p0');
  });
  it('differ by one at most, whoever has no mark included', () => {
    for (const [n, size] of [[7, 3], [10, 4], [5, 2], [3, 6], [31, 4]]) {
      const sizes = mixed(of(Array.from({ length: n }, (_, i) => (i % 5 ? i : null))), size).map((g) => g.length);
      expect(sizes.reduce((a, b) => a + b, 0)).toBe(n);
      expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
      expect(Math.max(...sizes)).toBeLessThanOrEqual(Math.max(size, 2) + 1);
    }
  });
});
