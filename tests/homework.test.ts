import { describe, expect, it } from 'vitest';
import { changeDesk, emptyDesk, readDesk } from '../app/shared/desk';
import { bagFor, bagIn, byDue, homeworkIn, readBag, readHomeworks, tidied, type Homework } from '../app/shared/homework';

const D = '2026-12-29';
const T = '2026-12-30';
const said = (t: string) => homeworkIn(t, D).map((h) => [h.subject ?? '', h.text, h.due, ...(h.bring ? ['bag'] : [])]);
describe('a message from school', () => {
  it('subjects, numbers and what goes in the bag', () => {
    expect(said('王老师 2026/12/29 16:20\n各位家长好！\n今天的作业：\n语文：1.背诵第3课 2、抄写生字两遍\n数学：练习册P12-13，1.5倍那题不用做\n【英语】听力15分钟；明天带词典\n收到请回复，谢谢')).toEqual([
      ['语文', '背诵第3课', T], ['语文', '抄写生字两遍', T], ['数学', '练习册P12-13，1.5倍那题不用做', T], ['英语', '听力15分钟；明天带词典', T]]);
    expect(said('语文\n①预习第4课\n②周五交作文\n体育\n明天穿运动鞋\n带跳绳')).toEqual([['语文', '预习第4课', T], ['语文', '周五交作文', '2027-01-01'], ['体育', '明天穿运动鞋', T, 'bag'], ['体育', '带跳绳', T, 'bag']]);
  });
  it('in English', () => {
    expect(said('Dear parents,\nMaths: page 12, questions 1-8\nReading - 20 minutes\nScience: 1. finish the poster 2. bring a shoebox on Friday\nThank you')).toEqual([
      ['Maths', 'page 12, questions 1-8', T], ['Reading', '20 minutes', T], ['Science', 'finish the poster', T], ['Science', 'bring a shoebox on Friday', '2027-01-01', 'bag']]);
  });
  it('with no subject at all, a line each; reading along is no bringing along', () => {
    expect(said('练字一页\n带读课文三遍')).toEqual([['', '练字一页', T], ['', '带读课文三遍', T]]);
    expect(said('\n \n')).toEqual([]);
  });
});
describe('the list', () => {
  const h = (n: number, more: Partial<Homework> = {}): Homework => ({ id: `h${n}`, text: `t${n}`, due: T, ...more });
  it('by the day it is for, subjects together, the bag last; what was missed stays until it is done', () => {
    const all = [h(1, { subject: '语文' }), h(2, { subject: '数学' }), h(3, { subject: '语文' }), h(4, { bring: true }), h(5, { due: '2026-12-25' }), h(6, { due: '2026-12-25', done: '2026-12-25' })];
    expect(byDue(all, D).map((g) => [g.due, g.work.map((x) => x.id), g.bring.map((x) => x.id)])).toEqual([['2026-12-25', ['h5'], []], [T, ['h1', 'h3', 'h2'], ['h4']]]);
  });
  it('lets go of what was for long ago, and reads back a damaged file', () => {
    expect(tidied([h(1, { due: '2026-10-01' }), h(2)], D)).toEqual([h(2)]);
    expect(readHomeworks([h(1), h(2, { due: 'x' }), { ...h(3), id: 'x' }, null])).toEqual([h(1)]);
    const { homework: _, ...old } = emptyDesk();
    expect(readDesk(old).homework).toEqual([]);
  });
  it('on the desk the same message twice is there once, and one is ticked and unticked', () => {
    const items = homeworkIn('语文：背诵第3课\n数学：P12', D);
    const one = changeDesk(emptyDesk(), { do: 'addHomework', items }, D, 5)!;
    expect(one.homework.map((x) => x.id)).toEqual(['h5', 'h6']);
    expect(changeDesk(one, { do: 'addHomework', items }, D, 9)).toBeNull();
    const done = changeDesk(one, { do: 'tickHomework', id: 'h5', done: true }, D, 9)!;
    expect(done.homework[0].done).toBe(D);
    expect(changeDesk(done, { do: 'tickHomework', id: 'h5', done: false }, D, 9)!.homework[0].done).toBeUndefined();
  });
});

describe('what goes in the bag every week', () => {
  it.each([
    ['周三 跳绳、运动服', [3], '跳绳、运动服'], ['每周一、周四带校服', [1, 4], '校服'], ['周一到周五 水杯', [1, 2, 3, 4, 5], '水杯'], ['每天 红领巾', [1, 2, 3, 4, 5], '红领巾'],
    ['Wed: PE kit', [3], 'PE kit'], ['Mondays and Thursdays library book', [1, 4], 'library book'], ['every day water bottle', [1, 2, 3, 4, 5], 'water bottle'],
  ])('%s', (line, days, text) => { expect(bagIn(line)).toEqual({ days, text }); });
  it('a line without a day, or with nothing to take, is none', () => { for (const s of ['跳绳', '周三', '', 'Wed']) expect(bagIn(s), s).toBeNull(); });
  const bag = [{ id: 'w1', text: '跳绳', days: [3] }, { id: 'w2', who: '小明', text: '校服', days: [1, 3] }];
  it('stands on its day, but not twice when it is there already', () => {
    expect(bagFor(bag, [], T)).toEqual([{ text: '跳绳', due: T, bring: true }, { who: '小明', text: '校服', due: T, bring: true }]);
    expect(bagFor(bag, [{ id: 'h1', text: '跳绳', due: T, bring: true, done: D }], T).map((h) => h.text)).toEqual(['校服']);
    expect(bagFor(bag, [], '2026-12-31')).toEqual([]);
  });
  it('nor when the school has asked for it in so many words', () => {
    const asked = (text: string, who?: string) => [{ id: 'h1', ...(who ? { who } : {}), text, due: T, bring: true as const }];
    expect(bagFor([{ id: 'w1', text: '跳绳', days: [3] }], asked('明天带跳绳'), T)).toEqual([]);
    expect(bagFor([{ id: 'w1', text: 'PE kit', days: [3] }], asked('Please bring PE kit'), T)).toEqual([]);
    expect(bagFor([{ id: 'w1', who: '小明', text: '跳绳', days: [3] }], asked('明天带跳绳', '小红'), T)).toHaveLength(1);
  });
  it('on the desk: kept, ticked for that day alone, dropped, and read back', () => {
    const one = changeDesk(emptyDesk(), { do: 'keepBag', text: '跳绳', days: [3, 3, 9] }, D, 5)!;
    expect(one.schoolBag).toEqual([{ id: 'w5', text: '跳绳', days: [3] }]);
    expect(changeDesk(one, { do: 'keepBag', text: '跳绳', days: [3] }, D, 6)).toBeNull();
    const packed = changeDesk(one, { do: 'addHomework', items: bagFor(one.schoolBag, one.homework, T), done: true }, D, 7)!;
    expect(packed.homework).toEqual([{ id: 'h7', text: '跳绳', due: T, bring: true, done: D }]);
    expect(bagFor(packed.schoolBag, packed.homework, '2027-01-06')).toHaveLength(1);
    expect(changeDesk(one, { do: 'dropBag', id: 'w5' }, D, 8)!.schoolBag).toEqual([]);
    expect(readBag([{ id: 'w1', text: 'a', days: [1] }, { id: 'w2', text: 'b', days: [] }, { id: 'x', text: 'c', days: [1] }, null])).toEqual([{ id: 'w1', text: 'a', days: [1] }]);
    const { schoolBag: _, ...old } = emptyDesk();
    expect(readDesk(old).schoolBag).toEqual([]);
  });
});
