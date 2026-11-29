import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { crustsLeft, giveCrusts, givenToday, HANDFULS, readCrusts, scatterCrust } from '../app/shared/ducks';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { duckCount, FEED, riverOut, riverThings, WATER, type Feeding } from '../app/renderer/game/riverlife';
import type { Outside } from '../app/renderer/game/streetdecor';

// plan-2.0.md J35: the first time each day you go into the bakery, Auntie Olive gives you a bag of bread crusts, five
// handfuls; on the river street a click on the water scatters one there, and the ducks swim over for it.

const DAY = '2027-04-12';
const out = (o: Partial<Outside> = {}): Outside => ({ season: 'spring', holiday: null, sky: 'clear', ...o });

describe('the bag of crusts', () => {
  it('is given once a day, five handfuls, and a new day starts a new bag', () => {
    const bag = giveCrusts(null, DAY)!;
    expect(bag).toEqual({ day: DAY, left: HANDFULS });
    expect(HANDFULS).toBe(5);
    expect(givenToday(bag, DAY)).toBe(true);
    expect(giveCrusts(bag, DAY)).toBeNull();
    expect(crustsLeft(bag, DAY)).toBe(5);
    // What was left yesterday is not kept.
    expect(crustsLeft(bag, '2027-04-13')).toBe(0);
    expect(givenToday(bag, '2027-04-13')).toBe(false);
    expect(giveCrusts(bag, '2027-04-13')).toEqual({ day: '2027-04-13', left: 5 });
  });

  it('goes down a handful at a time, and none is scattered from an empty bag or yesterday\'s', () => {
    let bag = giveCrusts(null, DAY)!;
    for (let left = 4; left >= 0; left--) {
      bag = scatterCrust(bag, DAY)!;
      expect(bag.left).toBe(left);
    }
    expect(scatterCrust(bag, DAY)).toBeNull();
    expect(scatterCrust({ day: '2027-04-11', left: 3 }, DAY)).toBeNull();
    expect(scatterCrust(null, DAY)).toBeNull();
  });

  it('reads what was kept, and nothing from anything else', () => {
    expect(readCrusts({ day: DAY, left: 2 })).toEqual({ day: DAY, left: 2 });
    expect(readCrusts({ day: DAY, left: 9 })).toEqual({ day: DAY, left: HANDFULS });
    for (const bad of [undefined, null, 3, { day: 5, left: 1 }, { day: DAY, left: -1 }, { day: DAY }]) expect(readCrusts(bad)).toBeNull();
  });

  it('is kept by the shop: given once a day, a handful at a time', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-ducks-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T09:00:00`);
    expect(store.takeCrusts(now)).toEqual({ day: DAY, left: 5 });
    expect(store.takeCrusts(now)).toBeNull();
    expect(store.scatterCrust(now)).toBe(4);
    expect((store as unknown as { data: { shop: { town: { crusts: unknown } } } }).data.shop.town.crusts).toEqual({ day: DAY, left: 4 });
    expect(store.takeCrusts(new Date('2027-04-13T09:00:00'))).toEqual({ day: '2027-04-13', left: 5 });
    const later = new Date('2027-04-13T10:00:00');
    for (let i = 0; i < 5; i++) store.scatterCrust(later);
    expect(store.scatterCrust(later)).toBeNull();
  });
});

describe('the ducks come for it', () => {
  it('four on a fine day, two in the rain, the snow or the winter, none at night, in a storm or on the ice', () => {
    expect(duckCount(out(), 'day')).toBe(4);
    expect(duckCount(out({ sky: 'fog' }), 'dusk')).toBe(4);
    expect(duckCount(out({ sky: 'rain' }), 'day')).toBe(2);
    expect(duckCount(out({ season: 'winter' }), 'day')).toBe(2);
    expect(duckCount(out({ season: 'autumn', sky: 'snow' }), 'day')).toBe(2);
    expect(duckCount(out(), 'night')).toBe(0);
    expect(duckCount(out({ sky: 'storm' }), 'day')).toBe(0);
    expect(duckCount(out({ season: 'winter', sky: 'snow' }), 'day')).toBe(0);
  });

  const fine = riverOut(out(), 'day');
  const ducks = (now: number, feeding: Feeding | null, calm = false) => riverThings(now, fine, calm, feeding).filter((t) => t.kind === 'duck');
  const crumbs = (now: number, feeding: Feeding | null) => riverThings(now, fine, false, feeding).filter((t) => t.kind === 'crumbs');

  it('the crumbs float where they fell, fewer as they are eaten, and are gone when the ducks swim off', () => {
    const feeding = { x: 300, at: 10_000, ducks: 4 };
    expect(crumbs(10_000, feeding)).toEqual([expect.objectContaining({ x: 300, frame: 0 })]);
    expect(crumbs(10_000 + FEED.comeMs + 100, feeding)[0].frame).toBe(1);
    expect(crumbs(10_000 + FEED.eatMs - 100, feeding)[0].frame).toBe(2);
    expect(crumbs(10_000 + FEED.eatMs + 100, feeding)).toEqual([]);
    expect(crumbs(10_000, null)).toEqual([]);
  });

  it('brings as many ducks as come, all round the crumbs while they eat, and only the two who live there after', () => {
    for (const n of [4, 2]) {
      const feeding = { x: 300, at: 10_000, ducks: n };
      const eating = ducks(10_000 + FEED.comeMs + 500, feeding);
      expect(eating).toHaveLength(Math.max(2, n));
      for (const d of eating) {
        expect(Math.abs(d.x - 300)).toBeLessThanOrEqual(12);
        expect(d.y).toBeGreaterThan(WATER.top);
        expect(d.y).toBeLessThanOrEqual(WATER.bottom);
      }
      // Each faces the crumbs.
      for (const d of eating) if (d.x !== 300) expect(d.flip).toBe(d.x > 300);
      expect(ducks(10_000 + FEED.goMs + 100, feeding)).toEqual(ducks(10_000 + FEED.goMs + 100, null));
    }
  });

  it('swims over, not jumps: a duck is between where it was and the crumbs on the way', () => {
    const feeding = { x: 300, at: 10_000, ducks: 2 };
    const [before] = ducks(10_000, null);
    const [half] = ducks(10_000 + FEED.comeMs / 2, feeding);
    const [there] = ducks(10_000 + FEED.comeMs, feeding);
    expect(ducks(10_000, feeding)[0].x).toBe(before.x);
    expect(Math.abs(half.x - 300)).toBeLessThan(Math.abs(before.x - 300));
    expect(Math.abs(there.x - 300)).toBeLessThanOrEqual(12);
  });

  it('with less motion asked for, the ducks are simply at the crumbs, and nothing is there after', () => {
    const feeding = { x: 300, at: 10_000, ducks: 4 };
    expect(ducks(10_000, feeding, true)).toHaveLength(4);
    for (const d of ducks(10_000, feeding, true)) expect(Math.abs(d.x - 300)).toBeLessThanOrEqual(12);
    expect(ducks(10_000 + FEED.eatMs + 100, feeding, true)).toHaveLength(2);
  });
});

describe('the words', () => {
  it('has Auntie Olive\'s and the street\'s words in both languages, short in Chinese, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const D = (L.ui as Record<string, unknown>).ducks as Record<string, string | Record<string, string | string[]>>;
      for (const k of ['give', 'scatter']) {
        const T = D[k] as Record<string, string | string[]>;
        expect(Array.isArray(T.plain) && T.plain.length >= 2, `${lang} ${k}.plain`).toBe(true);
        for (const key of ['rain', 'winter']) expect(typeof T[key], `${lang} ${k}.${key}`).toBe('string');
      }
      for (const k of ['bag', 'last', 'empty', 'night', 'storm', 'ice', 'label']) expect(typeof D[k], `${lang} ${k}`).toBe('string');
      expect(D.bag).toContain('{left}');
      const all = [D.give, D.scatter, D.last, D.empty, D.night, D.storm, D.ice].flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v).flat()));
      for (const line of all) {
        if (lang === 'zh-CN') {
          expect(line.length, line).toBeLessThanOrEqual(22);
          expect(line).not.toMatch(/[他她]/);
        } else {
          expect(line.length, line).toBeLessThanOrEqual(44);
          expect(line).not.toMatch(/\b(he|she|him|her|his)\b/i);
        }
      }
    }
  });
});
