import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { HOLIDAYS } from '../app/shared/holidays';
import { LOCALES } from '../app/shared/i18n';
import { buyAt, canBuy, latestBuy, MARKET_HOURS, marketOpen, readMarket, STALL_KEEPER, STALLS, type MarketBuy } from '../app/shared/market';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { TELLERS } from '../app/shared/stories';
import { KEEPSAKE, KEEPSAKE_AT, keeperAt, STALL, stallAt, stallHit } from '../app/renderer/game/market';
import { RIVER, TOWN } from '../app/renderer/game/town';

// plan-2.0.md J19: on a festival evening four stalls stand on the bridge, each kept by a neighbour. A click on one says
// a word for the festival, and once a festival you can take one small thing home, where it stands on the bookcase.

const at = (h: number, m = 0) => new Date(2027, 1, 20, h, m);

describe('the night market', () => {
  it('is out on a festival evening only', () => {
    expect(marketOpen('lantern', at(MARKET_HOURS[0]))).toBe(true);
    expect(marketOpen('lantern', at(20, 59))).toBe(true);
    expect(marketOpen('lantern', at(MARKET_HOURS[1]))).toBe(false);
    expect(marketOpen('lantern', at(16, 59))).toBe(false);
    expect(marketOpen(null, at(18))).toBe(false);
    for (const h of HOLIDAYS) expect(marketOpen(h, at(18)), h).toBe(true);
  });

  it('has four stalls, each kept by a neighbour of its own', () => {
    expect([...STALLS]).toEqual(['lantern', 'sugar', 'books', 'flowers']);
    const keepers = STALLS.map((s) => STALL_KEEPER[s]);
    expect(new Set(keepers).size).toBe(4);
    for (const k of keepers) expect(TELLERS).toContain(k);
    expect(STALL_KEEPER.books).toBe('bookseller');
    expect(STALL_KEEPER.flowers).toBe('florist');
  });

  it('stands on the bridge, side by side, and answers a click on a stall', () => {
    const bridge = RIVER.bridge;
    const boxes = STALLS.map((id) => ({ id, ...stallAt(id) }));
    for (const [i, b] of boxes.entries()) {
      expect(b.x, b.id).toBeGreaterThanOrEqual(bridge.x);
      expect(b.x + STALL.w, b.id).toBeLessThanOrEqual(bridge.x + bridge.w - 12);
      expect(b.y + STALL.h, b.id).toBe(TOWN.kerb + 6);
      if (i) expect(b.x, b.id).toBeGreaterThanOrEqual(boxes[i - 1].x + STALL.w);
      expect(stallHit(b.x + STALL.w / 2, b.y + STALL.h / 2)).toBe(b.id);
      const k = keeperAt(b.id);
      expect(k.x).toBe(b.x + STALL.w / 2);
      expect(k.y).toBeLessThan(b.y + STALL.h);
    }
    expect(stallHit(bridge.x + bridge.w - 2, TOWN.kerb)).toBeNull();
    expect(stallHit(stallAt('lantern').x + 2, stallAt('lantern').y - 1)).toBeNull();
  });

  it('lets you take one thing home a festival', () => {
    const day = '2027-02-20';
    let list: MarketBuy[] = [];
    expect(canBuy(list, 'lantern', day)).toBe(true);
    list = buyAt(list, 'sugar', 'lantern', day)!;
    expect(list).toEqual([{ day, holiday: 'lantern', stall: 'sugar' }]);
    expect(canBuy(list, 'lantern', day)).toBe(false);
    // The lanterns last three days; still the one festival.
    expect(canBuy(list, 'lantern', '2027-02-21')).toBe(false);
    expect(buyAt(list, 'books', 'lantern', '2027-02-21')).toBeNull();
    // Another festival, or the same one next year.
    expect(canBuy(list, 'dragon_boat', '2027-06-09')).toBe(true);
    expect(canBuy(list, 'lantern', '2028-02-10')).toBe(true);
    list = buyAt(list, 'flowers', 'dragon_boat', '2027-06-09')!;
    expect(latestBuy(list)).toEqual({ day: '2027-06-09', holiday: 'dragon_boat', stall: 'flowers' });
    expect(latestBuy([])).toBeNull();
  });

  it('reads what was kept, and nothing from anything else', () => {
    const good = { day: '2027-02-20', holiday: 'lantern', stall: 'sugar' };
    expect(readMarket([good, { day: 3 }, { ...good, stall: 'kites' }, { ...good, holiday: 'easter' }, null])).toEqual([good]);
    for (const bad of [undefined, null, 3, {}]) expect(readMarket(bad)).toEqual([]);
  });

  it('is kept by the shop', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-market-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    expect(store.buyAtMarket('lantern', 'lantern', '2027-02-20')).toEqual([{ day: '2027-02-20', holiday: 'lantern', stall: 'lantern' }]);
    expect(store.buyAtMarket('books', 'lantern', '2027-02-21')).toBeNull();
    expect(store.buyAtMarket('books', 'lantern', 'soon')).toBeNull();
    expect((store as unknown as { data: { shop: { town: { market: unknown } } } }).data.shop.town.market).toHaveLength(1);
  });

  it('puts the thing you took home on the bookcase, clear of what else stands there', () => {
    expect(KEEPSAKE_AT.y + KEEPSAKE.h).toBe(117);
    expect(KEEPSAKE_AT.x).toBeGreaterThanOrEqual(26);
    // Left of the borrowed book's place on the shelf (BookCase.lentSpot, 30 in from the shelf's left at 8).
    expect(KEEPSAKE_AT.x + KEEPSAKE.w).toBeLessThanOrEqual(38);
  });
});

describe('what the stalls say', () => {
  for (const [lang, L] of Object.entries(LOCALES)) {
    const M = (L as unknown as { ui: { market: Record<string, unknown> } }).ui.market as {
      stalls: Record<string, { name: string; lines: string[]; holiday: Record<string, string>; thing: string; home: string }>;
      offer: string; take: string; leave: string; taken: string;
    };
    const zh = lang.startsWith('zh');
    it(`${lang}: a name, everyday words and a word for each festival at every stall, and the card`, () => {
      for (const s of STALLS) {
        const st = M.stalls[s];
        expect(st.name, s).toBeTruthy();
        expect(st.lines.length, s).toBeGreaterThanOrEqual(3);
        for (const h of HOLIDAYS) expect(st.holiday[h], `${s} ${h}`).toBeTruthy();
        for (const line of [...st.lines, ...Object.values(st.holiday), st.home]) expect(line.length, line).toBeLessThanOrEqual(zh ? 40 : 110);
        expect(st.thing, s).toBeTruthy();
        expect(st.home, s).toContain('{holiday}');
      }
      for (const k of ['offer', 'take', 'leave', 'taken'] as const) expect(M[k], k).toBeTruthy();
      expect(M.offer).toContain('{thing}');
    });
  }
});
