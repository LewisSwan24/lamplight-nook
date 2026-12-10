import { describe, expect, it } from 'vitest';
import { BOATS, MOON, RACE, RIDDLES, momentOf, moonAt, raceAt, racePlan, riddleOrder } from '../app/renderer/game/festivals';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J25: small things at the festivals. On the lantern festival evening the river street's lamps carry riddle
// lanterns to guess; on the dragon boat festival three boats race down the river and you guess which wins; at
// mid-autumn the moon rises over the bridge and mooncakes go on the bench.

describe('the festivals on the river street', () => {
  it('each has its hour', () => {
    expect(momentOf('lantern', 'dusk')).toBe('riddles');
    expect(momentOf('lantern', 'night')).toBe('riddles');
    expect(momentOf('lantern', 'day')).toBeNull();
    expect(momentOf('dragon_boat', 'day')).toBe('race');
    expect(momentOf('dragon_boat', 'dawn')).toBe('race');
    expect(momentOf('dragon_boat', 'night')).toBeNull();
    expect(momentOf('mid_autumn', 'night')).toBe('moon');
    expect(momentOf('mid_autumn', 'day')).toBeNull();
    expect(momentOf('christmas', 'night')).toBeNull();
    expect(momentOf(null, 'night')).toBeNull();
  });

  it('asks every riddle once a night, starting somewhere new each year', () => {
    const order = riddleOrder('2027-02-20');
    expect([...order].sort((a, b) => a - b)).toEqual(Array.from({ length: RIDDLES }, (_, i) => i));
    expect(riddleOrder('2027-02-20')).toEqual(order);
    const starts = new Set(['2026-03-03', '2027-02-20', '2028-02-09', '2029-02-27', '2030-02-17'].map((d) => riddleOrder(d)[0]));
    expect(starts.size).toBeGreaterThan(1);
  });

  it('has the riddles in both languages, each with one right answer among three', () => {
    for (const L of [en, zh]) {
      const list = (L.ui as unknown as { festivals: { riddles: { list: { q: string; options: string[]; answer: number }[] } } }).festivals.riddles.list;
      expect(list).toHaveLength(RIDDLES);
      for (const r of list) {
        expect(r.q).toBeTruthy();
        expect(r.options).toHaveLength(3);
        expect(new Set(r.options).size).toBe(3);
        expect(r.answer).toBeGreaterThanOrEqual(0);
        expect(r.answer).toBeLessThan(3);
      }
    }
  });

  it('races three boats, the one the roll picks first home, all of them going only forward', () => {
    for (const [roll, winner] of [[0.1, 'red'], [0.5, 'yellow'], [0.9, 'blue']] as const) {
      const plan = racePlan(() => roll);
      expect(plan.winner).toBe(winner);
      let last = raceAt(plan, 0);
      expect(last.boats.map((b) => b.x)).toEqual(BOATS.map(() => RACE.from));
      expect(last.first).toBeNull();
      for (let t = 100; t <= plan.ms + 4000; t += 100) {
        const now = raceAt(plan, t);
        now.boats.forEach((b, i) => expect(b.x).toBeGreaterThanOrEqual(last.boats[i].x));
        if (now.first) expect(now.first).toBe(winner);
        last = now;
      }
      expect(last.first).toBe(winner);
      expect(last.done).toBe(true);
      expect(last.boats.every((b) => b.x === RACE.to)).toBe(true);
      // Each boat in its own lane.
      expect(new Set(last.boats.map((b) => b.y)).size).toBe(3);
    }
  });

  it('brings the moon up over the trees and keeps it there', () => {
    expect(moonAt(0, false).y).toBe(MOON.from);
    expect(moonAt(0, false).alpha).toBe(0);
    expect(moonAt(MOON.riseMs / 2, false).y).toBeLessThan(MOON.from);
    expect(moonAt(MOON.riseMs * 3, false)).toEqual({ x: MOON.x, y: MOON.to, alpha: 1 });
    // With less motion asked for it is up already.
    expect(moonAt(0, true)).toEqual({ x: MOON.x, y: MOON.to, alpha: 1 });
  });

  it('has its words in both languages', () => {
    for (const L of [en, zh]) {
      const F = (L.ui as unknown as { festivals: Record<string, Record<string, unknown>> }).festivals;
      for (const k of ['title', 'right', 'wrong', 'next', 'done']) expect(F.riddles[k], k).toBeTruthy();
      for (const k of ['ask', 'start', 'won', 'lost', 'boats']) expect(F.race[k], k).toBeTruthy();
      for (const b of BOATS) expect((F.race.boats as Record<string, string>)[b]).toBeTruthy();
      for (const k of ['ask', 'lay', 'no', 'laid']) expect(F.moon[k], k).toBeTruthy();
    }
  });
});
