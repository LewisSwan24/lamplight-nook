import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { changeCells, sheetsOf } from '../app/main/cells';
import { makeXlsx } from '../app/main/office/xlsx';

const dir = mkdtempSync(join(tmpdir(), 'lamplight-cells-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const file = join(dir, '账.xlsx');
/** Types `now` over a cell of a small book of accounts, and says what the cell and the total under it then are. */
function typed(row: number, col: number, now: string): [string, string | undefined] {
  writeFileSync(file, makeXlsx({ sheets: [{ name: '账', columns: [{ header: '项' }, { header: '钱' }, { header: '日子', format: 'date' }, { header: '税' }], rows: [['房租', 100, '2026-12-01', 0.05], ['水电', 50, '2026-12-05', 0.06], ['合计', { f: '=SUM(B2:B3)' }, null, null]] }] } as never));
  const was = sheetsOf(file)[0].rows.find((r) => r.n === row)!.cells[col]?.t ?? '';
  expect(changeCells(file, [{ s: 0, row, col, was, now }])).toBe(true);
  const rows = sheetsOf(file)[0].rows;
  return [rows.find((r) => r.n === row)!.cells[col].t, rows.find((r) => r.n === 4)!.cells[1].v];
}
it('a sum typed the way people write sums is counted in the total', () => {
  for (const now of ['1280', '1,280', '￥1,280', '1280元', '１２８０', '£1280.00', ' 1 280 ', '1.28k', '+1280']) expect(typed(2, 1, now), now).toEqual(['1280', '1330']);
  expect(typed(2, 1, '-1,280.50')).toEqual(['-1280.5', '-1230.5']);
  expect(typed(2, 1, '(1,280)')).toEqual(['-1280', '-1230']);
  expect(typed(2, 3, '6%')[0]).toBe('0.06');
  // Words stay words, and so does a number that is a name.
  expect(typed(2, 1, '待定')).toEqual(['待定', '50']);
  expect(typed(2, 0, '1,280')[0]).toBe('1,280');
  expect(typed(2, 0, '007')[0]).toBe('007');
});
it('a day typed another way is still a day', () => {
  for (const now of ['2026-12-30', '2026/12/30', '2026.12.30', '2026年12月30日', '12月30日', '30 Dec 2026', 'Dec 30']) expect(typed(2, 2, now)[0], now).toBe('2026-12-30');
  expect(typed(2, 2, '2026/2/30')[0]).toBe('2026/2/30');
});
