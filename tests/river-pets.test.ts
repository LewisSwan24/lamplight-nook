import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BURR_DOOR, FOLIO_WALK, PET_SPOTS, SHOP_PET, petAt } from '../app/renderer/game/shoppets';
import { objectBoxes } from '../app/renderer/game/objects';
import { lintLines, parseLines } from '../app/renderer/translator/lines';
import { LOCALES } from '../app/shared/i18n';

// plan-2.0.md J27: Burr the hedgehog comes into the flower shop at dusk for the saucer by the buckets and stays the
// night, and keeps away in winter; Folio the old tortoise walks the bookshop floor by day, tucks in at night and sleeps
// the winter in a box of straw. Fern and Uncle Page bring them up.

describe('the river shops\' animals', () => {
  it('a hedgehog in the flower shop and a tortoise in the bookshop, named in both languages', () => {
    expect(SHOP_PET).toMatchObject({ flowershop: 'burr', bookshop: 'folio' });
    expect(LOCALES['zh-CN'].animals).toMatchObject({ burr: '刺球', folio: '老墨' });
    expect(LOCALES.en.animals).toMatchObject({ burr: 'Burr', folio: 'Folio' });
  });

  it('Burr is only there from dusk through the night, and not at all in winter', () => {
    for (const period of ['dawn', 'day'] as const) expect(petAt('burr', period, 'clear', 'summer').pose).toBe('away');
    for (const period of ['dusk', 'night'] as const) expect(petAt('burr', period, 'rain', 'autumn')).toMatchObject({ spot: 'saucer', pose: 'eat' });
    for (const period of ['dusk', 'night'] as const) expect(petAt('burr', period, 'clear', 'winter').pose).toBe('away');
  });

  it('Folio walks by day, tucks in at night, and sleeps the winter in the box', () => {
    for (const period of ['dawn', 'day', 'dusk'] as const) expect(petAt('folio', period, 'clear', 'spring')).toMatchObject({ spot: 'rest', pose: 'stroll' });
    expect(petAt('folio', 'night', 'clear', 'summer')).toMatchObject({ spot: 'rest', pose: 'tucked' });
    for (const period of ['day', 'night'] as const) expect(petAt('folio', period, 'snow', 'winter')).toMatchObject({ spot: 'box', pose: 'hibernate' });
  });

  it('keeps both on the floor and out of the furniture, Burr\'s way in coming from the shop door', () => {
    const inFurniture = (room: 'flowershop' | 'bookshop', x: number, y: number) =>
      objectBoxes(room).some((b) => ['table', 'shelf', 'workbench', 'counter', 'lamp'].includes(b.id) && x >= b.x && x < b.x + b.w && y > b.y && y <= b.y + b.h);
    for (const [spot, at] of Object.entries(PET_SPOTS.burr)) {
      expect(at.y >= 150 && at.y <= 178, `burr ${spot}`).toBe(true);
      expect(inFurniture('flowershop', at.x, at.y), `burr ${spot}`).toBe(false);
    }
    expect(BURR_DOOR.y).toBeGreaterThanOrEqual(180);
    for (const x of [FOLIO_WALK.from, FOLIO_WALK.to, PET_SPOTS.folio.box.x]) expect(inFurniture('bookshop', x, FOLIO_WALK.y), `folio at ${x}`).toBe(false);
    expect(FOLIO_WALK.to - FOLIO_WALK.from).toBeGreaterThanOrEqual(30);
  });
});

describe('the keepers bring them up', () => {
  const shops = [['flowershop', 'fangjie', '刺球', 'Burr', 'fl_burr_'], ['bookshop', 'jianbo', '老墨', 'Folio', 'bs_folio_']] as const;
  for (const [shop, keeper, zh, en, id] of shops) {
    it(`${shop}: about ten lines on ${en}, the same in both languages, all the keeper's, some for the time of day or year`, () => {
      const [zhLines, enLines] = [`lines/${shop}.yaml`, `lines/en/${shop}.yaml`].map((f) => parseLines(readFileSync(f, 'utf8')));
      const zhPet = zhLines.shop_idle.filter((l) => l.id.startsWith(id));
      const enPet = enLines.shop_idle.filter((l) => l.id.startsWith(id));
      expect(zhPet.length).toBeGreaterThanOrEqual(10);
      expect(enPet.map((l) => l.id)).toEqual(zhPet.map((l) => l.id));
      expect(enPet.map((l) => l.when)).toEqual(zhPet.map((l) => l.when));
      expect(zhPet.some((l) => l.when === 'season_winter')).toBe(true);
      for (const l of zhPet) expect(l.speaker === keeper && l.bubbles.join('').includes(zh), l.id).toBe(true);
      for (const l of enPet) expect(l.bubbles.join('').includes(en), l.id).toBe(true);
      for (const l of zhPet) expect(l.bubbles.join(''), l.id).not.toMatch(/[他她]/);
      for (const l of enPet) expect(l.bubbles.join(''), l.id).not.toMatch(/\b(he|she|him|her|his)\b/i);
      expect(lintLines({ shop_idle: zhLines.shop_idle }, LOCALES['zh-CN'])).toEqual([]);
      expect(lintLines({ shop_idle: enLines.shop_idle }, LOCALES.en)).toEqual([]);
    });
  }
});
