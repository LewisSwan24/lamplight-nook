import { describe, expect, it } from 'vitest';
import { answersTo, unitSaid } from '../app/shared/answers';
import { dayLog, leftToNote } from '../app/shared/daylog';
import { changeDesk, emptyDesk, readDesk, type Desk } from '../app/shared/desk';
import { eachLine } from '../app/shared/eachline';
import { takenAt } from '../app/shared/gaugeparts';
import { gaugeCsv, gaugeSvg, morningAndEvening, readGauges, withMark, type Gauge } from '../app/shared/gauges';
import { meant } from '../app/shared/oneline';

const [Y, D] = ['2026-12-28', '2026-12-29'];
const at = (hour: number) => new Date(`${D}T${String(hour).padStart(2, '0')}:00:00`).getTime();
const g = (list: Gauge['list'], two = true): Gauge => ({ id: 'g1', name: '血压', unit: 'mmHg', ...(two ? { two: true as const } : {}), list });
const with_ = (list: Gauge['list']): Desk => ({ ...emptyDesk(), gauges: [g(list)] });
/** A line put where it belongs, at that hour. */
const say = (desk: Desk, line: string, hour: number): Desk => changeDesk(desk, meant(line, desk, D).find((m) => m.to === 'gauge')!.change, D, at(hour))!;

describe('blood pressure, morning and evening', () => {
  it('a day keeps both, and the same one written again takes its own place only', () => {
    const one = withMark(withMark(g([]), { day: D, v: 128, w: 82, part: 'pm' }), { day: D, v: 135, w: 88, part: 'am' });
    expect(one.list).toEqual([{ day: D, v: 135, w: 88, part: 'am' }, { day: D, v: 128, w: 82, part: 'pm' }]);
    expect(withMark(one, { day: D, v: 130, w: 80, part: 'pm' }).list.map((m) => m.v)).toEqual([135, 130]);
  });
  it('what was kept before is read as it was: nobody says morning for it, and a new one stands beside it', () => {
    const old = [{ day: Y, v: 130, w: 85, note: '早上' }, { day: D, v: 131, w: 84 }];
    const desk = readDesk(with_(old));
    expect(desk.gauges[0].list).toEqual(old);
    const now = say(desk, '血压 126/80', 21).gauges[0].list;
    expect(now).toEqual([...old, { day: D, v: 126, w: 80, part: 'pm' }]);
    expect(morningAndEvening(now)).toBeNull();
    expect(readDesk({ ...desk, gauges: [g([...now].reverse())] }).gauges[0].list).toEqual(now);
  });
  it('a single number stays one a day, whatever the hour', () => {
    const desk = { ...emptyDesk(), gauges: [g([{ day: D, v: 60, note: '晚' }], false)] };
    expect(changeDesk(desk, { do: 'markGauge', id: 'g1', mark: { day: D, v: 61 }, byHour: true }, D, at(21))!.gauges[0].list).toEqual([{ day: D, v: 61, note: '晚' }]);
    expect(readGauges([g([{ day: D, v: 60, part: 'pm' }], false)])[0].list).toEqual([{ day: D, v: 60 }]);
  });
  it('in one line: as it was said, or else by the clock', () => {
    const day = say(say(say(with_([]), '血压 135/88', 7), '血压 126/82', 21), '血压 124/80', 22);
    expect(day.gauges[0].list).toEqual([{ day: D, v: 135, w: 88, part: 'am' }, { day: D, v: 124, w: 80, part: 'pm' }]);
    expect(say(with_([]), '早上血压 135/88', 21).gauges[0].list).toEqual([{ day: D, v: 135, w: 88, part: 'am' }]);
    expect(say(with_([]), '血压早上135/88', 21).gauges[0].list).toEqual([{ day: D, v: 135, w: 88, part: 'am' }]);
    expect(say(with_([]), '昨晚血压 128/82', 8).gauges[0].list).toEqual([{ day: Y, v: 128, w: 82, part: 'pm' }]);
    expect(say(emptyDesk(), '今早血压 135/88', 21).gauges[0].list).toEqual([{ day: D, v: 135, w: 88, part: 'am' }]);
    expect(say(emptyDesk(), '血压 135/88', 21).gauges[0].list).toEqual([{ day: D, v: 135, w: 88, part: 'pm' }]);
  });
  it('reads the words in both languages, and leaves meals alone', () => {
    expect(takenAt('blood pressure 135/88 this morning', D)).toEqual({ part: 'am', day: D, rest: 'blood pressure 135/88' });
    expect(takenAt('last night blood pressure 128/82', D)).toEqual({ part: 'pm', day: Y, rest: 'blood pressure 128/82' });
    expect(takenAt('晚上量的血压 128/82', D)?.rest).toBe('血压 128/82');
    expect([takenAt('晚饭前 128/82', D), takenAt('血压 128/82', D)]).toEqual([null, null]);
  });
  it('asked in the same box, it says which it was', () => {
    const desk = with_([{ day: Y, v: 130, w: 85 }, { day: D, v: 135, w: 88, part: 'am' }, { day: D, v: 124, w: 80, part: 'pm' }]);
    const n = (q: string, d = desk) => answersTo(q, d, new Date(at(22)), D, unitSaid)[0]?.with.n;
    expect(n('血压多少')).toBe('早上 135/88、晚上 124/80 mmHg');
    expect(n('早上血压多少')).toBe('早上 135/88 mmHg');
    expect(n('晚上血压?')).toBe('晚上 124/80 mmHg');
    expect(n('血压多少', with_([{ day: Y, v: 130, w: 85 }]))).toBe('130/85 mmHg');
  });
  it('a list pasted in: marked where it says so, and not where it does not', () => {
    const marks = (line: string) => { const c = eachLine('gauge', line, with_([]), D, 'g1')?.change; return c?.do === 'markGauge' ? c.mark : null; };
    expect(marks('12-20 120/80 早上')).toEqual({ day: '2026-12-20', v: 120, w: 80, part: 'am' });
    expect(marks('12-20 晚上 120/80 头晕')).toEqual({ day: '2026-12-20', v: 120, w: 80, part: 'pm', note: '头晕' });
    expect(marks('12-20 120/80')).toEqual({ day: '2026-12-20', v: 120, w: 80 });
  });
  it('one of the two is taken away by itself', () => {
    const desk = with_([{ day: D, v: 131, w: 84 }, { day: D, v: 135, w: 88, part: 'am' }, { day: D, v: 124, w: 80, part: 'pm' }]);
    const left = (part?: 'am' | 'pm') => changeDesk(desk, { do: 'unmarkGauge', id: 'g1', day: D, ...(part ? { part } : {}) }, D, at(22))!.gauges[0].list.map((m) => m.v);
    expect([left('pm'), left('am'), left()]).toEqual([[131, 135], [131, 124], [135, 124]]);
  });
  it('the evening is still to come for somebody who writes it down', () => {
    const left = (list: Gauge['list']) => leftToNote(with_(list), D, { water: 'w', mood: 'm' });
    expect(left([{ day: Y, v: 130, w: 85, part: 'pm' }, { day: D, v: 135, w: 88, part: 'am' }])).toEqual(['血压 晚上']);
    expect(left([{ day: Y, v: 130, w: 85 }, { day: D, v: 135, w: 88, part: 'am' }])).toEqual([]);
    expect(left([{ day: Y, v: 130, w: 85 }])).toEqual(['血压']);
    expect(dayLog(with_([]), D).gauges).toHaveLength(1);
  });
  it('each has a mean of its own, a place of its own on the line, and a column in the table', () => {
    const l: Gauge['list'] = [{ day: Y, v: 140, w: 90, part: 'am' }, { day: Y, v: 120, w: 80, part: 'pm' }, { day: D, v: 130, w: 86, part: 'am' }, { day: D, v: 200, w: 100 }];
    expect(morningAndEvening(l)).toMatchObject([{ v: 135, w: 88 }, { v: 120, w: 80 }]);
    expect(morningAndEvening([l[0], l[2]])).toBeNull();
    const xs = [...gaugeSvg(g(l.slice(0, 3)), l.slice(0, 3)).matchAll(/<circle cx="([\d.]+)"/g)].map((m) => Number(m[1])).slice(0, 3);
    expect(xs[1] - xs[0]).toBeCloseTo(xs[2] - xs[1], 0);
    // The days written under the line are those that have something on them, the last one too.
    const days = [...gaugeSvg(g(l.slice(0, 2)), l.slice(0, 2)).matchAll(/>(\d+\/\d+)</g)].map((m) => m[1]);
    expect(days).toEqual(['12/28']);
    const rows = gaugeCsv(g(l), ['a'], { am: '早上', pm: '晚上' }).split('\r\n');
    expect([rows[2], rows[4]]).toEqual([`"${Y}","晚上","120","80",""`, `"${D}","","200","100",""`]);
  });
});
