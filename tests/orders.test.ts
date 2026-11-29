import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { MemoryStore } from '../app/main/memory';
import { addDays, BUYERS, flowerOf, inSeason, seasonOfDay, type FlowerId } from '../app/shared/flowers';
import { LOCALES } from '../app/shared/i18n';
import {
  dueOn, eveOf, matches, onWall, orderOf, ORDERS_A_EVE, ORDERS_KEPT, ordersOn, readOrders, WALL_SLIPS, withMade, withTaken, type OrderRecord,
} from '../app/shared/orders';
import { emptyTown, TOWN_MOVE } from '../app/shared/town';

// plan-2.0.md J38: the day before the lantern festival, mid-autumn and Christmas, three neighbours leave orders on
// Fern's worktable; you make each up to its slip, they collect them on the day, and the slips go up on the wall.

const EVE = '2027-12-17';
const DAY = '2027-12-18';

describe('the order days', () => {
  it('the day before each of three festivals, and no other', () => {
    expect(eveOf(EVE)).toBe('christmas');
    expect(eveOf(DAY)).toBeNull();
    expect(eveOf('2027-12-10')).toBeNull();
    const eves = Array.from({ length: 365 }, (_, i) => addDays('2027-01-01', i)).filter((d) => eveOf(d));
    expect(new Set(eves.map(eveOf))).toEqual(new Set(['lantern', 'mid_autumn', 'christmas']));
    expect(eves).toHaveLength(3);
  });

  it('three orders on an eve, none on other days, each from a different neighbour, the same every time', () => {
    expect(ordersOn(DAY)).toEqual([]);
    const orders = ordersOn(EVE);
    expect(orders).toHaveLength(ORDERS_A_EVE);
    expect(new Set(orders.map((o) => o.who)).size).toBe(ORDERS_A_EVE);
    for (const o of orders) {
      expect(BUYERS).toContain(o.who);
      expect(o.holiday).toBe('christmas');
      expect(o.stems).toHaveLength(2);
      expect(o.stems[0].flower).not.toBe(o.stems[1].flower);
      const total = o.stems.reduce((n, s) => n + s.n, 0);
      expect(total).toBeGreaterThanOrEqual(3);
      expect(total).toBeLessThanOrEqual(5);
      for (const s of o.stems) expect(inSeason(flowerOf(s.flower), seasonOfDay(EVE)), s.flower).toBe(true);
    }
    expect(ordersOn(EVE)).toEqual(orders);
  });
});

describe('making one up', () => {
  const order = ordersOn(EVE)[0];
  const exact = order.stems.flatMap((s) => Array<FlowerId>(s.n).fill(s.flower));
  it('matches only the slip exactly, in any order', () => {
    expect(matches(order, exact)).toBe(true);
    expect(matches(order, [...exact].reverse())).toBe(true);
    expect(matches(order, exact.slice(1))).toBe(false);
    expect(matches(order, [...exact, order.stems[0].flower])).toBe(false);
    expect(matches(order, [...exact, 'rose' === order.stems[0].flower || 'rose' === order.stems[1].flower ? 'plum' : 'rose'])).toBe(false);
  });

  it('is written down once, only for an order on the day; collected the day after, and pinned on the wall', () => {
    let recs: OrderRecord[] = [];
    recs = withMade(recs, EVE, order.who)!;
    expect(recs).toEqual([{ eve: EVE, who: order.who, made: EVE }]);
    expect(withMade(recs, EVE, order.who)).toBeNull();
    expect(withMade(recs, DAY, order.who)).toBeNull();
    const stranger = BUYERS.find((b) => !ordersOn(EVE).some((o) => o.who === b))!;
    expect(withMade(recs, EVE, stranger)).toBeNull();
    expect(dueOn(recs, EVE)).toEqual([]);
    expect(dueOn(recs, DAY)).toEqual([recs[0]]);
    expect(onWall(recs)).toEqual([]);
    recs = withTaken(recs, DAY, order.who)!;
    expect(recs[0].taken).toBe(DAY);
    expect(dueOn(recs, DAY)).toEqual([]);
    expect(withTaken(recs, DAY, order.who)).toBeNull();
    expect(onWall(recs)).toEqual(recs);
    expect(orderOf(recs[0])).toEqual(order);
    // Not made, not collected.
    expect(dueOn(withMade([], EVE, ordersOn(EVE)[1].who)!, addDays(DAY, 1))).toEqual([]);
  });

  it('keeps twelve, and the wall shows six, newest first', () => {
    const eves = Array.from({ length: 365 * 6 }, (_, i) => addDays('2027-01-01', i)).filter((d) => eveOf(d));
    let recs: OrderRecord[] = [];
    for (const eve of eves) {
      for (const o of ordersOn(eve)) {
        recs = withMade(recs, eve, o.who)!;
        recs = withTaken(recs, addDays(eve, 1), o.who)!;
      }
    }
    expect(recs.length).toBe(ORDERS_KEPT);
    const wall = onWall(recs);
    expect(wall).toHaveLength(WALL_SLIPS);
    expect(wall[0].eve).toBe(eves.at(-1));
    expect(readOrders(JSON.parse(JSON.stringify(recs)))).toEqual(recs);
    expect(readOrders([{ eve: EVE, who: 'cat', made: EVE }, { eve: 5 }, null])).toEqual([]);
  });

  it('is kept by the shop', () => {
    const store = new MemoryStore(join(mkdtempSync(join(tmpdir(), 'lamplight-orders-')), 'memory.json'));
    (store as unknown as { data: { shop: unknown } }).data.shop = { done: 1, grown: [], told: [TOWN_MOVE], town: emptyTown() };
    expect(store.makeOrder(order.who, new Date(`${EVE}T10:00:00`))).toBe(true);
    expect(store.makeOrder(order.who, new Date(`${EVE}T10:05:00`))).toBe(false);
    expect(store.takeOrder(order.who, new Date(`${DAY}T11:00:00`))).toBe(true);
    expect(store.takeOrder(order.who, new Date(`${DAY}T11:00:00`))).toBe(false);
    expect((store as unknown as { data: { shop: { town: { orders: unknown } } } }).data.shop.town.orders).toEqual([{ eve: EVE, who: order.who, made: EVE, taken: DAY }]);
  });
});

describe('the words', () => {
  it('has the card, Fern\'s and the neighbours\' words in both languages', () => {
    for (const [lang, L] of Object.entries(LOCALES)) {
      const O = (L.ui as Record<string, unknown>).orders as Record<string, string | Record<string, string>>;
      for (const k of ['title', 'intro', 'make', 'made', 'wrap', 'again', 'wrapped', 'handed', 'label']) expect(typeof O[k], `${lang} ${k}`).toBe('string');
      expect(O.slip).toContain('{who}');
      expect(O.slip).toContain('{stems}');
      expect(O.stem).toContain('{flower}');
      expect(O.stem).toContain('{n}');
      expect(O.wall).toContain('{who}');
      expect(O.read).toContain('{stems}');
      for (const h of ['lantern', 'mid_autumn', 'christmas']) {
        expect(typeof (O.collect as Record<string, string>)[h], `${lang} collect.${h}`).toBe('string');
        expect(typeof (O.holidays as Record<string, string>)[h], `${lang} holidays.${h}`).toBe('string');
      }
      for (const line of [O.wrapped, O.handed, ...Object.values(O.collect as Record<string, string>)] as string[]) {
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
