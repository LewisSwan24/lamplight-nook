import { expect, it } from 'vitest';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { schoolFor, schoolTick } from '../app/shared/schoolday';

const D = '2026-12-29';
const add = (desk: Desk, ...cs: DeskChange[]): Desk => cs.reduce((d, c, i) => changeDesk(d, c, D, 100 + i)!, desk);
const desk = add(emptyDesk(), { do: 'keepBag', text: '水杯', who: '小明', days: [3] }, { do: 'keepBag', text: '画笔', days: [4] },
  { do: 'addHomework', items: [{ who: '小明', subject: '语文', text: '背诵第3课', due: '2026-12-30' }, { subject: '数学', text: '补交', due: '2026-12-28' }, { text: '明天带跳绳', due: '2026-12-30', bring: true }] });
const names = (d: Desk) => schoolFor(d, D).map((g) => [g.title, ...g.list.map((x) => `${x.done ? '✓' : ''}${x.name}`)]);

it('the phone has the homework by the day it is for, and then the bag, with the child named', () => {
  expect(names(desk)).toEqual([['12月28日星期一的，还没做', '数学 补交'], ['明天要交的', '小明 语文 背诵第3课'], ['明天要放进书包的', '跳绳', '小明 水杯']]);
  expect(schoolFor(emptyDesk(), D)).toEqual([]);
});
it('ticked there it is ticked here, what is taken every week too, and can be unticked again', () => {
  const id = (d: Desk, name: string) => schoolFor(d, D).flatMap((g) => g.list).find((x) => x.name === name)!.id;
  const tick = (d: Desk, name: string, done: boolean) => changeDesk(d, schoolTick(d, id(d, name), done, D)!, D, 900)!;
  const all = tick(tick(desk, '小明 语文 背诵第3课', true), '小明 水杯', true);
  expect(names(all).slice(1)).toEqual([['明天要交的', '✓小明 语文 背诵第3课'], ['明天要放进书包的', '跳绳', '✓小明 水杯']]);
  expect(all.homework.filter((h) => h.text === '水杯')).toHaveLength(1);
  expect(names(tick(all, '小明 水杯', false))[2]).toEqual(['明天要放进书包的', '跳绳', '小明 水杯']);
  // Two of the same telephone, one tap after the other: the second finds it ticked and changes nothing.
  const twice = schoolTick(all, id(desk, '小明 水杯'), true, D);
  expect(twice).toBeNull();
  expect(schoolTick(desk, 'h999', true, D)).toBeNull();
});
