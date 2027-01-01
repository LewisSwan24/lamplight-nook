import { describe, expect, it } from 'vitest';
import { moonAt, nextMoon, phaseOf } from '../app/shared/moon';

describe('the moon over the bridge (K165)', () => {
  // Eclipses, whose times are well known: of the moon when it is full, of the sun when it is new.
  it.each([
    ['full', '2025-09-07T18:09Z'], ['full', '2026-03-03T11:38Z'], ['full', '2026-08-28T04:18Z'],
    ['new', '2026-02-17T12:01Z'], ['new', '2026-08-12T17:37Z'], ['new', '2027-08-02T10:05Z'],
  ] as const)('is %s at %s, to within half an hour', (what, when) => {
    const at = Date.parse(when);
    expect(Math.abs(nextMoon(at - 3 * 86_400_000, what).getTime() - at)).toBeLessThan(30 * 60_000);
  });
  it('goes round once from new to new, and is said by its shape', () => {
    let last = 0;
    for (let t = Date.parse('2026-08-12T18:30Z'); t < Date.parse('2026-09-10T00:00Z'); t += 6 * 3_600_000) { expect(moonAt(t)).toBeGreaterThan(last); last = moonAt(t); }
    expect(last).toBeLessThan(1);
    expect([phaseOf(Date.parse('2026-08-28T04:00Z')), phaseOf(Date.parse('2026-08-12T18:00Z'))]).toEqual(['full', 'new']);
  });
});
