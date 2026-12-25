import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { insideLook, scopeAt, SCOPE } from '../app/renderer/game/belfry';
import { CHRONICLE_PARTS, chronicle } from '../app/shared/chronicle';
import { LOCALES } from '../app/shared/i18n';
import {
  CONSTELLATIONS, CONSTELLATION_IDS, FIELD, HIT, fieldStars, linesLit, lookFor, readStars, recordStars, starAt, tonight, traced,
} from '../app/shared/stars';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import type { ShopDays } from '../app/shared/types';

// plan-2.0.md J46: once the clock tower is lit, a telescope stands on the bell floor under a hatch in the roof. On a
// clear night it shows the season's sky: click the stars of a constellation and they join up, and it is named, with a
// line about it. Each one found goes into the town's record. By day, or under cloud, rain, snow or fog, nothing to see.

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const DAY = '2027-01-12';

describe('the sky each season', () => {
  it('has the six constellations, two in each season\'s sky, and each is up in some season', () => {
    expect(CONSTELLATION_IDS).toEqual(['dipper', 'leo', 'triangle', 'scorpius', 'cassiopeia', 'orion']);
    for (const s of SEASONS) expect(tonight(s).map((c) => c.id), s).toHaveLength(2);
    expect(tonight('spring').map((c) => c.id)).toContain('dipper');
    expect(tonight('summer').map((c) => c.id)).toContain('triangle');
    expect(tonight('autumn').map((c) => c.id)).toContain('cassiopeia');
    expect(tonight('winter').map((c) => c.id)).toContain('orion');
    expect(new Set(SEASONS.flatMap((s) => tonight(s).map((c) => c.id)))).toEqual(new Set(CONSTELLATION_IDS));
  });

  it('keeps every star in the field, clear of the edges', () => {
    for (const s of SEASONS) for (const c of tonight(s)) for (const p of c.stars) {
      expect(p.x >= HIT && p.x <= FIELD.width - HIT && p.y >= HIT && p.y <= FIELD.height - HIT, `${s} ${c.id} ${JSON.stringify(p)}`).toBe(true);
    }
  });

  it('joins each figure into one piece through all its stars', () => {
    for (const id of CONSTELLATION_IDS) {
      const { stars, lines } = CONSTELLATIONS[id];
      expect(stars.length, id).toBeGreaterThanOrEqual(3);
      const reached = new Set([0]);
      for (let grew = true; grew;) {
        grew = false;
        for (const [a, b] of lines) {
          expect(a < stars.length && b < stars.length && a !== b, `${id} ${a}-${b}`).toBe(true);
          if (reached.has(a) !== reached.has(b)) { reached.add(a); reached.add(b); grew = true; }
        }
      }
      expect(reached.size, id).toBe(stars.length);
    }
  });
});

describe('finding a constellation', () => {
  it('finds the star under a click, near enough, and nothing in the dark between', () => {
    for (const s of SEASONS) {
      for (const c of tonight(s)) c.stars.forEach((p, i) => {
        expect(starAt(s, p.x + 2, p.y - 2), `${s} ${c.id} ${i}`).toEqual({ id: c.id, i });
      });
      expect(starAt(s, -50, -50)).toBeNull();
    }
    // Two stars of a season's sky never sit close enough for one click to be either.
    for (const s of SEASONS) {
      const all = tonight(s).flatMap((c) => c.stars);
      for (const a of all) for (const b of all) if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y), s).toBeGreaterThan(HIT);
    }
  });

  it('draws a line once both its stars are lit, and the figure is found when every star is', () => {
    const lit: number[] = [];
    expect(linesLit('triangle', lit)).toEqual([]);
    lit.push(0);
    expect(linesLit('triangle', lit)).toEqual([]);
    lit.push(1);
    expect(linesLit('triangle', lit)).toEqual([[0, 1]]);
    expect(traced('triangle', lit)).toBe(false);
    lit.push(2);
    expect(linesLit('triangle', lit)).toHaveLength(3);
    expect(traced('triangle', lit)).toBe(true);
    expect(traced('orion', [0, 1, 2])).toBe(false);
  });

  it('scatters the same faint stars every night of a season, none on top of a constellation\'s', () => {
    for (const s of SEASONS) {
      const field = fieldStars(s);
      expect(field.length, s).toBeGreaterThan(40);
      expect(fieldStars(s)).toEqual(field);
      const named = tonight(s).flatMap((c) => c.stars);
      for (const f of field) {
        expect(f.x >= 0 && f.x < FIELD.width && f.y >= 0 && f.y < FIELD.height).toBe(true);
        for (const p of named) expect(Math.hypot(f.x - p.x, f.y - p.y)).toBeGreaterThan(HIT);
      }
    }
    expect(fieldStars('winter')).not.toEqual(fieldStars('summer'));
  });
});

describe('when there is something to see', () => {
  it('only at night, under a clear sky (a breeze, blossom or falling leaves do not hide it)', () => {
    for (const sky of ['clear', 'wind', 'petals', 'leaves'] as const) expect(lookFor('night', sky), sky).toBeNull();
    for (const sky of ['rain', 'snow', 'fog', 'storm'] as const) expect(lookFor('night', sky), sky).toBe('cloudy');
    for (const period of ['dawn', 'day', 'dusk'] as const) expect(lookFor(period, 'clear'), period).toBe('light');
    expect(lookFor('day', 'rain')).toBe('light');
  });

  it('says it is still light just when the tower\'s windows do not show the night', () => {
    const night = insideLook('lit', 'night').sky;
    for (const period of ['dawn', 'day', 'dusk', 'night'] as const) expect(lookFor(period, 'clear') === 'light', period).toBe(insideLook('lit', period).sky !== night);
  });

  it('has the telescope on the bell floor only once the tower is lit', () => {
    const mid = { x: SCOPE.x + SCOPE.w / 2, y: SCOPE.y + SCOPE.h / 2 };
    expect(SCOPE.y + SCOPE.h).toBeLessThanOrEqual(180);
    expect(scopeAt(mid.x, mid.y, 'lit')).toBe(true);
    for (const stage of ['scaffold', 'roof', 'face', 'hands'] as const) expect(scopeAt(mid.x, mid.y, stage), stage).toBe(false);
    expect(scopeAt(1, 300, 'lit')).toBe(false);
  });
});

describe('the record', () => {
  it('keeps the first night each was found', () => {
    let r = recordStars([], 'orion', DAY);
    expect(r).toEqual({ log: [{ id: 'orion', date: DAY }], first: true });
    r = recordStars(r.log, 'orion', '2027-01-20');
    expect(r).toEqual({ log: [{ id: 'orion', date: DAY }], first: false });
    expect(readStars([{ id: 'orion', date: DAY }, { id: 'pegasus', date: DAY }, { id: 'leo' }, null])).toEqual([{ id: 'orion', date: DAY }]);
    expect(readStars(undefined)).toEqual([]);
  });

  it('the shop writes it down', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-stars-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T22:00:00`);
    expect(store.spotStars('cassiopeia', now)).toBe(true);
    expect(store.spotStars('cassiopeia', now)).toBe(false);
    expect(store.spotStars('pegasus', now)).toBe(false);
    expect(store.shopState(now).town?.stars).toEqual([{ id: 'cassiopeia', date: DAY }]);
  });

  it('has a page in the town\'s record before the guestbook and the album, the year\'s review still last: each constellation found with its night, the rest blank', () => {
    expect(CHRONICLE_PARTS.slice(-5)).toEqual(['stars', 'guestbook', 'album', 'concerts', 'review']);
    const shop = { done: 1, grown: [], told: [], town: { ...emptyTown(), stars: [{ id: 'leo', date: DAY }] } } as unknown as ShopDays;
    const page = chronicle({ shop, postcards: [] }).find((p) => p.id === 'stars')!;
    expect(page.entries.map((e) => e.id)).toEqual([...CONSTELLATION_IDS]);
    expect(page.entries.find((e) => e.id === 'leo')!.date).toBe(DAY);
    expect(page.entries.filter((e) => e.date === null)).toHaveLength(CONSTELLATION_IDS.length - 1);
  });
});

describe('the words and the picture', () => {
  it('has the card\'s words, each constellation\'s name and a line on it, and the record\'s page, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const S = (L.ui as Record<string, unknown>).stars as Record<string, unknown>;
      for (const k of ['title', 'intro', 'light', 'cloudy', 'tonight', 'found', 'first', 'done', 'all']) expect(S?.[k], `${lang} stars.${k}`).toBeTruthy();
      expect(S.found).toContain('{name}');
      const names = S.names as Record<string, string>;
      const about = S.about as Record<string, string>;
      for (const id of CONSTELLATION_IDS) expect(names?.[id] && about?.[id], `${lang} ${id}`).toBeTruthy();
      const C = L.ui.chronicle as unknown as { parts: Record<string, string>; hints: Record<string, string> };
      expect(C.parts.stars && C.hints.stars, `${lang} chronicle stars`).toBeTruthy();
      for (const id of CONSTELLATION_IDS) expect(C.hints.stars.includes(names[id]), `${lang} hint gives away ${id}`).toBe(false);
    }
  });

  it('draws the telescope into the lit look of the bell floor', () => {
    const data = JSON.parse(readFileSync('assets/sprites/belfry.json', 'utf8')) as { scope: { x: number; y: number; w: number; h: number } };
    expect(data.scope).toEqual(SCOPE);
  });
});
