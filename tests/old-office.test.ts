import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, it } from 'vitest';
import { sourceProblem } from '../app/main/commission';
import { sortHandOver } from '../app/main/materials';
import { oldOffice } from '../app/main/office/old';
import { tablesIn } from '../app/main/tables';

const d = mkdtempSync(join(tmpdir(), 'nook-old-office-'));
afterAll(() => rmSync(d, { recursive: true, force: true }));
/** How a Word or Excel file from before 2007 begins, and one of today with a password on it as well. */
const OLE = Buffer.concat([Buffer.from('D0CF11E0A1B11AE1', 'hex'), Buffer.alloc(600)]);
const put = (name: string, what: string | Buffer) => { writeFileSync(join(d, name), what); return join(d, name); };

it('an old Word or Excel file, a locked one and Apple\'s own are said to be unreadable when they are handed over', () => {
  const files = ['成绩.xls', '通知.doc', '有密码.xlsx', '课件.ppt', '合同.wps'].map((n) => put(n, OLE));
  files.push(put('list.numbers', 'PK\u0003\u0004'));
  expect(sortHandOver(files).refused.map((r) => r.why)).toEqual(files.map(() => 'old'));
  expect(sourceProblem(files[2], 1e6)).toBe('old');
  // What only looks old can be read, and what is no office file is nobody's business.
  expect(oldOffice(put('导出.xls', '<table><tr><td>a</td></tr></table>'))).toBe(false);
  expect(oldOffice(put('mail.msg', OLE))).toBe(false);
  expect(oldOffice(join(d, 'not there.doc'))).toBe(false);
  for (const l of ['zh-CN', 'en']) expect(JSON.parse(readFileSync(`locales/${l}.json`, 'utf8')).ui.materials.old).toContain('{name}');
});
it('what a bank or a school calls .xls is read for what it is', () => {
  const page = '<html><head><meta charset="gb2312"></head><body><table border=1><tr><td>姓名</td><td>数学</td></tr><tr><td>王小明</td><td>95</td></tr></table></body></html>';
  expect(tablesIn(put('教务导出.xls', page))[0].rows).toEqual([['姓名', '数学'], ['王小明', '95']]);
  expect(tablesIn(put('流水.xls', '日期\t金额\r\n2026-12-01\t30\r\n'))[0].rows).toEqual([['日期', '金额'], ['2026-12-01', '30']]);
  expect(tablesIn(put('流水.txt', '日期\t金额\r\n2026-12-01\t30\r\n'))[0].rows).toEqual([['日期', '金额'], ['2026-12-01', '30']]);
  const really = join(d, 'renamed.xls');
  copyFileSync('tests/fixtures/office/sample.xlsx', really);
  expect(tablesIn(really)).toEqual(tablesIn('tests/fixtures/office/sample.xlsx').map((t) => ({ ...t, name: t.name === 'sample' ? 'renamed' : t.name })));
});
it('everyone who asks for a table is told when the file is of the old kind', () => {
  const main = readFileSync('app/main/index.ts', 'utf8');
  expect(/IPC\.tablesFrom,[\s\S]{0,700}/.exec(main)![0]).toMatch(/'xls'[\s\S]*oldOffice\(file\)/);
  for (const ui of ['chartof', 'labels', 'statement', 'tablefix', 'twotables']) expect(readFileSync(`app/renderer/ui/${ui}.ts`, 'utf8'), ui).toContain('noTableIn(');
});
