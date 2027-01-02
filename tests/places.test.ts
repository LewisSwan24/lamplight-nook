import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseLines } from '../app/renderer/translator/lines';
import { openedAgain, RIVERSIDE } from '../app/renderer/game/riverside';
import { GROWTH } from '../app/shared/growth';
import { objectBoxes, type ObjectId } from '../app/renderer/game/objects';
import { shopThing } from '../app/renderer/game/shopthings';
import { LOCALES, withScene } from '../app/shared/i18n';
import { hostOf } from '../app/shared/pages';
import { beside } from '../app/renderer/game/beside';
import type { RoomId } from '../app/shared/scenes';
import { HOME, livesIn, PLACE_IDS, PLACES, placeOf, thingOf, toolsAt } from '../app/shared/places';

const livesInThings = (room: RoomId) => Object.keys(room === 'cafe' || room === 'study' ? HOME : (PLACES as Partial<Record<RoomId, object>>)[room] ?? {});
/** Every small tool that lives somewhere in town is a thing in that room (docs/clinic.md). */
describe('where the small tools live', () => {
  const homes = PLACE_IDS.flatMap((room) => Object.entries(PLACES[room]).map(([thing, tools]) => ({ room, thing, tools })));

  it('the clinic has the medicine, the visits and the numbers; the school the homework, the cards, the marks, the seats and the scores; the bakery the recipes, the week and the shopping', () => {
    expect(livesIn('clinic')).toEqual(['pills', 'visits', 'gauges']);
    expect(livesIn('school')).toEqual(['homework', 'decks', 'dictation', 'marks', 'signsheet', 'seats', 'scores', 'lots']);
    expect(livesIn('countinghouse')).toEqual(['purse', 'split', 'dues', 'receipts', 'claim', 'stock', 'bookings', 'worktime', 'roster', 'closing']);
    expect([placeOf('dictation'), thingOf('dictation'), thingOf('homework')]).toEqual(['school', 'shelf', 'longboard']);
    expect(livesIn('bakery')).toEqual(['recipes', 'meals', 'buying']);
    for (const [tool, thing] of [['manuscript', 'typewriter'], ['twoTexts', 'twopages'], ['copyout', 'copystand']]) expect([placeOf(tool), thingOf(tool)]).toEqual(['bookshop', thing]);
    for (const [tool, thing] of [['cutpic', 'cuttingtable'], ['drawon', 'lighttable'], ['drawings', 'pixelboard']]) expect([placeOf(tool), thingOf(tool)]).toEqual(['studio', thing]);
    for (const [tool, thing] of [['poster', 'posterrolls'], ['foldbook', 'foldingtable'], ['labels', 'labelstand']]) expect([placeOf(tool), thingOf(tool)]).toEqual(['print', thing]);
    for (const [tool, thing] of [['survey', 'ballotbox'], ['applied', 'applyboard']]) expect([placeOf(tool), thingOf(tool)]).toEqual(['post', thing]);
    for (const [tool, thing] of [['samefiles', 'twinboxes'], ['things', 'keyhooks'], ['tablefix', 'sortingtable']]) expect([placeOf(tool), thingOf(tool)]).toEqual(['workshop', thing]);
    expect([placeOf('visits'), thingOf('visits')]).toEqual(['clinic', 'visitsbook']);
    expect([placeOf('order'), thingOf('order')]).toEqual([null, null]);
    expect(toolsAt('cafe', 'shelf')).toEqual([]);
  });

  it.each(homes)('$room, $thing: stands in the room, inside its picture, and is not one the keeper only talks about', ({ room, thing }) => {
    const box = objectBoxes(room).find((b) => b.id === thing)!;
    expect(box).toBeDefined();
    expect(box.x >= 0 && box.y >= 0 && box.x + box.w <= 320 && box.y + box.h <= 180).toBe(true);
    // As large as a finger or a mouse can hit at the smallest window.
    expect(Math.min(box.w, box.h)).toBeGreaterThanOrEqual(14);
    if (room === 'clinic') expect(shopThing(room, thing as ObjectId)).toBeNull();
  });

  it.each(['zh-CN', 'en'] as const)('%s: each thing has a name of its own for the keyboard and a screen reader, and each tool says what it is for', (lang) => {
    for (const { room, thing, tools } of homes) {
      expect((withScene(LOCALES[lang], room).ui.objects.names as Record<string, string>)[thing], `${room} ${thing}`).toBeTruthy();
      for (const t of tools) expect((LOCALES[lang].ui.allThings.about as Record<string, string>)[t], t).toBeTruthy();
    }
    const names = homes.map(({ room, thing }) => (withScene(LOCALES[lang], room).ui.objects.names as Record<string, string>)[thing]);
    expect(new Set(names).size).toBe(names.length);
  });

  it('the home shop, be it the cafe or the study, has its own tools as things clear of all it ever gathers and of each other', () => {
    for (const room of ['cafe', 'study'] as const) {
      expect(livesIn(room)).toEqual(Object.values(HOME).flat());
      const boxes = objectBoxes(room);
      for (const thing of Object.keys(HOME)) {
        const a = boxes.find((b) => b.id === thing)!;
        expect(a, `${room} ${thing}`).toBeDefined();
        const over = boxes.filter((b) => b.id !== thing && b.x < a.x + a.w && a.x < b.x + b.w && b.y < a.y + a.h && a.y < b.y + b.h).map((b) => b.id);
        expect(over, `${room} ${thing}`).toEqual([]);
        for (const lang of ['zh-CN', 'en'] as const) expect((withScene(LOCALES[lang], room).ui.objects.names as Record<string, string>)[thing], thing).toBeTruthy();
      }
      expect(boxes.filter((b) => b.id.startsWith('grow-')).length).toBe(GROWTH.length);
    }
    // They are at hand from the bar and the finder, so nothing sends one to another room for them.
    expect(Object.values(HOME).flat().map(placeOf).filter(Boolean)).toEqual([]);
  });

  it('every tool is opened by something one can click in town, but for those that are the shop’s own buttons or only in the list of all things', () => {
    const main = readFileSync('app/renderer/main.ts', 'utf8');
    const acts = [...main.matchAll(/^ {6}act\('(\w+)', /gm)].map((m) => m[1]);
    const day = { sky: 'clear', holiday: null, season: 'winter', tower: 'done', angler: false, stage: null, concert: false, turn: 1 };
    const river = RIVERSIDE.flatMap((id) => (['day', 'night'] as const).map((period) => openedAgain(id, { ...day, period } as never)));
    // main.ts: the pot plants, the goldfish and the gramophone at home clicked again.
    // And the corner bench of the bakery, the post office and the workshop.
    const again = ['pots', 'tank', 'records', 'bake', 'sorting', 'wires'];
    // The counter, the shelf of works, the board, the bookcase, the cup, the cat, the bookshop's reading table; the notice board, the swap shelf.
    const own = ['order', 'shelf', 'projects', 'record', 'bar', 'cat', 'gomoku', 'front', 'swapshelf'];
    const placed = new Set([...PLACE_IDS.flatMap(livesIn), ...Object.values(HOME).flat(), ...river, ...again, ...own]);
    const none = acts.filter((id) => !placed.has(id) && !placed.has(hostOf(id) ?? '')).sort();
    // On the bar above, or in Settings: street, map, today, camera, sound, captions, keys, cover. The rest open from the list of all things.
    expect(none).toEqual(['camera', 'captions', 'cover', 'favour', 'keys', 'map', 'news', 'sound', 'street', 'stroll', 'today', 'tunemaker'].sort());
  });

  it('whoever keeps an old shop goes over to its new things and says a word there, the same ones in both languages', () => {
    for (const room of ['print', 'bookshop', 'studio', 'flowershop', 'bakery', 'post', 'workshop'] as const) {
      const [zh, en] = ['lines', 'lines/en'].map((dir) => parseLines(readFileSync(`${dir}/${room}.yaml`, 'utf8')).shop_idle.filter((l) => l.at));
      expect(zh.length, room).toBeGreaterThanOrEqual(18);
      expect(en.map((l) => [l.id, l.when, l.at, l.by, l.speaker])).toEqual(zh.map((l) => [l.id, l.when, l.at, l.by, l.speaker]));
      for (const w of ['period_dawn', 'period_dusk', 'period_night', 'sky_rain', 'sky_snow', 'sky_fog', 'season_spring', 'season_summer', 'season_autumn', 'season_winter']) expect(zh.map((l) => l.when), `${room} ${w}`).toContain(w);
    }
  });

  it('whoever goes over to a thing against the wall stands next to it, reaches it, and hides little of it or of anything around it', () => {
    const cover = (x: number, b: { x: number; y: number; w: number; h: number }) => Math.max(0, Math.min(x + 6, b.x + b.w) - Math.max(x - 6, b.x)) * Math.max(0, Math.min(60, b.y + b.h) - Math.max(32, b.y)) / (b.w * b.h);
    for (const room of ['cafe', 'study', ...PLACE_IDS] as RoomId[]) for (const thing of livesInThings(room)) {
      const spot = beside(room, thing);
      if (!spot) continue;
      const boxes = objectBoxes(room);
      const it = boxes.find((b) => b.id === thing)!;
      expect(Math.max(it.x - spot.x, spot.x - it.x - it.w), `${room} ${thing}`).toBeLessThanOrEqual(10);
      for (const b of boxes.filter((b) => b.y + b.h <= 62)) expect(cover(spot.x, b), `${room}: at ${thing}, over ${b.id}`).toBeLessThan(0.34);
      // With the player there as well, on the rounds.
      const you = beside(room, thing, spot.x);
      if (you) expect(Math.abs(you.x - spot.x), `${room} ${thing}`).toBeGreaterThanOrEqual(14);
    }
  });

  it('a line about a thing is said next to that very thing', () => {
    for (const [file, room] of [['cafe', 'cafe'], ...['print', 'bookshop', 'studio', 'flowershop', 'bakery', 'post', 'workshop'].map((r) => [r, r])] as [string, RoomId][]) {
      const lines = Object.values(parseLines(readFileSync(`lines/${file}.yaml`, 'utf8'))).flat().filter((l) => l.by);
      expect(lines.length, room).toBeGreaterThanOrEqual(5);
      for (const l of lines) expect(beside(room, l.by!), `${l.id} ${l.by}`).not.toBeNull();
    }
  });

  it('a tool lives in one place only, and never one that is a page of another card', () => {
    const all = [...homes.flatMap((h) => h.tools as readonly string[]), ...Object.values(HOME).flat()];
    expect(new Set(all).size).toBe(all.length);
    expect(all.filter((t) => hostOf(t))).toEqual([]);
  });
});
