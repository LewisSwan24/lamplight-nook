import { describe, expect, it } from 'vitest';
import { appliedRows, inTurn, quiet, readApplieds, sofar, type Applied } from '../app/shared/applied';
import { changeDesk, emptyDesk, readDesk, type Desk } from '../app/shared/desk';
import { calendarFile } from '../app/shared/ics-out';
import { onDay } from '../app/shared/onday';

const D = '2026-12-29';
const a = (n: number, more: Partial<Applied> = {}): Applied => ({ id: `j${n}`, where: `公司${n}`, post: '设计师', day: '2026-12-20', stage: 'sent', steps: [], ...more });
describe('where one has applied', () => {
  it('a step on is noted with its day, and an interview that is over goes with it', () => {
    const desk: Desk = { ...emptyDesk(), applied: [a(1, { next: { day: '2026-12-28', at: '10:00' } })] };
    const { id: _, ...had } = desk.applied[0];
    const on = changeDesk(desk, { do: 'keepApplied', id: 'j1', applied: { ...had, stage: 'talk' } }, D, 5)!.applied[0];
    expect(on).toEqual({ ...a(1), stage: 'talk', steps: [{ day: D, stage: 'talk' }] });
    // A new day said along with it stays.
    expect(changeDesk(desk, { do: 'keepApplied', id: 'j1', applied: { ...had, stage: 'talk', next: { day: '2027-01-04' } } }, D, 5)!.applied[0].next).toEqual({ day: '2027-01-04' });
    // Only the words put right: no step.
    expect(changeDesk(desk, { do: 'keepApplied', id: 'j1', applied: { ...had, post: '主管' } }, D, 5)!.applied[0]).toMatchObject({ post: '主管', steps: [], next: { at: '10:00' } });
    expect(changeDesk(desk, { do: 'keepApplied', id: 'j9', applied: had }, D, 5)).toBeNull();
  });
  it('two weeks without a word are told, but not of one with an interview ahead or that is over', () => {
    const old = { day: '2026-12-01' };
    expect([a(1, old), a(2), a(3, { ...old, next: { day: '2027-01-02' } }), a(4, { ...old, stage: 'no' }), a(5, { ...old, steps: [{ day: '2026-12-25', stage: 'test' }], stage: 'test' })].map((x) => quiet(x, D))).toEqual([28, null, null, null, null]);
  });
  it('what is arranged first, what is over last, and how it stands', () => {
    const all = [a(1, { stage: 'no' }), a(2), a(3, { next: { day: '2027-01-05' }, stage: 'talk', steps: [{ day: D, stage: 'talk' }] }), a(4, { next: { day: '2026-12-30' } }), a(5, { stage: 'quit', steps: [{ day: D, stage: 'offer' }, { day: D, stage: 'quit' }] })];
    expect(inTurn(all, D).map((x) => x.id)).toEqual(['j4', 'j3', 'j2', 'j5', 'j1']);
    expect(sofar(all)).toEqual({ sent: 5, met: 2, offers: 1, open: 3 });
  });
  it('an interview is on its day, in the calendar and in the file of it', () => {
    const desk = { ...emptyDesk(), applied: [a(1, { next: { day: D, at: '14:00' } }), a(2, { next: { day: D }, stage: 'no' })] };
    expect(onDay(desk, D, D, new Map()).filter((x) => x.kind === 'applied').map((x) => x.text)).toEqual(['14:00 公司1 \u00B7 设计师']);
  });
  it('is read back from a file, the damaged left out', () => {
    expect(readApplieds([a(1), { ...a(2), where: '' }, { ...a(3), stage: 'x', next: { day: 'y' }, steps: [null] }])).toEqual([a(1), a(3)]);
    const { applied: _, ...old } = emptyDesk();
    expect(readDesk(old).applied).toEqual([]);
  });
});
it('the calendar file has it at its hour, and nothing of what is over', () => {
  const applied = [a(1, { next: { day: '2027-01-05', at: '14:00' } }), a(2, { next: { day: '2027-01-06' }, stage: 'no' })];
  const ics = calendarFile({ notes: [], counts: [], schedules: [] }, 'x', new Date(`${D}T10:00:00`), { people: [], bills: [], projects: [], weekly: [], born: '', plan: {}, applied });
  expect(ics.events).toBe(1);
  expect(ics.text).toContain('20270105T1400');
  expect(ics.text).toContain('公司1');
});

it('as a table: the oldest first, how far each came, and no notes', () => {
  const a = (id: string, day: string, more: Partial<Applied> = {}): Applied => ({ id, where: `w${id}`, post: 'p', day, stage: 'sent', steps: [], ...more });
  const rows = appliedRows([a('j2', '2026-12-20', { note: 'pays badly' }), a('j1', '2026-12-01', { stage: 'talk', steps: [{ day: '2026-12-10', stage: 'talk' }] })], { head: ['1', '2', '3', '4', '5'], stage: (s) => s.toUpperCase() });
  expect(rows).toEqual([['1', '2', '3', '4', '5'], ['2026-12-01', 'wj1', 'p', 'TALK', '2026-12-10'], ['2026-12-20', 'wj2', 'p', 'SENT', '']]);
});
