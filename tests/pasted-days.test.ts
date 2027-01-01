import { afterAll, beforeEach, expect, it } from 'vitest';
import { readDesk } from '../app/shared/desk';
import { eachLine, type ListedIn } from '../app/shared/eachline';
import { meant } from '../app/shared/oneline';
import { setLocale } from '../app/shared/i18n';

const desk = readDesk({});
const take = (to: ListedIn, line: string) => eachLine(to, line, desk, '2026-12-28')?.change as Record<string, any> | undefined;
beforeEach(() => setLocale('zh-CN'));
afterAll(() => setLocale('zh-CN'));

it('a school\'s list of dates goes in with what is to be done, not with the weekday or the hour', () => {
  const due = (line: string) => { const d = take('dues', line)?.due; return d && [d.day, d.text, d.sum]; };
  expect(due('1月5日（周二） 交寒假作业')).toEqual(['2027-01-05', '交寒假作业', undefined]);
  expect(due('12月30日前 交回执')).toEqual(['2026-12-30', '交回执', undefined]);
  expect(due('1月8日 14:00 家长会')).toEqual(['2027-01-08', '家长会 14:00', undefined]);
  expect(due('14:00 1月8日 家长会')).toEqual(['2027-01-08', '家长会 14:00', undefined]);
  expect(due('周五 水电费 230')).toEqual(['2027-01-01', '水电费', 23000]);
  setLocale('en');
  expect(due('Tue 5 Jan - hand in essay')).toEqual(['2027-01-05', 'hand in essay', undefined]);
  expect(due('Fri 8 January: library books')).toEqual(['2027-01-08', 'library books', undefined]);
});
it('what was spent is taken with its day, however the day is written', () => {
  const paid = (line: string) => { const l = take('purse', line)?.line; return l && [l.day, l.sum, l.note]; };
  expect(paid('12月26日（周六） 打车 23')).toEqual(['2026-12-26', 2300, '打车']);
  expect(paid('美团外卖-黄焖鸡 -26.80')).toEqual(['2026-12-28', 2680, '美团外卖-黄焖鸡']);
  setLocale('en');
  expect(paid('27 Dec Tesco £34.20')).toEqual(['2026-12-27', 3420, 'Tesco']);
  expect(paid('Sat 26 Dec taxi 12')).toEqual(['2026-12-26', 1200, 'taxi']);
  expect(paid('Dec 24 coffee 3.50')).toEqual(['2026-12-24', 350, 'coffee']);
});
it('a chore for the first of the month comes once a month', () => {
  const chore = (line: string) => { const c = take('chores', line); return c && [c.name, c.every]; };
  expect(chore('每月1号 交物业费')).toEqual(['交物业费', 30]);
  expect(chore('每周三 拖地')).toEqual(['拖地', 7]);
  expect(chore('周一 倒垃圾')).toEqual(['倒垃圾', 7]);
});
it('sums added up in the line are added up', () => {
  const spent = (line: string) => { const c = meant(line, desk, '2026-12-28').find((m) => m.to === 'purse')?.change as Record<string, any> | undefined; return c && [c.line.sum, c.line.note]; };
  expect(spent('今天花了 45+18+7')).toEqual([7000, '']);
  expect(spent('午饭花了 45 + 18.5')).toEqual([6350, '午饭']);
  setLocale('en');
  expect(spent('spent 4.50+3 on coffee')).toEqual([750, 'coffee']);
});
it('lunch at noon is at twelve', () => {
  setLocale('en');
  expect(take('plan', 'lunch at noon')?.blocks[0]).toMatchObject({ at: '12:00', text: 'lunch' });
});
