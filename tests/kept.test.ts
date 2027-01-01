import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { answersTo, unitSaid } from '../app/shared/answers';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { hasKept, RETIRED } from '../app/shared/kept';
import { takeaway } from '../app/shared/takeaway';

const DAY = '2026-12-30';
/** As 2.1 wrote it before the five were put away. */
const left = {
  zones: [{ id: 'z1', name: '妈妈', zone: 'America/New_York' }],
  weighs: [{ id: 'j1', name: '租哪间', options: ['东边', '西边'], points: [{ name: '价钱', weight: 3, marks: [5, 2] }] }],
  riddles: [0, 3, 7],
};
describe('five tools put away (D46)', () => {
  it('leave what was written with them where it was', () => {
    const desk = readDesk({ ...emptyDesk(), ...left });
    expect({ zones: desk.zones, weighs: desk.weighs, riddles: desk.riddles }).toEqual(left);
    expect(hasKept(desk)).toBe(true);
    // And through another change, and the next opening.
    const later = readDesk(JSON.parse(JSON.stringify(changeDesk(desk, { do: 'addNote', text: '买花' }, DAY, 1)!)));
    expect({ zones: later.zones, weighs: later.weighs, riddles: later.riddles }).toEqual(left);
    expect(JSON.stringify(takeaway(desk, DAY, new Map()))).toContain('租哪间');
  });
  it('the time where somebody is can still be asked for by their name', () => {
    expect(answersTo('妈妈那边几点', readDesk({ ...emptyDesk(), ...left }), new Date(`${DAY}T12:00:00Z`), DAY, unitSaid)[0]).toMatchObject({ of: 'time' });
  });
  it('one thing can be taken off, and the rest stays', () => {
    const desk = readDesk({ ...emptyDesk(), ...left });
    expect(changeDesk(desk, { do: 'dropWeigh', id: 'j1' }, DAY, 1)).toMatchObject({ weighs: [], zones: left.zones, riddles: left.riddles });
    expect(changeDesk(desk, { do: 'dropZone', id: 'z1' }, DAY, 1)).toMatchObject({ zones: [], weighs: left.weighs });
  });
  it('a star, the last opened and a key of one’s own lead to what was left, or go', () => {
    const was = { ...emptyDesk(), tools: { pins: ['notes', 'zones', 'purse', 'riddles', 'clips'], last: ['seal', 'weigh', 'notes'], tried: ['zones'] }, keys: { x: 'weigh', y: 'purse' } };
    const kept = readDesk({ ...was, ...left });
    expect([kept.tools.pins, kept.tools.last, kept.keys]).toEqual([['notes', 'kept', 'purse', 'clips'], ['kept', 'notes'], { x: 'kept', y: 'purse' }]);
    const none = readDesk(was);
    expect([none.tools.pins, none.tools.last, none.keys]).toEqual([['notes', 'purse', 'clips'], ['notes'], { y: 'purse' }]);
  });
  it('are on no list any more', () => {
    const main = readFileSync('app/renderer/main.ts', 'utf8');
    for (const id of RETIRED) {
      expect(main).not.toContain(`act('${id}'`);
      expect(existsSync(`app/renderer/ui/${id}.ts`)).toBe(false);
    }
  });
});
