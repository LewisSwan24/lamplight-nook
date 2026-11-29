import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { objectBoxes } from '../app/renderer/game/objects';
import { SHOP_THINGS, shopThing, shopThingLine, THING_MOVES, type ShopThingCtx, type ShopThingStrings } from '../app/renderer/game/shopthings';

// plan-2.0.md J26: the things in the flower shop and the bookshop can be clicked. The keeper says a line, the one that
// fits the day first, then the plain ones in turn; the globe spins, and the buckets, the tables and the plants shake.

const ctx = (over: Partial<ShopThingCtx> = {}): ShopThingCtx =>
  ({ season: 'summer', holiday: null, sky: 'clear', period: 'day', time: '9:05', turn: 0, ...over });

describe('the things in the river shops', () => {
  it('has ten things in the flower shop and nine in the bookshop, each answering for a box in its room', () => {
    for (const room of ['flowershop', 'bookshop'] as const) {
      const boxes = objectBoxes(room);
      const things = SHOP_THINGS[room];
      expect(things).toHaveLength(room === 'flowershop' ? 10 : 9);
      for (const thing of things) {
        const ids = boxes.filter((b) => shopThing(room, b.id) === thing);
        expect(ids.length, `${room} ${thing}`).toBeGreaterThan(0);
        for (const b of ids) expect(b.x >= 0 && b.y >= 0 && b.x + b.w <= 320 && b.y + b.h <= 180, `${room} ${b.id} in the room`).toBe(true);
      }
    }
  });

  it('adds the wreath and the pot shelf to the flower shop, the globe and the wall shelf to the bookshop, and nowhere else', () => {
    const ids = (room: Parameters<typeof objectBoxes>[0]) => objectBoxes(room).map((b) => b.id);
    expect(ids('flowershop')).toEqual(expect.arrayContaining(['wreath', 'wallshelf']));
    expect(ids('bookshop')).toEqual(expect.arrayContaining(['globe', 'wallshelf']));
    expect(ids('flowershop')).not.toContain('globe');
    for (const room of ['cafe', 'study', 'bakery', 'post'] as const) for (const id of ['wreath', 'wallshelf', 'globe']) expect(ids(room)).not.toContain(id);
  });

  it('leaves the bookcase to the catalogue, the lamp to its switch, and the home shop to its own staff', () => {
    expect(shopThing('bookshop', 'shelf')).toBeNull();
    expect(shopThing('flowershop', 'lamp')).toBeNull();
    expect(shopThing('cafe', 'table')).toBeNull();
    expect(shopThing('flowershop', 'shelf')).toBe('stand');
    expect(shopThing('flowershop', 'table')).toBe('worktable');
    expect(shopThing('flowershop', 'workbench')).toBe('buckets');
    expect(shopThing('bookshop', 'table')).toBe('readingtable');
    expect(shopThing('bookshop', 'workbench')).toBe('lowshelf');
    expect(shopThing('bookshop', 'plant2')).toBe('plants');
  });

  it('says the line that fits the day first, then goes round the plain ones', () => {
    const S = LOCALES.en.ui.shopthings as unknown as ShopThingStrings;
    const T = S.bookshop.globe as Record<string, string | string[]>;
    const plain = T.plain as string[];
    expect(shopThingLine('bookshop', 'globe', ctx(), S)).toBe(plain[0]);
    expect(shopThingLine('bookshop', 'globe', ctx({ turn: 1 }), S)).toBe(plain[1]);
    const W = S.flowershop.window as Record<string, string | string[]>;
    expect(shopThingLine('flowershop', 'window', ctx({ sky: 'rain' }), S)).toBe(W.rain);
    expect(shopThingLine('flowershop', 'window', ctx({ sky: 'storm', period: 'night' }), S)).toBe(W.rain);
    expect(shopThingLine('flowershop', 'window', ctx({ sky: 'storm', period: 'night', turn: 1 }), S)).toBe(W.night);
    const R = S.flowershop.wreath as Record<string, string | string[]>;
    expect(shopThingLine('flowershop', 'wreath', ctx({ season: 'winter', holiday: 'christmas' }), S)).toBe(R.christmas);
    expect(shopThingLine('bookshop', 'clock', ctx({ time: '17:40' }), S)).toContain('17:40');
  });

  it('spins the globe and shakes what can shake', () => {
    expect(THING_MOVES.globe).toBe('spin');
    for (const t of ['buckets', 'worktable', 'readingtable', 'plants'] as const) expect(THING_MOVES[t]).toBe('wiggle');
    expect(THING_MOVES.clock).toBeUndefined();
  });

  it('has the keeper\'s words for every thing in both languages, short in Chinese and nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const S = (L.ui as Record<string, unknown>).shopthings as ShopThingStrings;
      for (const room of ['flowershop', 'bookshop'] as const) {
        for (const thing of SHOP_THINGS[room]) {
          const T = S?.[room]?.[thing] as Record<string, string | string[]> | undefined;
          expect(Array.isArray(T?.plain) && (T!.plain as string[]).length >= 2, `${lang} ${room}.${thing}.plain`).toBe(true);
          for (const line of Object.values(T!).flat()) {
            expect(line, `${lang} ${room}.${thing}`).toBeTruthy();
            if (lang === 'zh-CN') {
              expect(line.length, `${room}.${thing}: ${line}`).toBeLessThanOrEqual(22);
              expect(line, `${room}.${thing}`).not.toMatch(/[他她]/);
            } else expect(line, `${room}.${thing}`).not.toMatch(/\b(he|she|him|her|his)\b/i);
          }
        }
      }
    }
  });
});
