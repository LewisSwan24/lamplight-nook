import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { riverOut, riverThings, WATER, type Thing } from '../app/renderer/game/riverlife';
import type { Outside } from '../app/renderer/game/streetdecor';
import { RIVER } from '../app/renderer/game/town';

// plan-2.0.md J21: the river through the year. Petals drift down it in spring, lotus leaves lie by the banks in summer,
// fallen leaves float in autumn, and once it freezes over in winter people skate on it by day.

const sky = (season: Outside['season'], more: Partial<Outside> = {}): Outside => ({ season, holiday: null, sky: 'clear', ...more });
const kinds = (things: Thing[], kind: string) => things.filter((t) => t.kind === kind);
const frames = (JSON.parse(readFileSync('assets/sprites/river-life.json', 'utf8')) as { frames: Record<string, number[]> }).frames;

describe('the river through the year', () => {
  it('carries what the season brings', () => {
    expect(riverOut(sky('spring'), 'day').season).toBe('petals');
    expect(riverOut(sky('summer'), 'day').season).toBe('pads');
    expect(riverOut(sky('autumn'), 'day').season).toBe('leaves');
    expect(riverOut(sky('winter'), 'day').season).toBeNull();
    expect(riverOut(sky('winter', { sky: 'snow' }), 'day').season).toBe('skaters');
    // Nobody skates in the dark.
    expect(riverOut(sky('winter', { sky: 'snow' }), 'night').season).toBeNull();
  });

  it('floats the spring petals and the autumn leaves down the river, on the water', () => {
    for (const [season, kind] of [['spring', 'petal'], ['autumn', 'leaf']] as const) {
      const out = riverOut(sky(season), 'day');
      const a = kinds(riverThings(10_000, out, false), kind);
      const b = kinds(riverThings(20_000, out, false), kind);
      expect(a.length, season).toBeGreaterThanOrEqual(6);
      expect(a.map((t) => t.x), season).not.toEqual(b.map((t) => t.x));
      for (const t of [...a, ...b]) {
        expect(t.x, season).toBeGreaterThanOrEqual(WATER.left);
        expect(t.x, season).toBeLessThanOrEqual(RIVER.width);
        expect(t.y, season).toBeGreaterThan(WATER.top);
        expect(t.y, season).toBeLessThanOrEqual(WATER.bottom);
      }
      // Less motion: they rest.
      expect(kinds(riverThings(10_000, out, true), kind)).toEqual(kinds(riverThings(20_000, out, true), kind));
    }
  });

  it('lays the summer lotus leaves still by the banks, a few in flower, among the ducks', () => {
    const out = riverOut(sky('summer'), 'day');
    const pads = kinds(riverThings(5_000, out, false), 'pad');
    expect(pads.length).toBeGreaterThanOrEqual(6);
    expect(pads).toEqual(kinds(riverThings(50_000, out, false), 'pad'));
    expect(pads.some((p) => p.frame === 1)).toBe(true);
    expect(kinds(riverThings(5_000, out, false), 'duck').length).toBeGreaterThan(0);
  });

  it('has two skaters gliding on the ice by day, and nothing else on it', () => {
    const out = riverOut(sky('winter', { sky: 'snow' }), 'day');
    const a = riverThings(3_000, out, false);
    expect(kinds(a, 'skater')).toHaveLength(2);
    expect(a.every((t) => t.kind === 'skater')).toBe(true);
    const b = kinds(riverThings(6_000, out, false), 'skater');
    expect(b.map((t) => t.x)).not.toEqual(kinds(a, 'skater').map((t) => t.x));
    for (const t of b) expect(t.y).toBeLessThanOrEqual(WATER.bottom);
  });

  it('has nothing of the season out in a plain winter, and petals still in the spring rain', () => {
    expect(riverThings(5_000, riverOut(sky('winter'), 'day'), false).filter((t) => ['petal', 'pad', 'leaf', 'skater'].includes(t.kind))).toEqual([]);
    expect(kinds(riverThings(5_000, riverOut(sky('spring', { sky: 'rain' }), 'day'), false), 'petal').length).toBeGreaterThan(0);
  });

  it('has a picture for each', () => {
    for (const f of ['petal-0', 'petal-1', 'petal-2', 'pad-0', 'pad-1', 'leaf-0', 'leaf-1', 'skater-0', 'skater-1']) expect(frames[f], f).toBeTruthy();
  });
});
