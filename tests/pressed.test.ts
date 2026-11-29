import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { arrange, bouquetLook, onTable, pickable } from '../app/shared/bouquet';
import { chronicle } from '../app/shared/chronicle';
import { addDays, FLOWER_IDS, shelfOn, stageOf } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';
import { GIFT_EVERY_DAYS, giftDue, giftFlower, kindsOf, pressable, pressInto, readPressed } from '../app/shared/pressed';

// plan-2.0.md J40: the bunch at home, once every stem has wilted, pressed into the town's record, a page of its own;
// and now and then a wilting stem from Fern's stand, pressed for you.

const DAY = '2027-04-12';
const at = (day: string) => new Date(`${day}T10:00:00`);
const made = () => arrange(DAY, [], pickable(DAY, []).map((b) => b.flower).slice(0, 3), 'jug')!;
/** The first day the bunch has wilted all through and is still on the table, and the first it is gone. */
function wiltDays() {
  const b = made();
  let wilted = '';
  let gone = '';
  for (let d = 0; d < 20 && !gone; d++) {
    const day = addDays(DAY, d);
    if (!wilted && onTable(b, day) && bouquetLook(b, day) === 'wilted') wilted = day;
    if (!onTable(b, day)) gone = day;
  }
  return { b, wilted, gone };
}

describe('pressing', () => {
  it('one of each kind, the first day kept and each time counted', () => {
    let log = pressInto([], ['rose', 'tulip', 'rose'], DAY);
    expect(log).toEqual([{ id: 'rose', date: DAY, n: 1 }, { id: 'tulip', date: DAY, n: 1 }]);
    log = pressInto(log, ['rose'], addDays(DAY, 9));
    expect(log).toEqual([{ id: 'rose', date: DAY, n: 2 }, { id: 'tulip', date: DAY, n: 1 }]);
    expect(readPressed([...log, { id: 'weed', date: DAY, n: 1 }, { id: 'rose', date: DAY, n: 0 }, null, 'x'])).toEqual(log);
    expect(readPressed(undefined)).toEqual([]);
  });

  it('only a bunch still on the table with every stem wilted', () => {
    const { b, wilted, gone } = wiltDays();
    expect(wilted).not.toBe('');
    expect(gone > wilted).toBe(true);
    expect(pressable(b, DAY)).toBe(false);
    expect(pressable(b, addDays(wilted, -1))).toBe(false);
    expect(pressable(b, wilted)).toBe(true);
    expect(pressable(b, gone)).toBe(false);
    expect(pressable(undefined, wilted)).toBe(false);
    expect(kindsOf(b)).toEqual([...new Set(b.stems.map((s) => s.flower))]);
  });
});

describe("Fern's stem", () => {
  it('a kind wilting on her stand that day, unsold; none when nothing is', () => {
    const days = Array.from({ length: 30 }, (_, i) => addDays(DAY, i));
    const wilting = days.find((d) => shelfOn(d, []).some((v) => v.bunch && stageOf(v.bunch, d) === 'wilting'))!;
    expect(wilting).toBeDefined();
    const id = giftFlower(wilting, [])!;
    const slot = shelfOn(wilting, []).findIndex((v) => v.bunch?.flower === id && stageOf(v.bunch, wilting) === 'wilting');
    expect(slot).toBeGreaterThanOrEqual(0);
    // Sold, that vase is not hers to press.
    const sold = shelfOn(wilting, []).flatMap((v, s) => (v.bunch && stageOf(v.bunch, wilting) === 'wilting' ? [{ day: wilting, slot: s, who: 'granny' as const }] : []));
    expect(giftFlower(wilting, sold)).toBeNull();
    const fresh = days.find((d) => shelfOn(d, []).every((v) => !v.bunch || stageOf(v.bunch, d) !== 'wilting'));
    if (fresh) expect(giftFlower(fresh, [])).toBeNull();
  });

  it('at most once a week', () => {
    expect(GIFT_EVERY_DAYS).toBe(7);
    expect(giftDue(undefined, DAY)).toBe(true);
    expect(giftDue(DAY, addDays(DAY, 6))).toBe(false);
    expect(giftDue(DAY, addDays(DAY, 7))).toBe(true);
  });
});

describe('the shop keeps it', () => {
  const store = () => {
    const s = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-pressed-')), 'memory.json'));
    (s as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    return s;
  };

  it('presses the wilted bunch once and takes it off the table', () => {
    const s = store();
    const { b, wilted } = wiltDays();
    expect(s.pressBouquet(at(wilted))).toBeNull();
    expect(s.arrangeBouquet(b.stems.map((x) => x.flower), 'jug', at(DAY))).toBe(true);
    expect(s.pressBouquet(at(DAY))).toBeNull();
    expect(s.pressBouquet(at(wilted))).toEqual(kindsOf(b));
    const town = s.shopState(at(wilted)).town!;
    expect(town.bouquet).toBeUndefined();
    expect(town.pressed).toEqual(kindsOf(b).map((id) => ({ id, date: wilted, n: 1 })));
    expect(s.pressBouquet(at(wilted))).toBeNull();
  });

  it("keeps Fern's stem and the day she gave it, a week apart", () => {
    const s = store();
    const days = Array.from({ length: 60 }, (_, i) => addDays(DAY, i));
    const first = days.find((d) => giftFlower(d, []))!;
    const id = s.fernPress(at(first));
    expect(id).toBe(giftFlower(first, []));
    expect(s.shopState(at(first)).town?.pressedGift).toBe(first);
    expect(s.shopState(at(first)).town?.pressed).toEqual([{ id, date: first, n: 1 }]);
    expect(s.fernPress(at(first))).toBeNull();
    const again = days.find((d) => d >= addDays(first, GIFT_EVERY_DAYS) && giftFlower(d, []));
    if (again) expect(s.fernPress(at(again))).toBe(giftFlower(again, []));
  });
});

describe('the record', () => {
  it('a page for pressed flowers, one entry to a kind, with the first day and how many', () => {
    const town = { ...emptyTown(), pressed: [{ id: 'rose' as const, date: DAY, n: 3 }] };
    const parts = chronicle({ shop: { done: 1, grown: [], told: [], town } as never, postcards: [] });
    const page = parts.find((p) => p.id === 'pressed')!;
    expect(page.entries.map((e) => e.id)).toEqual(FLOWER_IDS);
    expect(page.entries.find((e) => e.id === 'rose')).toMatchObject({ date: DAY, n: 3 });
    expect(page.entries.filter((e) => e.date !== null)).toHaveLength(1);
  });

  it('has its words in both languages, short, nobody called he or she', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const P = L.ui.pressed;
      const C = L.ui.chronicle;
      expect(P.fern, lang).toContain('{flower}');
      expect(C.pressedCount, lang).toContain('{n}');
      const lines = [P.title, P.intro, P.press, P.done, P.fern, P.label, C.parts.pressed, C.hints.pressed, C.pressedCount];
      for (const line of lines) {
        if (lang === 'zh-CN') {
          expect(line.length, line).toBeLessThanOrEqual(22);
          expect(line).not.toMatch(/[他她]/);
        } else {
          expect(line.length, line).toBeLessThanOrEqual(44);
          expect(line).not.toMatch(/\b(he|she|him|her|his)\b/i);
        }
      }
    }
  });
});
