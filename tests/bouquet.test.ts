import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { arrange, arrangedToday, bouquetGone, bouquetLook, onTable, pickable, readBouquet, stemStages, VASES } from '../app/shared/bouquet';
import { addDays, FLOWER_IDS, flowerOf, shelfOn, stageOf } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { momentFlags } from '../app/renderer/stage/shoptalk';
import { parseLines } from '../app/renderer/translator/lines';

// plan-2.0.md J28: a bouquet of your own from today's stand, one stem each of up to three kinds, in one of three vases,
// taken home to the big table. One a day; each stem wilts when its bunch would have; gone once all are over.

const DAY = '2027-04-12';

describe('what can go in', () => {
  it('each kind on the stand once, not sold and not wilting', () => {
    const shelf = shelfOn(DAY, []);
    const can = pickable(DAY, []);
    expect(can.length).toBeGreaterThan(0);
    expect(new Set(can.map((b) => b.flower)).size).toBe(can.length);
    for (const b of can) expect(stageOf(b, DAY)).not.toBe('wilting');
    const kinds = shelf.filter((v) => stageOf(v.bunch!, DAY) !== 'wilting').map((v) => v.bunch!.flower);
    expect(can.map((b) => b.flower).sort()).toEqual([...new Set(kinds)].sort());
    // Sold, it is gone from what can be picked (unless the same kind stands in another vase).
    const slot = shelf.findIndex((v) => stageOf(v.bunch!, DAY) !== 'wilting');
    const sold = shelf[slot].bunch!.flower;
    const after = pickable(DAY, [{ day: DAY, slot, who: 'granny' }]);
    expect(after.some((b) => b.flower === sold)).toBe(shelf.filter((v, i) => i !== slot && v.bunch!.flower === sold && stageOf(v.bunch!, DAY) !== 'wilting').length > 0);
  });

  it('makes a bouquet of one to three kinds that are there, in one of the three vases', () => {
    const kinds = pickable(DAY, []).map((b) => b.flower);
    const b = arrange(DAY, [], kinds.slice(0, 2), 'jug')!;
    expect(b).toMatchObject({ day: DAY, vase: 'jug' });
    expect(b.stems.map((s) => s.flower)).toEqual(kinds.slice(0, 2));
    expect(b.stems.every((s) => pickable(DAY, []).some((p) => p.came === s.came && p.flower === s.flower))).toBe(true);
    expect(arrange(DAY, [], [], 'jug')).toBeNull();
    expect(arrange(DAY, [], [kinds[0], kinds[0]], 'glass')?.stems).toHaveLength(1);
    expect(arrange(DAY, [], kinds.slice(0, 1), 'teacup')).toBeNull();
    const missing = FLOWER_IDS.find((f) => !kinds.includes(f))!;
    expect(arrange(DAY, [], [missing], 'pot')).toBeNull();
    if (kinds.length >= 4) expect(arrange(DAY, [], kinds.slice(0, 4), 'pot')).toBeNull();
    expect(VASES).toEqual(['glass', 'jug', 'pot']);
  });
});

describe('at home', () => {
  const b = { day: DAY, vase: 'glass' as const, stems: [{ flower: 'rose' as const, came: DAY }, { flower: 'tulip' as const, came: addDays(DAY, -3) }] };

  it('one a day', () => {
    expect(arrangedToday(b, DAY)).toBe(true);
    expect(arrangedToday(b, addDays(DAY, 1))).toBe(false);
    expect(arrangedToday(undefined, DAY)).toBe(false);
  });

  it('opens and wilts stem by stem, and leaves the table once every stem is over', () => {
    expect(stemStages(b, DAY)).toEqual([stageOf(b.stems[0], DAY), stageOf(b.stems[1], DAY)]);
    expect(bouquetLook(b, DAY)).toBe(stemStages(b, DAY).includes('wilting') ? 'fading' : 'fresh');
    const tulipOver = addDays(b.stems[1].came, flowerOf('tulip').days - 1);
    expect(stageOf(b.stems[1], tulipOver)).toBe('wilting');
    const roseLast = addDays(DAY, flowerOf('rose').days - 1);
    expect(bouquetLook(b, roseLast)).toBe('wilted');
    expect(onTable(b, roseLast)).toBe(b);
    expect(bouquetGone(b, addDays(DAY, flowerOf('rose').days))).toBe(true);
    expect(onTable(b, addDays(DAY, flowerOf('rose').days))).toBeNull();
    expect(onTable(undefined, DAY)).toBeNull();
  });

  it('a damaged bouquet in the file is simply not there', () => {
    expect(readBouquet(b)).toEqual(b);
    expect(readBouquet({ ...b, vase: 'bucket' })).toBeUndefined();
    expect(readBouquet({ ...b, stems: [] })).toBeUndefined();
    expect(readBouquet({ ...b, stems: [{ flower: 'weed', came: DAY }] })).toBeUndefined();
    expect(readBouquet(null)).toBeUndefined();
  });
});

describe('the shop keeps it', () => {
  it('writes today\'s bouquet down, refuses a second the same day, and replaces it the next', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-bouquet-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(`${DAY}T10:00:00`);
    const kinds = pickable(DAY, []).map((b) => b.flower);
    expect(store.arrangeBouquet(kinds.slice(0, 2), 'pot', now)).toBe(true);
    expect(store.shopState(now).town?.bouquet).toEqual(arrange(DAY, [], kinds.slice(0, 2), 'pot'));
    expect(store.arrangeBouquet(kinds.slice(0, 1), 'glass', now)).toBe(false);
    const next = new Date(`${addDays(DAY, 1)}T10:00:00`);
    const tomorrow = pickable(addDays(DAY, 1), []).map((b) => b.flower);
    expect(store.arrangeBouquet(tomorrow.slice(0, 1), 'glass', next)).toBe(true);
    expect(store.shopState(next).town?.bouquet?.vase).toBe('glass');
    expect(store.arrangeBouquet(['weed'], 'glass', new Date(`${addDays(DAY, 2)}T10:00:00`))).toBe(false);
  });
});

describe('the words and the pictures', () => {
  it('has the card\'s words and what is said at home, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const B = (L.ui as Record<string, unknown>).bouquet as Record<string, unknown>;
      for (const k of ['button', 'title', 'intro', 'pick', 'vase', 'take', 'already', 'none', 'full', 'label']) expect(B?.[k], `${lang} bouquet.${k}`).toBeTruthy();
      for (const v of VASES) expect((B.vases as Record<string, string>)[v], `${lang} vase ${v}`).toBeTruthy();
      for (const look of ['fresh', 'fading', 'wilted']) expect((B.home as Record<string, string>)[look], `${lang} home.${look}`).toContain('{flowers}');
    }
  });

  it('Fern asks after it when it is at home', () => {
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring', bouquet: true })).toContain('bouquet_home');
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring' })).not.toContain('bouquet_home');
    for (const f of ['lines/flowershop.yaml', 'lines/en/flowershop.yaml']) {
      const asks = parseLines(readFileSync(f, 'utf8')).shop_idle.filter((l) => l.when === 'bouquet_home');
      expect(asks.length, f).toBeGreaterThanOrEqual(3);
    }
  });

  it('draws one stem of every flower, open and wilting, and the three vases', () => {
    const { frames } = JSON.parse(readFileSync('assets/sprites/bouquet.json', 'utf8')) as { frames: Record<string, number[]> };
    for (const f of FLOWER_IDS) for (const s of ['open', 'wilting']) expect(frames[`sprig-${f}-${s}`], `${f} ${s}`).toHaveLength(4);
    for (const v of VASES) expect(frames[`vase-${v}`], v).toHaveLength(4);
  });
});
