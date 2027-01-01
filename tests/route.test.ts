import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk, type Desk } from '../app/shared/desk';
import { behind, byTheStreet, goneOn, nextStop, readRoute, ROUTES_MOST, stopAt, STOPS_MOST, type Route } from '../app/shared/route';
import { doorOf } from '../app/renderer/game/town';
import { stepOf } from '../app/shared/undo';

const D = '2026-12-31';
const at = new Date(2026, 11, 31, 9).getTime();
const morning: Route = { id: 'r1', name: '早上', stops: ['pills', 'purse', 'homework'], did: [] };

describe('where one calls on a round', () => {
  it('a shop’s thing in that shop, the home shop’s own at home, and nowhere for a button or the rounds themselves', () => {
    expect(['pills', 'homework', 'notes', 'round', 'screenshot', 'undo', 'map', 'nosuch'].map(stopAt)).toEqual(['clinic', 'school', 'home', null, null, null, null, null]);
  });
  it('one that this version does not know is passed by', () => {
    const r = { ...morning, stops: ['laterTool', 'pills', 'laterTool2'] };
    expect([nextStop(r, 0), nextStop(r, 2)]).toEqual([1, null]);
    expect(goneOn(r, 2, D).did).toEqual([D]);
  });
});

describe('going round', () => {
  it('stop by stop, and at the end the day is written down once', () => {
    const one = goneOn(morning, 1, D);
    expect([one.now, behind(one, D), nextStop(one, 1)]).toEqual([{ day: D, at: 1 }, 1, 1]);
    const end = goneOn(goneOn(one, 3, D), 3, D);
    expect([end.now, end.did, behind(end, D)]).toEqual([undefined, [D], 0]);
  });
  it('left half way, it goes on where it was the same day and begins anew the next', () => {
    const half = goneOn(morning, 2, D);
    expect([behind(half, D), behind(half, '2027-01-01')]).toEqual([2, 0]);
  });
  it('by the street: nobody walks a stretch twice, and what is in one shop stays together', () => {
    const x = (p: Parameters<typeof stopAt>[0]) => ({ home: 100, clinic: 60, school: 300, print: 200, post: 10 })[p as 'home'];
    expect(byTheStreet(['homework', 'letters', 'poster', 'notes', 'pills', 'labels'], x)).toEqual(['notes', 'pills', 'letters', 'poster', 'labels', 'homework']);
    // On the town as it is: never longer than as it was picked, from any order.
    const door = (p: string) => doorOf((p === 'home' ? 'cafe' : p) as 'cafe').x;
    const length = (stops: string[]) => stops.reduce(([sum, from], s) => { const to = door(stopAt(s)!); return [sum + Math.abs(to - from), to]; }, [0, door('home')])[0];
    const all = ['pills', 'letters', 'homework', 'recipes', 'purse', 'manuscript', 'poster', 'habits', 'things'];
    for (let k = 0; k < all.length; k++) { const mixed = [...all.slice(k), ...all.slice(0, k)].reverse(); expect(length(byTheStreet(mixed, door))).toBeLessThanOrEqual(length(mixed)); }
  });
});

describe('on the desk', () => {
  const made = changeDesk(emptyDesk(), { do: 'saveRoute', name: ' 早上  ', stops: morning.stops }, D, at)!;
  const id = made.routes[0].id;
  it('written down, put right without losing its days, and taken off', () => {
    expect(readDesk(JSON.parse(JSON.stringify(made))).routes).toEqual([{ ...morning, id }]);
    const walked = changeDesk(made, { do: 'routeAt', id, at: 3 }, D, at)!;
    const right = changeDesk(walked, { do: 'saveRoute', id, name: '起床以后', stops: ['pills', 'notes'] }, D, at)!;
    expect(right.routes).toEqual([{ id, name: '起床以后', stops: ['pills', 'notes'], did: [D] }]);
    expect(changeDesk(right, { do: 'dropRoute', id }, D, at)!.routes).toEqual([]);
    expect(changeDesk(right, { do: 'dropRoute', id: 'r9' }, D, at)).toBeNull();
  });
  it('given up for today, it begins anew and no day is written', () => {
    const half = changeDesk(made, { do: 'routeAt', id, at: 1 }, D, at)!;
    expect(changeDesk(half, { do: 'routeAt', id, at: null }, D, at)!.routes[0]).toEqual({ ...morning, id });
  });
  it('one stop is no round, without a name neither, and there is an end to how many', () => {
    expect(changeDesk(emptyDesk(), { do: 'saveRoute', name: 'x', stops: ['pills', 'pills'] }, D, at)).toBeNull();
    expect(changeDesk(emptyDesk(), { do: 'saveRoute', name: ' ', stops: morning.stops }, D, at)).toBeNull();
    let desk: Desk = emptyDesk();
    for (let i = 0; i < ROUTES_MOST; i++) desk = changeDesk(desk, { do: 'saveRoute', name: `r ${i}`, stops: morning.stops }, D, at)!;
    expect(new Set(desk.routes.map((r) => r.id)).size).toBe(ROUTES_MOST);
    expect(changeDesk(desk, { do: 'saveRoute', name: 'more', stops: morning.stops }, D, at)).toBeNull();
    expect(readRoute({ ...morning, stops: Array.from({ length: 30 }, (_, i) => `t${i}`) })!.stops.length).toBe(STOPS_MOST);
  });
  it('an old desk has none, and a damaged one is read', () => {
    const { routes: _, ...old } = emptyDesk();
    expect(readDesk(old).routes).toEqual([]);
    expect(readDesk({ ...old, routes: [null, { id: 'x', name: 'a', stops: ['pills', 'purse'] }, { ...morning, did: ['yesterday', D], now: { day: D, at: 9 } }] }).routes).toEqual([{ ...morning, did: [D] }]);
  });
  it('walking on is nothing to take back; taking a round off is', () => {
    const on = { do: 'routeAt', id, at: 1 } as const;
    expect(stepOf(made, changeDesk(made, on, D, at)!, on, at)).toBeNull();
    const off = { do: 'dropRoute', id } as const;
    expect(stepOf(made, changeDesk(made, off, D, at)!, off, at)?.tool).toBe('round');
  });
});
