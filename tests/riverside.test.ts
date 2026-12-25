import { describe, expect, it } from 'vitest';
import life from '../assets/sprites/river-life.json';
import { HOLIDAYS } from '../app/shared/holidays';
import { LOCALES } from '../app/shared/i18n';
import { TOWER_STAGES } from '../app/shared/tower';
import { anglerOut, RIVERSIDE, riversideAt, riversideLine, SPOTS, type RiversideCtx, type RiversideStrings } from '../app/renderer/game/riverside';
import { DECOR } from '../app/renderer/game/streetdecor';
import { frontAt, RIVER } from '../app/renderer/game/town';

// plan-2.0.md J15: the river street's things answer a click, like the things in a shop, and the street dresses for the
// seasons and the festivals like the first one. A dock at the far end, and an old angler on it at dawn and dusk.

const middle = (s: (typeof SPOTS)[number]) => [s.x + s.w / 2, s.y + s.h / 2] as const;
const ctx = (over: Partial<RiversideCtx> = {}): RiversideCtx => ({
  season: 'summer', holiday: null, sky: 'clear', period: 'day', tower: 'stopped', angler: false, turn: 0, ...over,
});

describe('what can be clicked on the river street', () => {
  it('is every thing on it, each where it is drawn on the river street, the angler only while out', () => {
    expect([...new Set(SPOTS.map((s) => s.id))].sort()).toEqual([...RIVERSIDE].sort());
    for (const s of SPOTS) {
      expect(s.x, s.id).toBeGreaterThanOrEqual(RIVER.x);
      expect(s.x + s.w, s.id).toBeLessThanOrEqual(RIVER.x + RIVER.width);
      const [x, y] = middle(s);
      expect(riversideAt(x, y, s.id === 'angler', s.id === 'stage'), s.id).toBe(s.id);
    }
    const angler = SPOTS.find((s) => s.id === 'angler')!;
    expect(riversideAt(...middle(angler), false)).toBe('dock');
    // Nothing on the first street, and the doors still open their shops.
    expect(riversideAt(100, 130, true)).toBeNull();
    const door = (id: 'flowershop' | 'bookshop') => { const s = RIVER.x + (id === 'flowershop' ? 192 : 432); return [s, 110] as const; };
    for (const id of ['flowershop', 'bookshop'] as const) {
      expect(riversideAt(...door(id), true), id).toBeNull();
      expect(frontAt(...door(id)), id).toBe(id);
    }
  });

  it('has the old angler out on the dock at dawn and dusk, when it is dry', () => {
    expect(anglerOut('dawn', 'clear')).toBe(true);
    expect(anglerOut('dusk', 'fog')).toBe(true);
    expect(anglerOut('day', 'clear')).toBe(false);
    expect(anglerOut('night', 'clear')).toBe(false);
    for (const sky of ['rain', 'snow', 'storm'] as const) expect(anglerOut('dusk', sky), sky).toBe(false);
  });
});

describe('what a click says', () => {
  const R = LOCALES['zh-CN'].ui.riverside as unknown as RiversideStrings;

  it('says the line that fits now first, then goes round the rest', () => {
    const T = R.things.bench as Record<string, string | string[]>;
    const now = ctx({ holiday: 'mid_autumn', season: 'autumn', period: 'night' });
    const said = [0, 1, 2, 3, 4, 5, 6].map((turn) => riversideLine('bench', { ...now, turn }, R));
    expect(said[0]).toBe(T.mid_autumn);
    expect(said).toContain(T.night);
    expect(said).toContain(T.autumn);
    for (const plain of T.plain as string[]) expect(said).toContain(plain);
    const pool = said.indexOf(said[0], 1);
    expect(pool, 'goes round').toBeGreaterThan(0);
    // A summer day with nothing on: only the plain lines.
    const plainly = [0, 1, 2].map((turn) => riversideLine('bench', ctx({ turn }), R));
    for (const line of plainly) expect(T.plain).toContain(line);
  });

  it('has the tower say how far it is mended, and the angler speak in their own words', () => {
    const tower = R.things.tower as Record<string, string>;
    for (const stage of TOWER_STAGES) expect(riversideLine('tower', ctx({ tower: stage }), R), stage).toBe(tower[stage]);
    const angler = riversideLine('angler', ctx({ angler: true, period: 'dawn' }), R);
    expect(angler.startsWith(R.angler)).toBe(true);
    expect(riversideLine('dock', ctx({ angler: false }), R)).toBe((R.things.dock as Record<string, string>).waiting);
    expect(riversideLine('dock', ctx({ angler: true }), R)).not.toBe((R.things.dock as Record<string, string>).waiting);
  });

  it('has its words in both languages, short enough for the note', () => {
    for (const [lang, S] of Object.entries(LOCALES)) {
      const L = S.ui.riverside as unknown as RiversideStrings;
      expect(L.angler, lang).toBeTruthy();
      for (const id of RIVERSIDE) {
        const T = L.things[id] as Record<string, string | string[]>;
        expect((T.plain as string[]).length, `${lang} ${id}`).toBeGreaterThanOrEqual(2);
        for (const line of Object.values(T).flat()) expect(line.length, `${lang} ${id}: ${line}`).toBeLessThanOrEqual(lang === 'en' ? 64 : 26);
      }
      for (const stage of TOWER_STAGES) expect((L.things.tower as Record<string, string>)[stage], `${lang} tower ${stage}`).toBeTruthy();
      expect((L.things.dock as Record<string, string>).waiting, `${lang} dock waiting`).toBeTruthy();
      // Each festival has something to say somewhere along the river.
      for (const h of HOLIDAYS) expect(RIVERSIDE.some((id) => (L.things[id] as Record<string, unknown>)[h]), `${lang} ${h}`).toBe(true);
    }
  });
});

describe('the river street through the year', () => {
  const river = DECOR.parts.filter((p) => p.x >= RIVER.x);

  it('has its own season, festival and weather pieces', () => {
    const ids = new Set(river.map((p) => p.id));
    for (const id of ['spring', 'summer', 'autumn', 'winter', ...HOLIDAYS, 'rain', 'snow']) expect(ids.has(id), id).toBe(true);
    for (const p of river) expect(p.x + p.w, p.id).toBeLessThanOrEqual(RIVER.x + RIVER.width);
  });

  it('has the dock and the angler drawn on the river sheet', () => {
    const F = (life as { frames: Record<string, number[]> }).frames;
    for (const f of ['dock', 'angler-0', 'angler-1']) expect(F[f], f).toBeTruthy();
  });
});
