import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { calendarFile } from '../app/shared/ics-out';
import { forAfar, onDay } from '../app/shared/onday';
import { answersTo } from '../app/shared/answers';
import { readFileSync } from 'node:fs';
import { latestFirst, patients, readVisit, readVisits, takenNow, toGo, type Visit } from '../app/shared/visits';

const D = '2026-12-29';
const v = (n: number, more: Partial<Visit> = {}): Visit => ({ id: `v${n}`, day: '2026-12-10', where: '市一院 心内科', ...more });
describe('visits to a doctor', () => {
  it('to go again: the nearest first, gone to since is over, long past is let go', () => {
    const all = [v(1, { next: { day: '2026-12-20' } }), v(2, { day: '2026-12-20', next: { day: '2027-01-20' } }), v(3, { who: '奶奶', next: { day: '2027-01-05', at: '09:00' } }), v(4, { where: '口腔', next: { day: '2026-10-01' } }), v(5, { where: '眼科', next: { day: '2026-12-25' } })];
    expect(toGo(all, D).map((x) => x.id)).toEqual(['v5', 'v3', 'v2']);
    expect([latestFirst(all)[0].id, patients(all)]).toEqual(['v2', ['', '奶奶']]);
  });
  it('is on its day in the calendar, and in the file of it', () => {
    const visits = [v(1, { who: '奶奶', next: { day: D, at: '09:00', bring: '病历本' } })];
    expect(onDay({ ...emptyDesk(), visits }, D, D, new Map())).toEqual([{ kind: 'visit', text: '09:00 奶奶 \u00B7 市一院 心内科' }]);
    const ics = calendarFile({ notes: [], counts: [], schedules: [] }, 'x', new Date(`${D}T07:00:00`), { people: [], bills: [], projects: [], weekly: [], born: '', plan: {}, visits });
    expect([ics.events, ics.text.includes('20261229T0900')]).toEqual([1, true]);
  });
  it('neither the day nor an answer on a phone tells of a doctor or an interview', () => {
    const desk = { ...emptyDesk(), visits: [v(1, { next: { day: D, at: '09:00' } })], applied: [{ id: 'j1', where: '河边书店', post: '店员', day: D, stage: 'talk' as const, steps: [], next: { day: D } }] };
    const said = (d: typeof desk) => JSON.stringify([onDay(d, D, D, new Map()), answersTo('今天有什么安排', d, new Date(`${D}T07:00:00`), D, () => '')]);
    expect(said(desk)).toMatch(/市一院[\s\S]*河边书店|河边书店[\s\S]*市一院/);
    expect(said(forAfar(desk) as typeof desk)).not.toMatch(/市一院|河边书店/);
    const main = readFileSync('app/main/index.ts', 'utf8');
    expect(main).toContain('dated: onDay(forAfar(desk)');
    expect(main).toContain('answersTo(line, forAfar(memory.desk(), school, numbers)');
  });
  it('the medicines of the same one, those still taken', () => {
    const p = (id: string, more: object) => ({ id, name: id, at: ['08:00'], each: 1, taken: [], ...more });
    expect(takenNow([p('q1', {}), p('q2', { who: '奶奶' }), p('q3', { until: '2026-12-01' })], '', D).map((x) => x.id)).toEqual(['q1']);
    expect(takenNow([p('q1', {}), p('q2', { who: '奶奶' })], '奶奶', D).map((x) => x.id)).toEqual(['q2']);
  });
  it('kept, put right, and read back; what was said keeps its lines', () => {
    const { id: _, ...rest } = v(1, { said: '少盐\n\n  一个月后再来 ' });
    expect(readVisit(rest)!.said).toBe('少盐\n一个月后再来');
    const one = changeDesk(emptyDesk(), { do: 'keepVisit', visit: rest }, D, 5)!;
    const two = changeDesk(one, { do: 'keepVisit', id: 'v5', visit: { ...rest, where: '市二院' } }, D, 6)!;
    expect(readDesk(JSON.parse(JSON.stringify(two))).visits).toMatchObject([{ id: 'v5', where: '市二院' }]);
    expect(changeDesk(two, { do: 'dropVisit', id: 'v5' }, D, 7)!.visits).toEqual([]);
    expect(readVisits([v(1), { ...v(2), where: '' }, { ...v(3), day: 'x' }, null])).toEqual([v(1)]);
    const { visits: __, ...old } = emptyDesk();
    expect(readDesk(old).visits).toEqual([]);
  });
});
