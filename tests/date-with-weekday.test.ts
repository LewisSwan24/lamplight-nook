import { expect, it } from 'vitest';
import { whenSaid } from '../app/shared/oneline';
import { slashDay, strokeOrder, strokes } from '../app/shared/slashday';
import { daysSaid } from '../app/shared/saiddays';

/** A Monday. */
const now = new Date(2026, 11, 28, 10);
const due = (line: string) => whenSaid(line, now, []).due;

it('a date with its weekday beside it, as schools and clinics write it, is that date', () => {
  for (const line of ['1月5日（周二）下午3点家长会', '1月5日周二下午3点', '周二 1月5日 交作业', '1月5号，星期二，体检', '5号（周二）体检', '2027-01-05 周二 交报告', '2027年1月5日(星期二)',
    'Tue 5 Jan 3pm dentist', 'Tuesday, January 5 hand in essay', '5 January (Tuesday) dentist', 'dentist on Tuesday the 5th', 'Tuesday 5th January dentist']) expect(due(line), line).toBe('2027-01-05');
  // Where the two do not go together, the date is what was looked up.
  expect(due('1月5日周三体检')).toBe('2027-01-05');
});
it('a weekday by itself is still the one coming, with an hour or a number after it', () => {
  expect(due('周五 3-5点 开会')).toBe('2027-01-01');
  expect(due('Tue 5pm gym')).toBe('2026-12-29');
  expect(due('周二3号楼开会')).toBe('2026-12-29');
  expect(due('下周三交')).toBe('2027-01-06');
});
it('the slip does not offer another day for one that is written out', () => {
  for (const line of ['宝宝生日邀请函\n1月5日（周二）下午3点 @家里', "Mia's birthday, Tue 5 Jan, 3pm", '12.31 周四 跨年']) expect(daysSaid(line, now), line).toEqual([]);
  expect(daysSaid('party Friday 1st', now).map((d) => d.day)).toEqual(['2027-01-01']);
});
const both = (line: string) => { const { due: day, at } = whenSaid(line, now, []); return [day, at].filter(Boolean).join(' '); };
it('a meeting from three to five begins at three', () => {
  expect(both('周五 3-5点 开会')).toBe('2027-01-01 15:00');
  expect(both('周六上午9-11点 钢琴课')).toBe('2027-01-02 09:00');
  expect(both('Meeting Thu 10-11:30am')).toBe('2026-12-31 10:00');
  expect(both('swimming Sat 9-10')).toBe('2027-01-02 09:00');
  expect(both('8日14时面试')).toBe('2027-01-08 14:00');
  expect(both('1月8日14时30分面试')).toBe('2027-01-08 14:30');
  // Neither an hour nor a day.
  for (const line of ['作业 3-5 页', '日本 3日游', '买 3-5 斤苹果', '8小时工作']) expect(both(line), line).toBe('');
});
it('the sixth of January at half past five is not the fifth', () => {
  expect(both('Parents evening Wed 6th Jan 5.30pm')).toBe('2027-01-06 17:30');
  expect(both('NYE party 31st 8pm till late')).toBe('2026-12-31 20:00');
  expect(both("Dad's 60th birthday lunch")).toBe('');
});
it('a date with a stroke goes by the weekday beside it, else by how the country writes it, else it is not guessed', () => {
  const on = (line: string, first?: 'month' | 'day') => slashDay(line, now, first);
  expect(on('Dentist Tue 5/1 at 14:20', 'month')).toBe('2027-01-05');
  expect(on('Dentist 7/1 at 14:20', 'day')).toBe('2027-01-07');
  expect(on('Dentist 7/1 at 14:20', 'month')).toBe('2027-07-01');
  strokes.first = undefined;
  expect(on('Dentist 7/1 at 14:20')).toBe('either');
  expect(both('Dentist 7/1 at 14:20')).toBe('');
  strokes.first = 'day';
  expect(both('Dentist 7/1 at 14:20')).toBe('2027-01-07 14:20');
  expect(['en-US', 'en-GB', 'zh-CN'].map((w) => strokeOrder(w))).toEqual(['month', 'day', undefined]);
  expect(on('Interview: 08/01/2027 2pm', 'day')).toBe('2027-01-08');
  expect(on('Interview 25/1 2pm', 'month')).toBe('2027-01-25');
  expect(on('due 3/2', 'day')).toBe('2027-02-03');
  // A half cup, all day long, and a score are no days.
  for (const line of ['buy 1/2 lb butter', 'open 24/7', 'won 3/1', 'page 3/4 done']) expect(on(line, 'day'), line).toBeNull();
});
