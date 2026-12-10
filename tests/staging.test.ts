import { describe, expect, it } from 'vitest';
import { CAST, SHOWS, showAt, showFor, showPlan, showTold, SHOW_LINES } from '../app/renderer/game/staging';
import { CAMERA_W, cameraFor, RIVER } from '../app/renderer/game/town';
import { TOWER_STAGES } from '../app/shared/tower';
import en from '../locales/en.json';
import zh from '../locales/zh-CN.json';

// plan-2.0.md J22: each step the year's story mends the tower is played out on the street once: the view goes over,
// the neighbours walk up, say their piece while the new part goes on, and walk off. A click or a key cuts it short.

const TOWER_MID = RIVER.tower.x + 28;

describe('the tower being mended, on the street', () => {
  it('has a scene for each step after the stopped old tower, told once', () => {
    expect(SHOWS).toEqual(TOWER_STAGES.slice(1));
    expect(showFor('stopped', 'scaffold')).toBe('scaffold');
    expect(showFor('roof', 'face')).toBe('face');
    // Skipping steps (a long time away), the last one is played; going nowhere or back, none.
    expect(showFor('stopped', 'roof')).toBe('roof');
    expect(showFor('roof', 'roof')).toBeNull();
    expect(showFor('lit', 'roof')).toBeNull();
    expect(new Set(SHOWS.map(showTold)).size).toBe(SHOWS.length);
  });

  it('pans the view over to the tower first', () => {
    const plan = showPlan('scaffold', 100);
    expect(showAt(plan, 0).camera).toBe(100);
    const there = showAt(plan, plan.ms / 2).camera;
    expect(there).toBe(cameraFor(TOWER_MID));
    expect(TOWER_MID).toBeGreaterThan(there);
    expect(TOWER_MID).toBeLessThan(there + CAMERA_W);
  });

  it('brings the cast up to the tower, facing it while it is mended, and off again', () => {
    for (const show of SHOWS) {
      const plan = showPlan(show, 0);
      const cast = CAST[show];
      expect(cast.length, show).toBeGreaterThanOrEqual(3);
      const start = showAt(plan, 0);
      const cam = cameraFor(TOWER_MID);
      // Off the edges of the view to begin with.
      for (const p of start.people) expect(p.x < cam || p.x > cam + CAMERA_W, `${show} ${p.who}`).toBe(true);
      const mid = showAt(plan, plan.reveal.at + plan.reveal.ms / 2);
      expect(mid.people.map((p) => p.who), show).toEqual([...cast]);
      for (const p of mid.people) {
        expect(p.walking, `${show} ${p.who}`).toBe(false);
        expect(p.facing, `${show} ${p.who}`).toBe('up');
        expect(Math.abs(p.x - TOWER_MID), `${show} ${p.who}`).toBeLessThan(60);
      }
      // Not on top of one another.
      const xs = mid.people.map((p) => p.x).sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) expect(xs[i] - xs[i - 1], show).toBeGreaterThanOrEqual(10);
      const end = showAt(plan, plan.ms);
      expect(end.done, show).toBe(true);
      expect(end.people, show).toEqual([]);
    }
  });

  it('puts the new part on while they watch, and says each line in turn', () => {
    const plan = showPlan('roof', 0);
    expect(showAt(plan, plan.reveal.at - 1).reveal).toBe(0);
    expect(showAt(plan, plan.reveal.at + plan.reveal.ms / 2).reveal).toBeCloseTo(0.5, 1);
    expect(showAt(plan, plan.reveal.at + plan.reveal.ms).reveal).toBe(1);
    const said = new Set<number>();
    for (let t = 0; t <= plan.ms; t += 100) {
      const line = showAt(plan, t).line;
      if (line !== null) said.add(line);
    }
    expect([...said].sort()).toEqual([...Array(SHOW_LINES).keys()]);
    expect(showAt(plan, 0).line).toBeNull();
  });

  it('strikes the bell for the first time only when it is lit', () => {
    expect(showPlan('lit', 0).strike).not.toBeNull();
    for (const show of SHOWS.filter((s) => s !== 'lit')) expect(showPlan(show, 0).strike, show).toBeNull();
    const plan = showPlan('lit', 0);
    expect(showAt(plan, plan.strike! - 1).struck).toBe(false);
    expect(showAt(plan, plan.strike!).struck).toBe(true);
  });

  it('has the lines in both languages, each by someone in the cast', () => {
    for (const L of [en, zh]) {
      const shows = (L.ui as unknown as { shows: Record<string, { skip: string } & Record<string, { who: string; text: string }[]>> }).shows;
      expect(shows.skip).toBeTruthy();
      for (const show of SHOWS) {
        const lines = shows[show] as unknown as { who: string; text: string }[];
        expect(lines, show).toHaveLength(SHOW_LINES);
        for (const l of lines) {
          expect(CAST[show], `${show} ${l.who}`).toContain(l.who);
          expect(l.text.length, show).toBeGreaterThan(0);
        }
      }
    }
  });
});
