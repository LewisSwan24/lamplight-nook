import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { arrange, pickable } from '../app/shared/bouquet';
import { addDays, flowerOf } from '../app/shared/flowers';
import { GIFT_ROOM, giftFor, giftIn, KEEPER, readGifts, RECIPIENTS, sendGift, sentToday, thankGift, type Gift } from '../app/shared/gift';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { arrivesAt, CARRY_SPEED, deliveryWalk, WRAP_MS, walkThere } from '../app/renderer/game/delivery';
import { doorOf } from '../app/renderer/game/town';
import { momentFlags } from '../app/renderer/stage/shoptalk';
import { parseLines } from '../app/renderer/translator/lines';

// plan-2.0.md J32: a bouquet made up at the flower shop and sent to a neighbour with a shop. Fern carries it along the
// street to their door, and it stands on their counter, opening and wilting stem by stem, until every stem is over.

const DAY = '2027-04-12';
const T = Date.parse(`${DAY}T10:00:00`);
const kinds = pickable(DAY, []).map((b) => b.flower);

describe('sending one', () => {
  it('to one of the three neighbours with a shop, one a day', () => {
    expect(RECIPIENTS).toEqual(['baker', 'postman', 'bookseller']);
    expect(GIFT_ROOM).toEqual({ baker: 'bakery', postman: 'post', bookseller: 'bookshop' });
    expect(KEEPER).toEqual({ baker: 'guiyi', postman: 'axin', bookseller: 'jianbo' });
    const gifts = sendGift([], { day: DAY, sales: [], flowers: kinds.slice(0, 2), vase: 'jug', to: 'baker', sent: T })!;
    expect(gifts).toEqual([{ ...arrange(DAY, [], kinds.slice(0, 2), 'jug')!, to: 'baker', sent: T }]);
    expect(sentToday(gifts, DAY)).toBe(true);
    expect(sentToday(gifts, addDays(DAY, 1))).toBe(false);
    expect(sendGift(gifts, { day: DAY, sales: [], flowers: kinds.slice(0, 1), vase: 'pot', to: 'postman', sent: T + 1 })).toBeNull();
  });

  it('refuses what cannot be made, and anyone without a shop', () => {
    expect(sendGift([], { day: DAY, sales: [], flowers: [], vase: 'jug', to: 'baker', sent: T })).toBeNull();
    expect(sendGift([], { day: DAY, sales: [], flowers: ['weed'], vase: 'jug', to: 'baker', sent: T })).toBeNull();
    expect(sendGift([], { day: DAY, sales: [], flowers: kinds.slice(0, 1), vase: 'jug', to: 'granny', sent: T })).toBeNull();
  });

  it('a second to the same neighbour replaces the first; the others stay', () => {
    const day2 = addDays(DAY, 1);
    const k2 = pickable(day2, []).map((b) => b.flower);
    let gifts = sendGift([], { day: DAY, sales: [], flowers: kinds.slice(0, 1), vase: 'glass', to: 'baker', sent: T })!;
    gifts = sendGift(gifts, { day: day2, sales: [], flowers: k2.slice(0, 1), vase: 'pot', to: 'postman', sent: T + 86_400_000 })!;
    expect(gifts.map((g) => g.to)).toEqual(['baker', 'postman']);
    const day3 = addDays(DAY, 2);
    gifts = sendGift(gifts, { day: day3, sales: [], flowers: pickable(day3, []).map((b) => b.flower).slice(0, 3), vase: 'jug', to: 'baker', sent: T + 2 * 86_400_000 })!;
    expect(gifts.map((g) => [g.to, g.day])).toEqual([['postman', day2], ['baker', day3]]);
    expect(giftFor(gifts, 'baker')?.vase).toBe('jug');
    expect(giftFor(gifts, 'bookseller')).toBeNull();
  });

  it('stands until every stem is over, and is let go of then', () => {
    const gifts = sendGift([], { day: DAY, sales: [], flowers: kinds.slice(0, 2), vase: 'jug', to: 'postman', sent: T })!;
    const last = Math.max(...gifts[0].stems.map((s) => Date.parse(addDays(s.came, flowerOf(s.flower).days)) / 86_400_000));
    const over = new Date(last * 86_400_000).toISOString().slice(0, 10);
    expect(giftIn(gifts, 'postman', DAY)).toBe(gifts[0]);
    expect(giftIn(gifts, 'postman', addDays(over, -1))).toBe(gifts[0]);
    expect(giftIn(gifts, 'postman', over)).toBeNull();
    expect(giftIn(gifts, 'baker', DAY)).toBeNull();
    // Sending another once it is gone drops the old one from the file.
    const next = sendGift(gifts, { day: over, sales: [], flowers: pickable(over, []).map((b) => b.flower).slice(0, 1), vase: 'pot', to: 'baker', sent: T + 30 * 86_400_000 })!;
    expect(next.map((g) => g.to)).toEqual(['baker']);
  });

  it('is thanked for once', () => {
    const gifts = sendGift([], { day: DAY, sales: [], flowers: kinds.slice(0, 1), vase: 'jug', to: 'bookseller', sent: T })!;
    const thanked = thankGift(gifts, 'bookseller');
    expect(thanked[0].thanked).toBe(true);
    expect(gifts[0].thanked).toBeUndefined();
    expect(thankGift(thanked, 'baker')).toEqual(thanked);
  });

  it('a damaged gift in the file is simply not there', () => {
    const g: Gift = { ...arrange(DAY, [], kinds.slice(0, 1), 'jug')!, to: 'baker', sent: T };
    expect(readGifts([g])).toEqual([g]);
    expect(readGifts([{ ...g, thanked: true }])).toEqual([{ ...g, thanked: true }]);
    expect(readGifts([{ ...g, to: 'granny' }, { ...g, vase: 'bucket' }, { ...g, sent: 'soon' }, null])).toEqual([]);
    expect(readGifts(undefined)).toEqual([]);
    expect(readGifts('x')).toEqual([]);
  });
});

describe('Fern carries it', () => {
  const sent = (to: 'baker' | 'postman' | 'bookseller'): Gift => ({ ...arrange(DAY, [], kinds.slice(0, 1), 'jug')!, to, sent: T });
  const from = doorOf('flowershop').x;

  it('wraps it, walks to their door holding it, and walks back without', () => {
    const g = sent('baker');
    const to = doorOf('bakery').x;
    const there = walkThere('baker');
    expect(there).toBeCloseTo((Math.abs(to - from) / CARRY_SPEED) * 1000);
    expect(deliveryWalk([g], T + WRAP_MS - 1)).toBeNull();
    const start = deliveryWalk([g], T + WRAP_MS)!;
    expect(start).toMatchObject({ to: 'baker', carrying: true, dir: -1 });
    expect(start.x).toBeCloseTo(from);
    const half = deliveryWalk([g], T + WRAP_MS + there / 2)!;
    expect(half.x).toBeCloseTo((from + to) / 2);
    expect(half.carrying).toBe(true);
    expect(arrivesAt(g)).toBe(T + WRAP_MS + there);
    const back = deliveryWalk([g], arrivesAt(g) + there / 2)!;
    expect(back).toMatchObject({ carrying: false, dir: 1 });
    expect(back.x).toBeCloseTo((from + to) / 2);
    expect(deliveryWalk([g], arrivesAt(g) + there + 1)).toBeNull();
  });

  it('goes to the bookshop next door the other way, and only the walk under way is drawn', () => {
    const g = sent('bookseller');
    expect(deliveryWalk([g], T + WRAP_MS + 1)!.dir).toBe(doorOf('bookshop').x > from ? 1 : -1);
    const old = { ...sent('postman'), day: addDays(DAY, -3), sent: T - 3 * 86_400_000 };
    expect(deliveryWalk([old, g], T + WRAP_MS + 1)!.to).toBe('bookseller');
    expect(deliveryWalk([old], T)).toBeNull();
  });
});

describe('the words', () => {
  it('has the card\'s buttons and what each keeper says, in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const G = (L.ui as Record<string, unknown>).gift as Record<string, Record<string, unknown> | string>;
      for (const k of ['heading', 'sent', 'said', 'already', 'label']) expect(G?.[k], `${lang} gift.${k}`).toBeTruthy();
      for (const who of RECIPIENTS) {
        expect((G.to as Record<string, string>)[who], `${lang} to ${who}`).toBeTruthy();
        expect((G.thanks as Record<string, string>)[who], `${lang} thanks ${who}`).toBeTruthy();
        for (const look of ['fresh', 'fading', 'wilted']) expect((G.look as Record<string, Record<string, string>>)[who][look], `${lang} ${who} ${look}`).toContain('{flowers}');
      }
    }
  });

  it('the keepers mention it now and then while it stands there', () => {
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring', gift: true })).toContain('gift_here');
    expect(momentFlags({ period: 'day', sky: 'clear', holiday: null, season: 'spring' })).not.toContain('gift_here');
    for (const room of ['bakery', 'post', 'bookshop']) {
      for (const f of [`lines/${room}.yaml`, `lines/en/${room}.yaml`]) {
        const said = parseLines(readFileSync(f, 'utf8')).shop_idle.filter((l) => l.when === 'gift_here');
        expect(said.length, f).toBeGreaterThanOrEqual(3);
      }
    }
  });

  it('draws the bunch Fern carries', () => {
    const { frames } = JSON.parse(readFileSync('assets/sprites/bouquet.json', 'utf8')) as { frames: Record<string, number[]> };
    expect(frames.wrapped).toHaveLength(4);
  });
});

describe('the shop keeps it', () => {
  it('writes the gift down, one a day, and that it was thanked for', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-gift-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    const now = new Date(T);
    expect(store.sendBouquet(kinds.slice(0, 2), 'pot', 'postman', now)).toBe(true);
    expect(store.shopState(now).town?.gifts).toEqual([{ ...arrange(DAY, [], kinds.slice(0, 2), 'pot')!, to: 'postman', sent: T }]);
    expect(store.sendBouquet(kinds.slice(0, 1), 'glass', 'baker', now)).toBe(false);
    // Taking one home the same day is its own thing.
    expect(store.arrangeBouquet(kinds.slice(0, 1), 'glass', now)).toBe(true);
    expect(store.thankGift('postman')).toBe(true);
    expect(store.shopState(now).town?.gifts?.[0].thanked).toBe(true);
    expect(store.thankGift('baker')).toBe(false);
    expect(store.sendBouquet(kinds.slice(0, 1), 'glass', 'granny', new Date(T + 86_400_000))).toBe(false);
  });
});
