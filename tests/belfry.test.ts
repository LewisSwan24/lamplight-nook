import { describe, expect, it } from 'vitest';
import {
  BELL_SWING_MS, bellHung, BELFRY_THINGS, canEnter, climb, FLOOR_H, FLOORS, floorLine, floorOf, floorScroll, gearFrame, INSIDE_H,
  insideAt, insideLine, insideLook, lightsOn, pendulumAngle, SPOTS, thingFloor, works, type BelfryStrings,
} from '../app/renderer/game/belfry';
import { CANVAS } from '../app/renderer/game/layout';
import { LOCALES } from '../app/shared/i18n';
import { TOWER_STAGES } from '../app/shared/tower';

// plan-2.0.md J17: the clock tower can be gone into once the scaffolding is up. Three floors, the door at the bottom,
// the works in the middle, the bell at the top; each as far mended as the tower is. Once mended, the gears turn, the
// pendulum swings and the bell strikes the hour where you can see it.

describe('the floors', () => {
  it('stand one above the other, the door at the bottom, each a picture high', () => {
    expect(FLOORS).toEqual(['ground', 'works', 'bell']);
    expect(FLOOR_H).toBe(CANVAS.height);
    expect(INSIDE_H).toBe(FLOOR_H * 3);
    expect(floorScroll('ground')).toBe(INSIDE_H - CANVAS.height);
    expect(floorScroll('bell')).toBe(0);
    expect(floorScroll('works')).toBe(FLOOR_H);
    for (const f of FLOORS) expect(floorOf(floorScroll(f) + CANVAS.height / 2)).toBe(f);
  });

  it('go up and down the stairs, no further than the bell or the door', () => {
    expect(climb('ground', 1)).toBe('works');
    expect(climb('works', 1)).toBe('bell');
    expect(climb('bell', 1)).toBe('bell');
    expect(climb('bell', -1)).toBe('works');
    expect(climb('ground', -1)).toBe('ground');
  });
});

describe('going in', () => {
  it('is boarded up until the scaffolding goes up', () => {
    expect(canEnter('stopped')).toBe(false);
    for (const s of TOWER_STAGES.slice(1)) expect(canEnter(s), s).toBe(true);
  });

  it('turns the works and hangs the bell from the fifth look, as outside', () => {
    expect(TOWER_STAGES.filter(works)).toEqual(['hands', 'lit']);
    expect(TOWER_STAGES.filter(bellHung)).toEqual(['hands', 'lit']);
  });

  it('lights the string of bulbs after dark, once it is lit', () => {
    expect(lightsOn('lit', 'night')).toBe(true);
    expect(lightsOn('lit', 'dusk')).toBe(true);
    expect(lightsOn('lit', 'day')).toBe(false);
    expect(lightsOn('hands', 'night')).toBe(false);
  });

  it('looks different at every hour: the sky through the openings, the stone, and the bulbs', () => {
    const looks = (['dawn', 'day', 'dusk', 'night'] as const).map((p) => insideLook('lit', p));
    expect(new Set(looks.map((l) => l.sky.top)).size).toBe(4);
    expect(looks.map((l) => l.tint === 0xffffff)).toEqual([true, true, false, false]);
    expect(looks[2].tint).not.toBe(looks[3].tint);
    expect(looks.map((l) => l.lights)).toEqual([false, false, true, true]);
    expect(insideLook('hands', 'night').lights).toBe(false);
  });
});

describe('the works', () => {
  it('tick a quarter of a tooth on each beat, the meshing gears the other way, and stand still while stopped', () => {
    expect([0, 1000, 2000, 3000, 4000].map((t) => gearFrame(t, 1, true))).toEqual([0, 1, 2, 3, 0]);
    expect([0, 1000, 2000, 3000].map((t) => gearFrame(t, -1, true))).toEqual([0, 3, 2, 1]);
    expect(gearFrame(2500, 1, false)).toBe(0);
  });

  it('swing the pendulum one way and back every two seconds, and hang it straight while stopped', () => {
    expect(pendulumAngle(0, true)).toBeCloseTo(0);
    expect(pendulumAngle(500, true)).toBeGreaterThan(8);
    expect(pendulumAngle(1500, true)).toBeLessThan(-8);
    expect(pendulumAngle(2000, true)).toBeCloseTo(0);
    expect(pendulumAngle(500, false)).toBe(0);
  });

  it('swing the bell once a stroke, as the sound strikes', () => {
    expect(BELL_SWING_MS).toBe(1800);
  });
});

describe('what can be clicked', () => {
  it('stands on its own floor, in the picture', () => {
    expect(new Set(SPOTS.map((s) => s.id))).toEqual(new Set(BELFRY_THINGS));
    for (const s of SPOTS) {
      const top = floorScroll(thingFloor(s.id));
      expect(s.y, s.id).toBeGreaterThanOrEqual(top);
      expect(s.y + s.h, s.id).toBeLessThanOrEqual(top + FLOOR_H);
      expect(s.x).toBeGreaterThanOrEqual(0);
      expect(s.x + s.w).toBeLessThanOrEqual(CANVAS.width);
      expect(insideAt(s.x + s.w / 2, s.y + s.h / 2), s.id).toBe(s.id);
    }
    expect(insideAt(1, 1)).toBeNull();
  });
});

describe('the lines', () => {
  for (const [lang, L] of Object.entries(LOCALES)) {
    const B = (L as unknown as { ui: { belfry: BelfryStrings } }).ui.belfry;
    const zh = lang.startsWith('zh');
    const fits = (t: string) => (zh ? [...t].length <= 20 : t.length <= 44 && (t.match(/!/g) ?? []).length <= 1);

    it(`${lang}: has a word for each floor in each look, and one for each thing in each look`, () => {
      for (const f of FLOORS) for (const s of TOWER_STAGES.slice(1)) expect(fits(floorLine(f, s, B)), `${f} ${s}`).toBe(true);
      for (const id of BELFRY_THINGS) {
        expect(B.things[id].plain.length, id).toBeGreaterThanOrEqual(2);
        for (const s of TOWER_STAGES.slice(1)) expect(fits(insideLine(id, s, 0, B)), `${id} ${s}`).toBe(true);
        for (const t of B.things[id].plain) expect(fits(t), t).toBe(true);
      }
      for (const t of [B.offer, B.go, B.no, B.up, B.down, B.out, B.rang, B.quiet]) expect(fits(t), t).toBe(true);
    });

    it(`${lang}: says the look's own line first, then goes round the plain ones`, () => {
      const T = B.things.gears;
      expect(insideLine('gears', 'scaffold', 0, B)).toBe(T.scaffold);
      expect(insideLine('gears', 'scaffold', 1, B)).toBe(T.plain[0]);
      expect(insideLine('gears', 'scaffold', 2, B)).toBe(T.plain[1]);
      expect(insideLine('gears', 'lit', 0, B)).toBe(T.lit);
    });
  }
});
