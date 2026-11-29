import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CANVAS } from '../app/renderer/game/layout';
import { BANK_W, calmScroll, LOOK_X, RIDE_STOPS, rideLine, rideOpening, rideScroll, STOP_SPANS, stopAt } from '../app/renderer/game/ride';
import { LOCALES } from '../app/shared/i18n';

// plan-2.0.md J30: at dawn or dusk the old angler rows you from the dock up the river, past the backs of both streets to
// the cafe's, and says a word at each; the festival's lanterns or dragon boat are out on the water when they are.

const plain = { season: 'summer' as const, holiday: null, sky: 'clear' as const };
const centre = (id: (typeof RIDE_STOPS)[number]) => STOP_SPANS[id][0] + STOP_SPANS[id][1] / 2;

describe('the way', () => {
  it('goes from the dock to the cafe, each shop\'s back further along the bank than the one before', () => {
    expect(RIDE_STOPS[0]).toBe('dock');
    expect(RIDE_STOPS.at(-1)).toBe('cafe');
    for (const [a, b] of RIDE_STOPS.slice(1).map((s, i) => [RIDE_STOPS[i], s] as const)) expect(STOP_SPANS[b][0], `${a} then ${b}`).toBeLessThan(STOP_SPANS[a][0]);
    for (const id of RIDE_STOPS) expect(STOP_SPANS[id][0] + STOP_SPANS[id][1]).toBeLessThanOrEqual(BANK_W);
  });

  it('starts looking at the dock and ends looking at the cafe, the bank going by one way only', () => {
    expect(stopAt(rideScroll(0) + LOOK_X)).toBe('dock');
    expect(stopAt(rideScroll(1) + LOOK_X)).toBe('cafe');
    expect(Math.abs(rideScroll(0) + LOOK_X - centre('dock'))).toBeLessThanOrEqual(1);
    expect(Math.abs(rideScroll(1) + LOOK_X - centre('cafe'))).toBeLessThanOrEqual(1);
    let last = Infinity;
    for (let p = 0; p <= 1; p += 0.05) {
      const s = rideScroll(p);
      expect(s).toBeLessThan(last);
      expect(s).toBeGreaterThanOrEqual(0);
      expect(s + CANVAS.width).toBeLessThanOrEqual(BANK_W);
      last = s;
    }
    // Every stop comes into view on the way.
    const seen = new Set<string>();
    for (let p = 0; p <= 1; p += 0.002) seen.add(stopAt(rideScroll(p) + LOOK_X) ?? '');
    for (const id of RIDE_STOPS) expect(seen.has(id), id).toBe(true);
  });

  it('with less motion, stops at each in turn, looking straight at it', () => {
    RIDE_STOPS.forEach((id, i) => {
      expect(stopAt(calmScroll(i) + LOOK_X)).toBe(id);
      expect(calmScroll(i)).toBeGreaterThanOrEqual(0);
      expect(calmScroll(i) + CANVAS.width).toBeLessThanOrEqual(BANK_W);
    });
  });
});

describe('the day on the river', () => {
  it('opens with the festival when there is one on the water', () => {
    expect(rideOpening(plain, 'dusk')).toBeNull();
    expect(rideOpening({ ...plain, season: 'winter', holiday: 'lantern' }, 'dusk')).toBe('lantern');
    expect(rideOpening({ ...plain, season: 'autumn', holiday: 'mid_autumn' }, 'dusk')).toBe('moon');
    expect(rideOpening({ ...plain, holiday: 'dragon_boat' }, 'dawn')).toBe('dragon');
    expect(rideOpening({ ...plain, holiday: 'lantern' }, 'dawn')).toBeNull();
  });

  it('says the dawn line at dawn and the evening one at dusk', () => {
    const lines = { dock: ['a', 'b'] } as unknown as Record<(typeof RIDE_STOPS)[number], [string, string]>;
    expect(rideLine('dock', 'dawn', lines)).toBe('a');
    expect(rideLine('dock', 'dusk', lines)).toBe('b');
  });
});

describe('the words and the pictures', () => {
  it('has the angler\'s words for every stop, dawn and dusk, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const R = (L.ui as Record<string, unknown>).ride as Record<string, unknown>;
      for (const k of ['offer', 'go', 'no', 'off', 'end']) expect(R?.[k], `${lang} ride.${k}`).toBeTruthy();
      for (const k of ['lantern', 'moon', 'dragon']) expect((R.festival as Record<string, string>)[k], `${lang} festival.${k}`).toBeTruthy();
      for (const id of RIDE_STOPS) {
        const two = (R.stops as Record<string, string[]>)[id];
        expect(two, `${lang} ${id}`).toHaveLength(2);
        for (const line of two) expect(line.length, `${lang} ${id}: ${line}`).toBeLessThanOrEqual(lang === 'en' ? 60 : 24);
      }
    }
  });

  it('draws the far bank, its lights, the boat rowing and the reeds', () => {
    const { frames, stops } = JSON.parse(readFileSync('assets/sprites/ride.json', 'utf8')) as { frames: Record<string, number[]>; stops: Record<string, number[]> };
    expect(frames.bank[2]).toBe(BANK_W);
    expect(frames.lights.slice(2)).toEqual(frames.bank.slice(2));
    for (const f of ['rideboat-0', 'rideboat-1', 'reeds']) expect(frames[f], f).toHaveLength(4);
    expect(Object.keys(stops).sort()).toEqual([...RIDE_STOPS].sort());
  });
});
