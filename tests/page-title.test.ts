import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { copies } from '../app/main/many-out';
import { changeWords, linesIn } from '../app/main/own-words';

// What a browser writes on the tab, and what a saved PDF or a bookmark is called, is not on the page itself.
describe('the title of a page follows the words on it', () => {
  let base: string;
  let page: string;
  const title = (f = page) => /<title>([\s\S]*?)<\/title>/.exec(readFileSync(f, 'utf8'))?.[1];
  const make = (t: string, h1: string) => writeFileSync(page, `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${t}</title></head><body><h1>${h1}</h1><svg><title>周三的图</title></svg><p>周三 7 点</p></body></html>`);
  beforeEach(() => { base = mkdtempSync(join(tmpdir(), 'lamplight-title-')); page = join(base, 'index.html'); });
  afterEach(() => rmSync(base, { recursive: true, force: true }));
  it('when one word is swapped for another everywhere', () => {
    make('读书会 &amp; 周三', '周三读书会');
    const swap = (t: string) => t.split('周三').join('周四 <晚>');
    changeWords(page, linesIn(page).map((was, i) => ({ i, was, now: swap(was) })), swap);
    expect(title()).toBe('读书会 &amp; 周四 &lt;晚&gt;');
    expect(readFileSync(page, 'utf8')).toContain('<svg><title>周三的图</title></svg>');
  });
  it('when the heading it repeats is written anew, and not when it says something of its own', () => {
    make('读书会', '读书会');
    changeWords(page, [{ i: 0, was: '读书会', now: '观鸟会' }]);
    expect(title()).toBe('观鸟会');
    make('社区首页', '读书会');
    changeWords(page, [{ i: 0, was: '读书会', now: '观鸟会' }]);
    expect(title()).toBe('社区首页');
  });
  it('on each of many copies', () => {
    make('给小明的请柬', '小明，来吃饭');
    mkdirSync(join(base, 'out'));
    copies(page, join(base, 'out'), ['小明'], [['小红'], ['小刚']]);
    expect([title(join(base, 'out', '小红.html')), title(join(base, 'out', '小刚.html'))]).toEqual(['给小红的请柬', '给小刚的请柬']);
  });
  it('a page without one is changed as before', () => {
    writeFileSync(page, '<h1>周三</h1>');
    const copy = join(base, 'b.html');
    copyFileSync(page, copy);
    expect(changeWords(copy, [{ i: 0, was: '周三', now: '周四' }])).toBe(true);
    expect(readFileSync(copy, 'utf8')).toBe('<h1>周四</h1>');
  });
});
