import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk } from '../app/shared/desk';
import { pillOwners, pillsFor, pillTap } from '../app/shared/familypills';
import type { Pill } from '../app/shared/pills';

const [D, NEXT] = ['2026-12-30', '2026-12-31'];
const all: Pill[] = [
  { id: 'q1', name: '降压药', who: '奶奶', dose: '1 片，饭后', at: ['08:00', '20:00'], each: 1, left: 10, taken: [{ day: D, at: '08:00', when: '08:03' }] },
  { id: 'q2', name: '钙片', who: '奶奶', at: ['12:00'], each: 1, taken: [] },
  { id: 'q3', name: '降压药', who: '爸爸', at: ['08:00'], each: 1, taken: [] },
  { id: 'q4', name: '维生素', at: ['09:00'], each: 1, taken: [] },
  { id: 'q5', name: '消炎药', who: '奶奶', at: ['08:00'], each: 1, until: '2026-12-29', taken: [] },
];
describe('one person’s medicines on their own phone', () => {
  it('only theirs, only today’s, by the hour, with when it was taken', () => {
    expect(pillsFor(all, '奶奶', D)).toEqual({ day: D, list: [{ id: 'q1', at: '08:00', name: '降压药', dose: '1 片，饭后', when: '08:03' }, { id: 'q2', at: '12:00', name: '钙片' }, { id: 'q1', at: '20:00', name: '降压药', dose: '1 片，饭后' }] });
    expect(pillsFor(all, '', D).list.map((x) => x.name)).toEqual(['维生素']);
    expect(pillOwners(all)).toEqual(['奶奶', '爸爸', '']);
  });
  it('a tap is written down once, and can be taken back', () => {
    const tap = { pill: 'q1', at: '20:00', day: D, done: true };
    const change = pillTap(all, '奶奶', tap, D, '20:05')!;
    const desk = changeDesk({ ...emptyDesk(), pills: all }, change, D, 0)!;
    expect(desk.pills[0].taken).toContainEqual({ day: D, at: '20:00', when: '20:05' });
    expect(desk.pills[0].left).toBe(9);
    // Tapped again, on this phone or in the shop meanwhile, nothing is taken twice.
    expect(pillTap(desk.pills, '奶奶', tap, D, '20:06')).toBeNull();
    expect(changeDesk(desk, pillTap(desk.pills, '奶奶', { ...tap, done: false }, D, '20:07')!, D, 0)!.pills[0].left).toBe(10);
  });
  it('not somebody else’s, not from a page left open since yesterday, not an hour that is not there', () => {
    expect(pillTap(all, '奶奶', { pill: 'q3', at: '08:00', day: D, done: true }, D, '08:00')).toBeNull();
    expect(pillTap(all, '奶奶', { pill: 'q1', at: '20:00', day: D, done: true }, NEXT, '00:05')).toBeNull();
    expect(pillTap(all, '奶奶', { pill: 'q1', at: '21:00', day: D, done: true }, D, '21:00')).toBeNull();
    expect(pillTap(all, '奶奶', { pill: 'q5', at: '08:00', day: D, done: true }, D, '08:00')).toBeNull();
  });
});
