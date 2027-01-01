import { copyFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { copies } from '../app/main/many-out';
import { changeWords, linesIn } from '../app/main/own-words';
import { headed, placesIn } from '../app/shared/manyout';

describe('a list with names on top', () => {
  const lines = ['兹证明【姓名】同学获得{{奖项}}', 'Dear [name], see «date». 【姓名】'];
  it('the places marked in the file, however marked', () => {
    expect([...placesIn(lines)]).toEqual([['姓名', '【姓名】'], ['奖项', '{{奖项}}'], ['name', '[name]'], ['date', '«date»']]);
    expect([...placesIn(['a [ ] b', '[一句很长很长很长很长很长很长很长很长很长很长很长很长很长很长的话]', '没有【关上'])]).toEqual([]);
  });
  it('goes to its places whatever the order, other columns left out', () => {
    expect(headed('序号\t奖项\t姓名\n1\t一等奖\t小明\n2\t二等奖\t小红\n', lines)).toEqual({ finds: ['{{奖项}}', '【姓名】'], names: ['奖项', '姓名'], rows: [['一等奖', '小明'], ['二等奖', '小红']], left: ['name', 'date'] });
    expect(headed('【姓名】\n小明', lines)?.rows).toEqual([['小明']]);
  });
  it('a plain list of names is no such list', () => {
    expect(headed('小明\n小红', lines)).toBeNull();
    expect(headed('姓名\n小明', ['小明同学'])).toBeNull();
    expect(headed('', lines)).toBeNull();
  });
});
describe('a Word file of the user\'s own', () => {
  let base: string;
  beforeEach(() => { base = mkdtempSync(join(tmpdir(), 'lamplight-many-')); });
  afterEach(() => rmSync(base, { recursive: true, force: true }));
  it('a copy a row, named by its first cell, and the file itself untouched', () => {
    const main = join(base, 'own.docx');
    copyFileSync(join(__dirname, 'fixtures/office/sample.docx'), main);
    const was = linesIn(main, Infinity)[0];
    changeWords(main, [{ i: 0, was, now: '奖给【姓名】：【奖项】' }]);
    const before = readFileSync(main);
    const to = mkdtempSync(join(base, 'to-'));
    const list = headed('姓名\t奖项\n小明\t一等奖\n小明\t二等奖\nA/B\t三等奖', linesIn(main, Infinity))!;
    expect(copies(main, to, list.finds, list.rows)).toBe(3);
    expect(readdirSync(to).sort()).toEqual(['A B.docx', '小明 (2).docx', '小明.docx']);
    expect(linesIn(join(to, '小明 (2).docx'), Infinity)[0]).toBe('奖给小明：二等奖');
    expect(readFileSync(main).equals(before)).toBe(true);
  });
});
