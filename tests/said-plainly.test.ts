import { describe, expect, it } from 'vitest';
import { addToBuy, readBuying } from '../app/shared/buying';
import { amountIn, timesIn } from '../app/shared/recipes';
import { handsIn } from '../app/shared/roster';
import { questionsIn } from '../app/shared/survey';
import { eachLine } from '../app/shared/eachline';
import { changeDesk, emptyDesk } from '../app/shared/desk';
import { listedPeople } from '../app/shared/vcard';
import { balances, paidIn, readSplit, shares } from '../app/shared/split';

describe('the rota reads which days somebody means', () => {
  const off = (line: string) => handsIn(line, '2026-12-28').map((h) => [h.name, h.off.join('')]);
  it('takes the days between, and the examples on its own card', () => {
    expect(off('小李 周一到周三')).toEqual([['小李', '012']]);
    expect(off('Cat not Mon-Wed')).toEqual([['Cat', '012']]);
    expect(off('Ann Wed, Sun\nBen 1/2\nCleo weekend')).toEqual([['Ann', '26'], ['Ben', ''], ['Cleo', '56']]);
    expect(off('小王 周三、周日\n小李 1/2\n小张 周末')).toEqual([['小王', '26'], ['小李', ''], ['小张', '56']]);
  });
  it('only on some days is off on all the others', () => {
    expect(off('小王只能周三周五')).toEqual([['小王', '01356']]);
    expect(off('Ben can only do Tue and Thu')).toEqual([['Ben', '02456']]);
    expect(off('小钱 除了周三都行')).toEqual([['小钱', '2']]);
  });
});
it('money given back is between the two of them', () => {
  const who = ['小王', '小李', 'Tom', 'Amy'];
  expect(paidIn('小王还小李 50', who)).toMatchObject({ by: 0, sum: 5000, for: [1] });
  expect(paidIn('Amy paid Tom 50', who)).toMatchObject({ by: 3, sum: 5000, for: [2] });
  expect(paidIn('Tom paid 60 for lunch', who)).toMatchObject({ by: 2, for: [0, 1, 2, 3] });
  const ate = paidIn('Tom paid 100 for lunch for Tom and Amy', who)!;
  const all = readSplit({ who, paid: [ate, paidIn('Amy gave Tom 50 back', who)!] });
  expect(balances(all)).toEqual([0, 0, 0, 0]);
  // Nothing was bought with it: each still had lunch for 50.
  expect(shares(all)).toEqual([0, 0, 5000, 5000]);
});
it('an amount said twice, as a range or for the can is still one amount of one thing', () => {
  expect(['200g/7oz butter', '1 (400g) can tomatoes', '3 to 4 potatoes', 'juice of 1 lemon', 'toilet paper x2'].map(amountIn)).toEqual([
    { name: 'butter', much: '200g' }, { name: 'tomatoes', much: '1 can' }, { name: 'potatoes', much: '3 to 4' }, { name: 'lemon', much: '1' }, { name: 'toilet paper', much: '2' }]);
  expect(timesIn('Simmer for two hours, then rest for twenty minutes.').map((t) => t.minutes)).toEqual([120, 20]);
  expect(addToBuy(readBuying({}), ['toilet paper x2', 'toilet paper'], 1).list).toHaveLength(1);
});
it('bare lines under a question to pick from are what there is to pick', () => {
  expect(questionsIn('聚餐\n1. 哪天有空（多选）\n周五\n周六\n2. 忌口？').qs).toMatchObject([{ text: '哪天有空', kind: 'some', options: ['周五', '周六'] }, { text: '忌口？', kind: 'words' }]);
  expect(questionsIn('Dinner\n1. Which day? (choose one)\nFriday\nSaturday\n2. Anything you cannot eat?').qs[0]).toMatchObject({ text: 'Which day?', kind: 'one', options: ['Friday', 'Saturday'] });
});
it('people pasted with a telephone number come in, whatever stands beside it', () => {
  expect(listedPeople('小王 13800000000 1月5日\n李雷 13800000001\nAnn Lee 020 7946 0000\nTom May 6')).toEqual([
    { name: '小王', born: '01-05', note: '13800000000' }, { name: '李雷', note: '13800000001' }, { name: 'Ann Lee', note: '020 7946 0000' }, { name: 'Tom', born: '05-06' }]);
});
it('the marks of a pasted list are no part of the words', () => {
  expect(eachLine('purse', '- 咖啡 18', emptyDesk(), '2026-12-28')?.what).toBe('18.00 咖啡');
});
it.each([
  ['habits', '读书 周一三五', '读书', { on: [0, 2, 4] }], ['habits', 'Read Mon, Wed and Fri 21:00', 'Read 21:00', { on: [0, 2, 4], at: '21:00' }], ['habits', 'Sit in the sun for ten minutes', 'Sit in the sun for ten minutes', { on: [0, 1, 2, 3, 4, 5, 6] }],
  ['chores', '换牙刷 三个月', '换牙刷', { every: 90 }], ['chores', 'Windows every 2 months', 'Windows', { every: 60 }], ['things', '雨伞 在 门口', '雨伞 → 门口', {}],
  ['plan', '晚上8点 看电影 2小时', '20:00–22:00 看电影', {}], ['plan', '2pm gym 90 min', '14:00–15:30 gym', {}],
] as const)('a list pasted into %s: %s', (to, line, what, change) => {
  const got = eachLine(to, line, emptyDesk(), '2026-12-28');
  expect(got?.what).toContain(what);
  expect(got?.change).toMatchObject(change);
});
it('a slip saved with a whole essay pasted into it keeps the whole essay', () => {
  const essay = `帮我改改这篇：${'夏天的傍晚，我和外婆坐在门口。'.repeat(1200)}完`;
  const kept = changeDesk(emptyDesk(), { do: 'saveSlip', name: '作文', slip: { want: essay } }, '2026-12-28', 1798412400000);
  expect(kept?.slips[0].want).toBe(essay);
});
