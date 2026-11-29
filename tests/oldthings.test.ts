import { describe, expect, it } from 'vitest';
import { LOCALES } from '../app/shared/i18n';
import { ROOM_CREW } from '../app/shared/staff';
import { objectBoxes } from '../app/renderer/game/objects';
import { OLD_SHOPS, SHOP_THINGS, shopThing, shopThingLine, THING_MOVES, type ShopThingCtx, type ShopThingStrings } from '../app/renderer/game/shopthings';

// plan-2.0.md J34: the things in the five shops of the first street answer a click as the river shops' do (J26): the
// keeper says the line that fits the day first, then the plain ones in turn, and each has its own shop's name.

const ctx = (over: Partial<ShopThingCtx> = {}): ShopThingCtx =>
  ({ season: 'summer', holiday: null, sky: 'clear', period: 'day', time: '9:05', turn: 0, ...over });
const THINGS = ['shelf', 'table', 'corner', 'window', 'clock', 'door', 'plants', 'cup'];

describe('the things in the first street\'s shops', () => {
  it('eight things in each of the five, each answering for a box in its room, kept by the one keeper there', () => {
    expect(OLD_SHOPS).toEqual(['print', 'studio', 'workshop', 'bakery', 'post']);
    for (const room of OLD_SHOPS) {
      expect(SHOP_THINGS[room]).toEqual(THINGS);
      expect(ROOM_CREW[room]).toHaveLength(1);
      const boxes = objectBoxes(room);
      for (const thing of SHOP_THINGS[room]) expect(boxes.some((b) => shopThing(room, b.id) === thing), `${room} ${thing}`).toBe(true);
    }
  });

  it('the shelf, the table and the thing in the corner are the shop\'s own; the lamp is still its switch', () => {
    expect(shopThing('bakery', 'shelf')).toBe('shelf');
    expect(shopThing('bakery', 'workbench')).toBe('corner');
    expect(shopThing('post', 'sidewindow')).toBe('window');
    expect(shopThing('print', 'frontdoor')).toBe('door');
    expect(shopThing('studio', 'plant2')).toBe('plants');
    expect(shopThing('workshop', 'cup')).toBe('cup');
    expect(shopThing('workshop', 'lamp')).toBeNull();
    expect(shopThing('cafe', 'cup')).toBeNull();
    expect(shopThing('study', 'table')).toBeNull();
    for (const t of ['table', 'corner', 'plants'] as const) expect(THING_MOVES[t]).toBe('wiggle');
  });

  it('calls each thing by the shop\'s own name, never the home shop\'s', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      for (const room of OLD_SHOPS) {
        const scene = (L.sceneText as Record<string, { zones: Record<string, string>; ui?: { objects?: { names?: Record<string, string> } } }>)[room];
        const names = scene.ui?.objects?.names ?? {};
        const zones = scene.zones;
        expect([names.shelf, names.table, names.workbench].map((n) => n?.toLowerCase()), `${lang} ${room}`).toEqual([zones.shelf, zones.table, zones.corner].map((z) => z.replace(/^the /, '').toLowerCase()));
        for (const id of objectBoxes(room).map((b) => b.id)) {
          const name = names[id] ?? (L.ui.objects.names as Record<string, string>)[id];
          if (name) expect(name, `${lang} ${room} ${id}`).not.toMatch(/老石|Laoshi|沙发|sofa/i);
        }
      }
    }
  });

  it('says the line that fits the day first, then goes round the plain ones; the clock tells the time', () => {
    const S = LOCALES.en.ui.shopthings as unknown as ShopThingStrings;
    const W = S.bakery.window as Record<string, string | string[]>;
    expect(shopThingLine('bakery', 'window', ctx({ sky: 'rain' }), S)).toBe(W.rain);
    expect(shopThingLine('bakery', 'window', ctx({ turn: 1, sky: 'rain' }), S)).toBe((W.plain as string[])[0]);
    expect(shopThingLine('post', 'clock', ctx({ time: '17:40' }), S)).toContain('17:40');
  });

  it('has each keeper\'s words for every thing in both languages, short in Chinese and nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const S = (L.ui as Record<string, unknown>).shopthings as ShopThingStrings;
      for (const room of OLD_SHOPS) {
        for (const thing of SHOP_THINGS[room]) {
          const T = S?.[room]?.[thing] as Record<string, string | string[]> | undefined;
          expect(Array.isArray(T?.plain) && (T!.plain as string[]).length >= 2, `${lang} ${room}.${thing}.plain`).toBe(true);
          expect(Object.keys(T!).length, `${lang} ${room}.${thing}: something for the day`).toBeGreaterThanOrEqual(2);
          if (thing === 'clock') for (const line of T!.plain as string[]) expect(line, `${lang} ${room} clock`).toContain('{time}');
          for (const line of Object.values(T!).flat()) {
            if (lang === 'zh-CN') {
              expect(line.length, `${room}.${thing}: ${line}`).toBeLessThanOrEqual(22);
              expect(line, `${room}.${thing}`).not.toMatch(/[他她]/);
            } else {
              expect(line.length, `${room}.${thing}: ${line}`).toBeLessThanOrEqual(44);
              expect(line, `${room}.${thing}`).not.toMatch(/\b(he|she|him|her|his)\b/i);
            }
          }
        }
      }
    }
  });
});
