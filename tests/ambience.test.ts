import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ambience, FADE, LOOPS, type Hearing } from '../app/renderer/audio/ambience';
import { loopVolume, SFX } from '../app/renderer/audio/mix';
import { RIVER } from '../app/renderer/game/town';

// plan-2.0.md J20: the two streets each sound like themselves. The main street has its murmur; the river street has
// the water, louder the nearer the view is to the river. Rain patters harder over the water, the oars dip on the boat
// ride, and the ducks quack at the crusts.

const out = (x: number, more: Partial<Hearing> = {}): Hearing => ({ outside: true, x, room: 'cafe', sky: 'clear', period: 'day', riding: false, ...more });

describe('the sounds of the two streets', () => {
  it('has the water on the river street and the murmur on the main street, crossing at the bridge', () => {
    const far = ambience(out(200));
    expect(far.water).toBe(0);
    expect(far.street).toBeGreaterThan(0);
    const river = ambience(out(RIVER.x + 300));
    expect(river.water).toBe(1);
    expect(river.street).toBe(0);
    const near = ambience(out(RIVER.x - FADE / 2));
    expect(near.water).toBeGreaterThan(0);
    expect(near.water).toBeLessThan(1);
    expect(near.street).toBeGreaterThan(0);
    expect(near.street).toBeLessThan(far.street);
    // Nearer the river, louder the water.
    expect(ambience(out(RIVER.x - FADE / 4)).water).toBeGreaterThan(near.water);
  });

  it('is quieter at night, and has no rain on a dry day', () => {
    expect(ambience(out(200, { period: 'night' })).street).toBeLessThan(ambience(out(200)).street);
    expect(ambience(out(RIVER.x + 300, { period: 'night' })).water).toBeLessThan(1);
    expect(ambience(out(200)).rain).toBe(0);
  });

  it('patters harder with rain over the water', () => {
    for (const sky of ['rain', 'storm'] as const) {
      const main = ambience(out(200, { sky })).rain;
      const river = ambience(out(RIVER.x + 300, { sky })).rain;
      expect(main, sky).toBeGreaterThan(0);
      expect(river, sky).toBeGreaterThan(main);
    }
    expect(ambience(out(200, { sky: 'snow' })).rain).toBe(0);
  });

  it('indoors: only the shops on the river street hear the water, and the rain on the windows', () => {
    const cafe = ambience({ ...out(0), outside: false, room: 'cafe', sky: 'rain' });
    expect(cafe.water).toBe(0);
    expect(cafe.street).toBe(0);
    expect(cafe.rain).toBeGreaterThan(0);
    expect(cafe.rain).toBeLessThan(ambience(out(200, { sky: 'rain' })).rain);
    for (const room of ['flowershop', 'bookshop'] as const) {
      const r = ambience({ ...out(0), outside: false, room });
      expect(r.water, room).toBeGreaterThan(0);
      expect(r.water, room).toBeLessThan(0.5);
    }
  });

  it('dips the oars on the boat ride, on the water', () => {
    const ride = ambience(out(0, { riding: true }));
    expect(ride.oars).toBeGreaterThan(0);
    expect(ride.water).toBe(1);
    expect(ride.street).toBe(0);
    expect(ambience(out(RIVER.x + 300)).oars).toBe(0);
  });

  it('follows the volume, and is silent when muted or serious', () => {
    const s = { volume: 70, muted: false, serious: false, period: 'day' as const };
    expect(loopVolume(1, s)).toBeGreaterThan(loopVolume(0.5, s));
    expect(loopVolume(1, { ...s, volume: 35 })).toBeCloseTo(loopVolume(1, s) / 2);
    expect(loopVolume(1, { ...s, muted: true })).toBe(0);
    expect(loopVolume(1, { ...s, serious: true })).toBe(0);
    expect(loopVolume(0, s)).toBe(0);
  });

  it('has a sound file for every loop and for the ducks', () => {
    expect(SFX).toContain('quack');
    for (const name of [...LOOPS, 'quack']) expect(existsSync(`assets/audio/${name}.ogg`), name).toBe(true);
  });
});
