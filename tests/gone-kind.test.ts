import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { revisePrompt } from '../app/main/commission';

// A kind of work can be taken out of the shop, or come from a later version: what was made of it stays on the shelf.
describe('a work of a kind the shop does not make', () => {
  let home: string;
  beforeEach(() => { home = mkdtempSync(join(tmpdir(), 'nook-kind-')); });
  afterEach(() => rmSync(home, { recursive: true, force: true }));

  it('is on the shelf with the others, at home, and as a page', () => {
    const work = (id: string, template?: string, main = 'index.html') => ({ id, title: id, date: '2026-12-28', result: 'done', choices: {}, folder: home, main, project: `p${id}`, form: { want: id, ...(template ? { template } : {}) }, rounds: [{ helpers: {} }] });
    const file = join(home, 'memory.json');
    writeFileSync(file, JSON.stringify({ commissions: [work('c1', 'letter'), work('c2', 'horoscope'), work('c3', 'horoscope', 'sky.xlsx')], stuckNotes: [], projects: [], shop: { done: 3, grown: [], told: [], town: { shops: {}, street: [], stories: {} } } }));
    const { works } = new MemoryStore(file).shopState(new Date('2026-12-28T10:00:00'));
    expect(works.map((w) => [w.id, w.shop, w.icon])).toEqual([['c3', 'home', 'sheet'], ['c2', 'home', 'page'], ['c1', expect.any(String), 'letter']]);
  });

  it('can still be changed', () => {
    expect(revisePrompt({ ask: 'bigger', form: { want: 'the stars', template: 'horoscope' as never } } as never, false)).toContain('the stars');
  });
});
