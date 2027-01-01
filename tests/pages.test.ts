import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';
import { FAMILIES } from '../app/shared/families';
import { livesIn, PLACE_IDS } from '../app/shared/places';
import { BUTTONS, hostOf, PAGES, tabsOf, within } from '../app/shared/pages';

/** What was a card of its own and is now a page or a button of another (D45). */
describe('tools put together', () => {
  const main = readFileSync('app/renderer/main.ts', 'utf8');
  const acts = [...main.matchAll(/^ {6}act\('(\w+)', /gm)].map((m) => m[1]);
  const all = readFileSync('app/renderer/ui/allthings.ts', 'utf8');
  const listed = [...all.slice(all.indexOf('const GROUPS'), all.indexOf('/** What the shop had')).matchAll(/'(\w+)'/g)].map((m) => m[1]).concat(PLACE_IDS.flatMap(livesIn));
  const inside = [...Object.values(PAGES), ...Object.values(BUTTONS)].flat();

  it.each(inside)('%s still opens by its own id, and the card it is in is on the list instead', (id) => {
    const host = hostOf(id)!;
    expect(acts).toContain(id);
    expect(listed).not.toContain(id);
    expect(listed).toContain(host);
    expect(hostOf(host)).toBeNull();
    expect(within(host)).toContain(id);
    expect(Object.values(FAMILIES).flatMap((f) => [...f.tools]) as string[]).not.toContain(id);
    for (const L of [zh, en]) expect(Object.keys(L.ui.allThings.about)).toContain(id);
  });

  it.each(Object.entries(PAGES))('%s has a tab for each of its pages, the same row on every one', (host, pages) => {
    for (const id of [host, ...pages]) expect(tabsOf(id)).toEqual([host, ...pages]);
  });

  it('nothing is in two places, and a card with one page has no tabs', () => {
    expect(new Set(inside).size).toBe(inside.length);
    expect([tabsOf('month'), tabsOf('dayPrint'), tabsOf('purse')]).toEqual([[], [], []]);
  });
});
