import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SFX } from '../app/renderer/audio/mix';
import { COLOURS, FIREWORKS, KINDS, endOf, fireworksOn, round, scheduled, shellAt, type Launch } from '../app/renderer/game/fireworks';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J45: on New Year's night fireworks go up over the river now and then, a trail rising and a burst of
// sparks, lighting the water a little. A click on the dock or the river sets off a round of your own.

const inSky = (x: number) => FIREWORKS.sky.some(([a, b]) => x >= a && x <= b);

describe('when the fireworks are out', () => {
  it('only on the new year festival, at night', () => {
    expect(fireworksOn('new_year', 'night')).toBe(true);
    for (const p of ['dawn', 'day', 'dusk'] as const) expect(fireworksOn('new_year', p)).toBe(false);
    for (const h of ['christmas', 'lantern', 'mid_autumn', null] as const) expect(fireworksOn(h, 'night')).toBe(false);
  });
});

describe('the fireworks the town sets off', () => {
  const hour = scheduled(0, 60 * 60 * 1000);

  it('go up at least once in every slot, in order, the same every time', () => {
    for (let s = 0; s < 600; s++) expect(hour.some((l) => l.at >= s * FIREWORKS.slotMs && l.at < (s + 1) * FIREWORKS.slotMs), `slot ${s}`).toBe(true);
    expect(hour.map((l) => l.at)).toEqual([...hour.map((l) => l.at)].sort((a, b) => a - b));
    expect(scheduled(0, 60 * 60 * 1000)).toEqual(hour);
  });

  it('a window split in two holds the same launches as the whole', () => {
    const a = scheduled(1_000_000, 1_031_234);
    const b = scheduled(1_031_234, 1_090_000);
    expect([...a, ...b]).toEqual(scheduled(1_000_000, 1_090_000));
    for (const l of a) expect(l.at).toBeLessThan(1_031_234);
  });

  it('burst over open sky, never behind a shop, in every shape and colour over an hour', () => {
    for (const l of hour) {
      expect(inSky(l.x), `x ${l.x}`).toBe(true);
      expect(l.y).toBeGreaterThanOrEqual(FIREWORKS.heights[0]);
      expect(l.y).toBeLessThanOrEqual(FIREWORKS.heights[1]);
    }
    expect(new Set(hour.map((l) => l.kind))).toEqual(new Set(KINDS));
    expect(new Set(hour.map((l) => l.colour)).size).toBe(COLOURS.length);
  });
});

describe('a round set off from the dock', () => {
  const rolls = [0.1, 0.5, 0.9, 0.3, 0.7, 0.2, 0.8, 0.4, 0.6, 0.05, 0.95, 0.35];
  const roll = () => rolls.shift() ?? 0.5;
  const r = round(5000, roll);

  it('is a few shells one after another, rising from the dock into the sky above it', () => {
    expect(r).toHaveLength(FIREWORKS.round.size);
    r.forEach((l, i) => {
      expect(l.at).toBe(5000 + i * FIREWORKS.round.gapMs);
      expect(l.fromX).toBe(FIREWORKS.round.dockX);
      expect(inSky(l.x)).toBe(true);
    });
    expect(new Set(r.map((l) => l.kind)).size).toBeGreaterThan(1);
  });
});

describe('one shell through its flight', () => {
  const shell = (kind: Launch['kind']): Launch => ({ at: 1000, fromX: 700, x: 680, y: 40, kind, colour: 2, seed: 7 });

  it('is nothing before it goes up or after it has faded', () => {
    expect(shellAt(shell('peony'), 999, false)).toBeNull();
    expect(shellAt(shell('peony'), endOf(shell('peony')), false)).toBeNull();
    expect(endOf(shell('willow'))).toBeGreaterThan(endOf(shell('ring')));
  });

  it('rises as a trail from the water, with no sparks yet and the river still dark', () => {
    const s = shellAt(shell('peony'), 1000 + FIREWORKS.riseMs / 2, false)!;
    expect(s.phase).toBe('rise');
    expect(s.sparks).toHaveLength(0);
    expect(s.glow).toBe(0);
    expect(s.trail.length).toBeGreaterThan(1);
    expect(s.trail[0].y).toBeGreaterThan(40);
    expect(s.trail[0].y).toBeLessThan(FIREWORKS.fromY);
    expect(s.trail[0].x).toBeGreaterThan(680);
    expect(s.trail[0].x).toBeLessThan(700);
  });

  it('bursts into sparks that spread and fade, and lights the water a little at first', () => {
    const at = 1000 + FIREWORKS.riseMs;
    const early = shellAt(shell('peony'), at + 100, false)!;
    const late = shellAt(shell('peony'), at + 1200, false)!;
    expect(early.phase).toBe('burst');
    expect(early.sparks.length).toBeGreaterThanOrEqual(12);
    expect(early.glow).toBeGreaterThan(0);
    expect(late.glow).toBe(0);
    const spread = (s: typeof early) => Math.max(...s.sparks.map((p) => Math.hypot(p.x - 680, p.y - 40)));
    expect(spread(late)).toBeGreaterThan(spread(early));
    expect(Math.max(...late.sparks.map((p) => p.alpha))).toBeLessThan(Math.max(...early.sparks.map((p) => p.alpha)));
    for (const p of early.sparks) expect(p.colour).toBe(COLOURS[2]);
  });

  it('a ring keeps its sparks all the same way out; a willow droops, gold, with trails', () => {
    const at = 1000 + FIREWORKS.riseMs + 500;
    const ring = shellAt(shell('ring'), at, false)!;
    const d = ring.sparks.map((p) => Math.hypot(p.x - 680, p.y - 40));
    expect(Math.max(...d) - Math.min(...d)).toBeLessThan(1);
    const w0 = shellAt(shell('willow'), at, false)!;
    const w1 = shellAt(shell('willow'), at + 1200, false)!;
    const mean = (s: typeof w0) => s.sparks.reduce((n, p) => n + p.y, 0) / s.sparks.length;
    expect(mean(w1)).toBeGreaterThan(mean(w0));
    expect(w0.trail.length).toBeGreaterThan(0);
    expect(ring.trail).toHaveLength(0);
    for (const p of w0.sparks) expect(p.colour).toBe(FIREWORKS.willowColour);
  });

  it('with less motion asked for, nothing flies: only a still glow on the water while it would have been out', () => {
    for (const t of [1200, 1000 + FIREWORKS.riseMs + 300, endOf(shell('peony')) - 1]) {
      const s = shellAt(shell('peony'), t, true)!;
      expect(s.sparks).toHaveLength(0);
      expect(s.trail).toHaveLength(0);
      expect(s.glow).toBe(FIREWORKS.calmGlow);
    }
  });
});

describe('the sound and the words', () => {
  it('a whistle and a boom, made by scripts/audio/fireworks.py', () => {
    for (const name of ['whistle', 'boom'] as const) {
      expect(SFX).toContain(name);
      expect(existsSync(`assets/audio/${name}.ogg`), name).toBe(true);
    }
  });

  it('lines for setting off a round, in both languages', () => {
    for (const L of [en, zh]) {
      const F = (L.ui as unknown as { fireworks: { set: string[]; calm: string } }).fireworks;
      expect(F.set.length).toBeGreaterThanOrEqual(3);
      expect(F.calm.length).toBeGreaterThan(0);
    }
    expect((zh.ui as unknown as { fireworks: { set: string[] } }).fireworks.set).toHaveLength((en.ui as unknown as { fireworks: { set: string[] } }).fireworks.set.length);
  });
});
