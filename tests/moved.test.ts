import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { filterWorks, readViews } from '../app/shared/shelf';
import { MOVED_FROM, shopOf, TEMPLATES, type TemplateId } from '../app/shared/templates';

/** Somebody comes back after a month: a kind of work has moved to a shop of its own meanwhile (docs/clinic.md). */
describe('works made before their kind moved', () => {
  const dir = mkdtempSync(join(tmpdir(), 'nook-moved-'));
  afterAll(() => rmSync(dir, { recursive: true, force: true }));
  const old = (Object.keys(MOVED_FROM) as TemplateId[]).map((template, i) => ({ id: `c${1000 + i}`, title: template, date: '2026-11-20', result: 'done', choices: {}, folder: join(dir, template), form: { want: template, template } }));
  const file = join(dir, 'memory.json');
  writeFileSync(file, JSON.stringify({ commissions: old }));
  const memory = new MemoryStore(file);

  it('stay with the shop and the person who made them, and a way of looking kept on the shelf still finds them', () => {
    const { works, crew } = memory.shopState();
    for (const w of works) expect([w.title, w.shop]).toEqual([w.title, MOVED_FROM[w.title as TemplateId]]);
    expect([crew.aqian, crew.guiyi, crew.jianbo]).toEqual([2, 2, 1]);
    const icon = TEMPLATES.find((t) => t.id === 'quote')!.icon;
    const quote = works.find((w) => w.title === 'quote')!;
    const [view] = readViews([{ id: 'w1', name: 'quotes', order: 'new', filter: { query: '', kind: quote.icon, shop: 'print' } }]);
    expect(icon).toBeDefined();
    expect(filterWorks(works, view.filter).map((w) => w.title)).toContain('quote');
  });

  it('while the next one is made in the new shop and counts there', () => {
    memory.remember({ title: 'new quote', result: 'done', choices: {}, folder: join(dir, 'new'), form: { want: 'x', template: 'quote' } }, []);
    const { works, crew } = memory.shopState();
    expect(works.find((w) => w.title === 'new quote')!.shop).toBe(shopOf('quote'));
    expect(works.find((w) => w.title === 'quote')!.shop).toBe('print');
    expect(crew.aqian).toBe(2);
  });
});
