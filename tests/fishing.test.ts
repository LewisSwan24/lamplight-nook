import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { chronicle } from '../app/shared/chronicle';
import { BITE_MS, CALM_BITE_MS, castPlan, FISH_IDS, fishable, pickFish, pullAt, readCatches, recordCatch } from '../app/shared/fishing';
import { HOLIDAYS } from '../app/shared/holidays';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import type { ShopDays } from '../app/shared/types';

// plan-2.0.md J31: sitting on the dock with the old angler at dawn or dusk. Cast, wait out the nibble, pull when the
// float goes under. Each season has its fish, some only toward evening, the golden carp only on a festival. The first
// of each kind goes into the town record, with how many have been caught since.

const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const;
const DAY = '2027-06-02';

describe('what bites', () => {
  it('has a few kinds every season at dawn and at dusk', () => {
    for (const s of SEASONS) for (const p of ['dawn', 'dusk'] as const) expect(fishable(s, p, null).length, `${s} ${p}`).toBeGreaterThanOrEqual(2);
    expect(fishable('winter', 'dawn', null).sort()).toEqual(['crucian', 'perch']);
    expect(fishable('spring', 'dawn', null)).toContain('mandarin');
    expect(fishable('summer', 'dawn', null)).not.toContain('catfish');
    expect(fishable('summer', 'dusk', null)).toContain('catfish');
  });

  it('the golden carp only on a festival', () => {
    for (const s of SEASONS) expect(fishable(s, 'dusk', null)).not.toContain('goldcarp');
    for (const h of HOLIDAYS) expect(fishable('winter', 'dusk', h)).toContain('goldcarp');
  });

  it('picks by the roll, the common ones more often, every kind that bites now reachable', () => {
    const can = fishable('summer', 'dusk', null);
    const got = new Map<string, number>();
    for (let r = 0; r < 1; r += 0.001) {
      const f = pickFish('summer', 'dusk', null, r);
      expect(can).toContain(f);
      got.set(f, (got.get(f) ?? 0) + 1);
    }
    for (const f of can) expect(got.get(f), f).toBeGreaterThan(0);
    expect(got.get('crucian')!).toBeGreaterThan(got.get('catfish')!);
    expect(pickFish('summer', 'dusk', null, 0)).toBe(can[0]);
  });
});

describe('the bite', () => {
  it('comes a few seconds after the cast, sometimes after a nibble', () => {
    for (let r = 0; r < 1; r += 0.05) {
      const plan = castPlan(r);
      expect(plan.bite).toBeGreaterThanOrEqual(2500);
      expect(plan.bite).toBeLessThanOrEqual(7500);
      if (plan.nibble !== null) expect(plan.bite - plan.nibble).toBeGreaterThanOrEqual(800);
    }
    expect(castPlan(0.9).nibble).not.toBeNull();
    expect(castPlan(0.1).nibble).toBeNull();
  });

  it('pulled too soon, in time, or too late; with less motion there is longer', () => {
    const plan = castPlan(0.9);
    expect(pullAt(plan, plan.nibble!, false)).toBe('early');
    expect(pullAt(plan, plan.bite - 1, false)).toBe('early');
    expect(pullAt(plan, plan.bite + 100, false)).toBe('caught');
    expect(pullAt(plan, plan.bite + BITE_MS + 1, false)).toBe('late');
    expect(pullAt(plan, plan.bite + BITE_MS + 1, true)).toBe('caught');
    expect(pullAt(plan, plan.bite + CALM_BITE_MS + 1, true)).toBe('late');
  });
});

describe('the record', () => {
  it('keeps the first day and the count of each kind', () => {
    let r = recordCatch([], 'carp', DAY);
    expect(r).toEqual({ log: [{ id: 'carp', date: DAY, n: 1 }], first: true });
    r = recordCatch(r.log, 'carp', '2027-06-05');
    expect(r).toEqual({ log: [{ id: 'carp', date: DAY, n: 2 }], first: false });
    expect(readCatches([{ id: 'carp', date: DAY, n: 2 }, { id: 'shark', date: DAY, n: 1 }, { id: 'perch', n: 1 }, null])).toEqual([{ id: 'carp', date: DAY, n: 2 }]);
    expect(readCatches(undefined)).toEqual([]);
  });

  it('the shop writes it down', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-fish-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T06:00:00`);
    expect(store.catchFish('bleak', now)).toBe('first');
    expect(store.catchFish('bleak', now)).toBe('more');
    expect(store.catchFish('shark', now)).toBeNull();
    expect(store.shopState(now).town?.fish).toEqual([{ id: 'bleak', date: DAY, n: 2 }]);
  });

  it('has a page in the town record: the kinds caught with their day and count, the rest blank', () => {
    const shop = { done: 1, grown: [], told: [], town: { ...emptyTown(), fish: [{ id: 'perch', date: DAY, n: 3 }] } } as unknown as ShopDays;
    const page = chronicle({ shop, postcards: [] }).find((p) => p.id === 'fish')!;
    expect(page.entries.map((e) => e.id)).toEqual([...FISH_IDS]);
    expect(page.entries.find((e) => e.id === 'perch')).toMatchObject({ date: DAY, n: 3 });
    expect(page.entries.filter((e) => e.date === null)).toHaveLength(FISH_IDS.length - 1);
  });
});

describe('the words and the pictures', () => {
  it('has the card\'s words, each fish\'s name and the angler\'s word on it, and the record\'s page, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const F = (L.ui as Record<string, unknown>).fishing as Record<string, unknown>;
      for (const k of ['sit', 'title', 'wait', 'nibble', 'bite', 'pull', 'early', 'late', 'caught', 'first', 'again', 'done']) expect(F?.[k], `${lang} fishing.${k}`).toBeTruthy();
      expect(F.caught).toContain('{fish}');
      const fish = F.fish as Record<string, { name: string; about: string }>;
      for (const id of FISH_IDS) expect(fish[id]?.name && fish[id]?.about, `${lang} ${id}`).toBeTruthy();
      const C = L.ui.chronicle as unknown as { parts: Record<string, string>; hints: Record<string, string> };
      expect(C.parts.fish && C.hints.fish, `${lang} chronicle fish`).toBeTruthy();
      for (const id of FISH_IDS) expect(C.hints.fish.includes(fish[id].name), `${lang} hint gives away ${id}`).toBe(false);
    }
  });

  it('draws every fish and the float', () => {
    const { frames } = JSON.parse(readFileSync('assets/sprites/fish.json', 'utf8')) as { frames: Record<string, number[]> };
    for (const id of FISH_IDS) expect(frames[`fish-${id}`], id).toHaveLength(4);
    for (const f of ['float-idle', 'float-nibble', 'float-bite']) expect(frames[f], f).toHaveLength(4);
  });
});
