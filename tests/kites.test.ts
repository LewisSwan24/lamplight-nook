import { describe, expect, it } from 'vitest';
import { flyable, gustAt, KITE, kiteAt, kiteHit, KITES, kiteTold, launch, reel, stringPoints, takeIn } from '../app/renderer/game/kites';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J44: a kite from the bridge in spring. On a spring day with a dry sky a click on the bridge offers three
// kites; the one picked rises over the river on a string from the bridge, sways in the wind and is tugged by a gust now
// and then, goes higher or lower as it is reeled, and comes down when taken in or when the weather or the season turns.

describe('a kite from the bridge', () => {
  it('flies on a spring day under a dry sky', () => {
    expect(flyable('spring', 'clear', 'day')).toBe(true);
    expect(flyable('spring', 'wind', 'day')).toBe(true);
    expect(flyable('spring', 'petals', 'day')).toBe(true);
    for (const sky of ['rain', 'storm', 'fog', 'snow'] as const) expect(flyable('spring', sky, 'day')).toBe(false);
    for (const period of ['dawn', 'dusk', 'night'] as const) expect(flyable('spring', 'clear', period)).toBe(false);
    for (const season of ['summer', 'autumn', 'winter'] as const) expect(flyable(season, 'clear', 'day')).toBe(false);
  });

  it('rises from the bridge to the middle height', () => {
    const f = launch('carp', 1000);
    expect(f.level).toBe(1);
    const start = kiteAt(f, 1000, { windy: false, calm: false });
    expect(Math.round(start.y)).toBe(KITE.hand.y);
    const up = kiteAt(f, 1000 + KITE.riseMs, { windy: false, calm: false });
    expect(Math.abs(up.y - KITE.heights[1])).toBeLessThanOrEqual(KITE.bob + KITE.gust.pull);
    expect(up.landed).toBe(false);
  });

  it('is reeled higher and lower, no further than the string goes', () => {
    let f = launch('swallow', 0);
    const at = KITE.riseMs;
    f = reel(f, 1, at, kiteAt(f, at, { windy: false, calm: true }));
    expect(f.level).toBe(2);
    expect(reel(f, 1, at, kiteAt(f, at, { windy: false, calm: true }))).toBe(f);
    const high = kiteAt(f, at + KITE.climbMs, { windy: false, calm: true });
    f = reel(f, -1, at + KITE.climbMs, high);
    f = reel(f, -1, at + KITE.climbMs, high);
    expect(f.level).toBe(0);
    expect(reel(f, -1, at, high)).toBe(f);
    const low = kiteAt(f, at + KITE.climbMs * 2, { windy: false, calm: true });
    expect(low.y).toBeGreaterThan(high.y + 20);
    // Higher is further up and further out over the river.
    expect(KITE.heights[2]).toBeLessThan(KITE.heights[1]);
    expect(KITE.heights[1]).toBeLessThan(KITE.heights[0]);
  });

  it('climbs smoothly to a new height', () => {
    let f = launch('butterfly', 0);
    const at = KITE.riseMs + 10;
    f = reel(f, 1, at, kiteAt(f, at, { windy: false, calm: true }));
    const half = kiteAt(f, at + KITE.climbMs / 2, { windy: false, calm: false });
    expect(half.y).toBeLessThan(KITE.heights[1] - 3);
    expect(half.y).toBeGreaterThan(KITE.heights[2] + 3);
    expect(kiteAt(f, at + KITE.climbMs, { windy: false, calm: true }).y).toBe(KITE.heights[2]);
  });

  it('sways in the wind, more when it is windy, and hangs still with less motion', () => {
    const f = launch('carp', 0);
    const xs = (windy: boolean, calm: boolean) => Array.from({ length: 40 }, (_, i) => kiteAt(f, KITE.riseMs + i * 250, { windy, calm }).x);
    const spread = (v: number[]) => Math.max(...v) - Math.min(...v);
    expect(spread(xs(false, false))).toBeGreaterThan(2);
    expect(spread(xs(true, false))).toBeGreaterThan(spread(xs(false, false)));
    expect(spread(xs(true, true))).toBe(0);
    expect(new Set(Array.from({ length: 40 }, (_, i) => kiteAt(f, KITE.riseMs + i * 250, { windy: false, calm: true }).tilt)).size).toBe(1);
    // With less motion it is at its height at once.
    expect(kiteAt(f, 0, { windy: false, calm: true }).y).toBe(KITE.heights[1]);
  });

  it('is tugged by a gust now and then', () => {
    const strength = Array.from({ length: 600 }, (_, i) => gustAt(i * 100));
    expect(Math.min(...strength)).toBe(0);
    expect(Math.max(...strength)).toBeGreaterThan(0.9);
    // Most of the time it is still; a gust is a short pull.
    expect(strength.filter((s) => s > 0).length).toBeLessThan(strength.length / 4);
    let gusts = 0;
    strength.forEach((s, i) => { if (s > 0 && !(strength[i - 1] > 0)) gusts += 1; });
    expect(gusts).toBeGreaterThanOrEqual(3);
    expect(gusts).toBeLessThanOrEqual(8);
    // The same moment always pulls the same way.
    expect(gustAt(12_345)).toBe(gustAt(12_345));
    const f = launch('carp', 0);
    const t = strength.findIndex((s, i) => s > 0.9 && i * 100 > KITE.riseMs) * 100;
    expect(kiteAt(f, t, { windy: false, calm: false }).gust).toBeGreaterThan(0.9);
    expect(kiteAt(f, t, { windy: false, calm: true }).gust).toBe(0);
  });

  it('comes down to the bridge when taken in', () => {
    const f = launch('swallow', 0);
    const at = KITE.riseMs + 500;
    const down = takeIn(f, at, kiteAt(f, at, { windy: false, calm: false }));
    expect(kiteAt(down, at + 10, { windy: false, calm: false }).landed).toBe(false);
    const home = kiteAt(down, at + KITE.riseMs, { windy: false, calm: false });
    expect(home.landed).toBe(true);
    expect(Math.round(home.y)).toBe(KITE.hand.y);
    expect(kiteAt(takeIn(f, at, kiteAt(f, at, { windy: false, calm: true })), at, { windy: false, calm: true }).landed).toBe(true);
  });

  it('hangs on a string that sags a little from the bridge', () => {
    const kite = { x: KITE.hand.x - 30, y: 30 };
    const pts = stringPoints(KITE.hand, kite);
    expect(pts[0]).toEqual(KITE.hand);
    expect(pts[pts.length - 1]).toEqual(kite);
    const mid = pts[Math.floor(pts.length / 2)];
    // Below the straight line between the two ends.
    expect(mid.y).toBeGreaterThan((KITE.hand.y + kite.y) / 2);
  });

  it('is clicked where it is', () => {
    const at = { x: 40, y: 30 };
    expect(kiteHit(at, 40, 30)).toBe(true);
    expect(kiteHit(at, 46, 34)).toBe(true);
    expect(kiteHit(at, 60, 30)).toBe(false);
  });

  it('remembers the first kite of each spring', () => {
    expect(kiteTold('2027-03-14')).toBe('kite-2027');
    expect(kiteTold('2028-04-02')).toBe('kite-2028');
  });

  it('has its words in both languages', () => {
    for (const L of [en, zh]) {
      const K = (L.ui as unknown as { kites: { title: string; ask: string; no: string; names: Record<string, string>; up: string; down: string; in: string; flying: string; higher: string; lower: string; top: string; bottom: string; taken: string; grounded: string; first: string; again: string } }).kites;
      for (const k of KITES) expect(K.names[k]).toBeTruthy();
      for (const key of ['title', 'ask', 'no', 'up', 'down', 'in', 'flying', 'higher', 'lower', 'top', 'bottom', 'taken', 'grounded', 'first', 'again'] as const) expect(K[key]).toBeTruthy();
      expect(K.flying).toContain('{kite}');
    }
  });
});
