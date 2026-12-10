import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { riversideAt, SPOTS } from '../app/renderer/game/riverside';
import { build, canStart, SNOWMAN_AT, SNOWMAN_STEPS, snowmanFrame, snowmanSpot, standing } from '../app/renderer/game/snowman';
import { RIVER } from '../app/renderer/game/town';

// plan-2.0.md J43: on a snowy day you can build a snowman on the river street's bank, where the first wildflowers are.
// Each click adds a step: the big ball, the head, coal eyes and a carrot nose, the scarf. It stands while the snow lasts
// that day; once the sky turns or the day changes it is gone.

describe('building a snowman', () => {
  it('starts only in the snow, by daylight', () => {
    for (const period of ['dawn', 'day', 'dusk'] as const) expect(canStart('snow', period), period).toBe(true);
    expect(canStart('snow', 'night')).toBe(false);
    for (const sky of ['clear', 'rain', 'storm', 'fog', 'wind'] as const) expect(canStart(sky, 'day'), sky).toBe(false);
  });

  it('adds one step a click, up to the scarf', () => {
    let s = build(null, '2026-12-20');
    expect(s).toEqual({ day: '2026-12-20', step: 1 });
    for (let i = 2; i <= SNOWMAN_STEPS; i++) {
      s = build(s, '2026-12-20');
      expect(s.step).toBe(i);
    }
    expect(SNOWMAN_STEPS).toBe(4);
    expect(build(s, '2026-12-20').step).toBe(SNOWMAN_STEPS);
  });

  it('stands while it snows the same day, and is gone once the sky turns or the day changes', () => {
    const s = { day: '2026-12-20', step: 3 };
    expect(standing(s, '2026-12-20', 'snow')).toEqual(s);
    expect(standing(s, '2026-12-20', 'clear')).toBeNull();
    expect(standing(s, '2026-12-21', 'snow')).toBeNull();
    expect(standing(null, '2026-12-20', 'snow')).toBeNull();
    // A new one the next snowy day starts from the ball again.
    expect(build(standing(s, '2026-12-21', 'snow'), '2026-12-21')).toEqual({ day: '2026-12-21', step: 1 });
  });

  it('stands on the first wildflowers by the bench, and only that patch builds it', () => {
    const first = SPOTS.find((p) => p.id === 'wildflowers')!;
    const last = SPOTS.filter((p) => p.id === 'wildflowers').at(-1)!;
    expect(snowmanSpot(first.x + first.w / 2)).toBe(true);
    expect(snowmanSpot(last.x + last.w / 2)).toBe(false);
    expect(RIVER.x + SNOWMAN_AT.x).toBeGreaterThanOrEqual(first.x);
    expect(RIVER.x + SNOWMAN_AT.x).toBeLessThan(first.x + first.w);
    // Its feet on the bank, inside the patch a click finds.
    expect(riversideAt(RIVER.x + SNOWMAN_AT.x, SNOWMAN_AT.y - 4, false)).toBe('wildflowers');
  });
});

describe('its pictures and words', () => {
  const sheet = JSON.parse(readFileSync('assets/sprites/snowman.json', 'utf8')) as { frames: Record<string, number[]> };

  it('has a picture for each step, the head making it taller', () => {
    expect(existsSync('assets/sprites/snowman.png')).toBe(true);
    const frames = Array.from({ length: SNOWMAN_STEPS }, (_, i) => snowmanFrame(i + 1));
    for (const f of frames) expect(sheet.frames[f], f).toBeTruthy();
    const [ball, head] = frames.map((f) => sheet.frames[f][3]);
    expect(head).toBeGreaterThan(ball);
  });

  it('says a line for each step and has words for the card and the finished snowman, in every language', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const S = (L.ui as unknown as { snowman: { title: string; ask: string; yes: string; no: string; steps: string[]; done: { plain: string[]; night: string } } }).snowman;
      expect(S, lang).toBeTruthy();
      expect(S.steps, lang).toHaveLength(SNOWMAN_STEPS);
      for (const k of ['title', 'ask', 'yes', 'no'] as const) expect(S[k], `${lang} ${k}`).toBeTruthy();
      expect(S.done.plain.length, lang).toBeGreaterThanOrEqual(2);
      expect(S.done.night, lang).toBeTruthy();
    }
  });
});
