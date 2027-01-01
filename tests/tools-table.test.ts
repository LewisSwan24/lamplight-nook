import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';
import { FAMILIES } from '../app/shared/families';
import { PAGE_OF } from '../app/shared/answers';
import { KEPT_BY } from '../app/shared/mine';
import { livesIn, PLACE_IDS } from '../app/shared/places';
import { hostOf } from '../app/shared/pages';
import { TOOL_OF } from '../app/shared/undo';

/** The tools of the shop are named in the finder, among all things, in their family and in what else leads to them: the same ones everywhere. */
describe('the tools of the shop', () => {
  const acts = [...readFileSync('app/renderer/main.ts', 'utf8').matchAll(/^ {6}act\('(\w+)', /gm)].map((m) => m[1]);
  const all = readFileSync('app/renderer/ui/allthings.ts', 'utf8');
  const listed = [...all.slice(all.indexOf('const GROUPS'), all.indexOf('/** What the shop had')).matchAll(/'(\w+)'/g)].map((m) => m[1]);

  it('are each listed once among all things, and nothing else is', () => {
    expect(acts.length).toBeGreaterThan(100);
    expect(new Set(acts).size).toBe(acts.length);
    expect([...listed, ...PLACE_IDS.flatMap(livesIn)].sort()).toEqual(acts.filter((id) => !hostOf(id)).sort());
  });

  it('are the only ones a family, an answer, a found line or a step taken back leads to', () => {
    const led = [...Object.values(FAMILIES).flatMap((f) => [...f.tools]), ...Object.values(PAGE_OF), ...Object.values(KEPT_BY), ...Object.values(TOOL_OF), ...zh.ui.news.items.map((x) => x.act).filter(Boolean)];
    expect([...new Set(led)].filter((id) => ![...acts, 'kept'].includes(id!))).toEqual([]);
  });

  it('have their other names and a line about each in both languages', () => {
    for (const L of [zh, en]) {
      expect(Object.keys(L.ui.allThings.about).sort()).toEqual([...acts, 'kept'].sort());
      expect(acts.filter((k) => !(k in L.ui.finder.also))).toEqual([]);
      expect(Object.keys(L.ui.bench.names).sort()).toEqual(Object.keys(FAMILIES).sort());
    }
  });
});
