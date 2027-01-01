import { expect, it } from 'vitest';
import { nameColumn, numberColumns, points } from '../app/shared/tablechart';
import { fixColumn, fixTable, titleRows } from '../app/shared/tablefix';
import { bestKey, compareTables, headsOf } from '../app/shared/twotables';

/** A sheet as shops keep them: the title across the top, kinds in merged cells, a total at the foot. */
const TOP = [['十二月进货'], ['类别', '品名', '数量', '进价']];
const ROWS = [['水果', '苹果', '20', '3.5'], ['', '梨', '10', '4'], ['蔬菜', '白菜', '30', '1.2'], ['', '萝卜', '15', '2.4']];
const TOTAL = ['合计', '', '75', '11.1'];
const stock = [...TOP, ...ROWS, TOTAL];

it('a title across the top is no row of headings', () => {
  expect(titleRows(stock)).toBe(1);
  expect(titleRows([['十二月进货', '', '', ''], ['', '', ''], ...stock.slice(1)])).toBe(2);
  expect(titleRows(stock.slice(1))).toBe(0);
  // A column without a heading, and a list of one column.
  expect(titleRows([['名字'], ['苹果', '20']])).toBe(0);
  expect(titleRows([['名字'], ['苹果'], ['梨']])).toBe(0);
});
it('it is drawn by its numbers, and the total is not one more thing', () => {
  expect(numberColumns(stock)).toEqual([2, 3]);
  // The kinds, in merged cells, name only half of the rows.
  expect(nameColumn(stock)).toBe(1);
  expect(points(stock, 1, 2)).toEqual([{ name: '苹果', n: 20 }, { name: '梨', n: 10 }, { name: '白菜', n: 30 }, { name: '萝卜', n: 15 }]);
});
it('two such sheets are told apart by their headings', () => {
  const later = stock.map((r) => (r[1] === '苹果' ? ['水果', '苹果', '25', '3.5'] : r));
  expect(headsOf(stock)).toEqual(['类别', '品名', '数量', '进价']);
  expect(bestKey(stock, later)).toBe('品名');
  expect(compareTables(stock, later, '品名').changed).toEqual([{ key: '苹果', cells: [{ head: '数量', was: '20', now: '25' }] }]);
});
it('putting it in order leaves the title on top and the total at the foot', () => {
  expect(fixColumn(stock, 2, 'down').map((r) => r[1] ?? '')).toEqual(['', '品名', '白菜', '苹果', '萝卜', '梨', '']);
  expect(fixTable(stock.slice(0, -1), 'sum', { sum: '合计' }).at(-1)).toEqual(['合计', '', '75', '11.1']);
  expect(fixTable(stock, 'sum', { sum: '合计' })).toEqual(stock);
  expect(fixColumn(stock, 0, 'drop')[0]).toEqual(['十二月进货']);
});
