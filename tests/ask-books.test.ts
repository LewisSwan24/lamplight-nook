import { describe, expect, it } from 'vitest';
import { answersTo, answerSaid } from '../app/shared/answers';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { setLocale } from '../app/shared/i18n';
import { forAfar } from '../app/shared/onday';

const D = '2026-12-29';
const build = (...cs: DeskChange[]): Desk => cs.reduce((d, c, i) => changeDesk(d, c, D, 100 + i) ?? (() => { throw new Error(JSON.stringify(c)); })(), emptyDesk());
const ask = (line: string, desk: Desk, h = 12) => { setLocale(/[\u4e00-\u9fff]/.test(line) ? 'zh-CN' : 'en'); const a = answersTo(line, desk, new Date(2026, 11, 29, h), D, () => '')[0]; return a ? `${a.of}: ${answerSaid(a)}` : ''; };

describe('asked of the new books', () => {
  const pills = build({ do: 'keepPill', pill: { name: '降压药', who: '妈妈', at: ['08:00', '20:00'], each: 1, left: 9, taken: [] } });
  const ticked = changeDesk(pills, { do: 'takePill', id: pills.pills[0].id, at: '08:00', when: '08:12' }, D, 200)!;
  it('whether the medicine was taken, never more than the tick says', () => {
    expect(ask('妈妈吃药了吗？', pills)).toMatch(/^pillNot: .*妈妈 降压药.*08:00/);
    expect(ask('降压药吃了没', ticked)).toMatch(/^pillTakenNext: .*08:12.*20:00/);
    expect(ask('降压药吃了没', ticked, 21)).toMatch(/^pillNot: .*20:00/);
    expect(ask('降压药吃了没', pills, 6)).toMatch(/^pillNext: .*08:00/);
    expect(ask('降压药还够几天', pills)).toMatch(/^pillLeft: .*4/);
    expect(ask('降压药吃了没', forAfar(pills))).not.toMatch(/^pill/);
  });
  it('what is left, who owes and who ordered what', () => {
    const desk = build({ do: 'keepStock', stock: { name: '曲奇', n: 4, unit: '盒', moves: [] } }, { do: 'keepBooking', booking: { who: '王姐', what: '蛋糕 1 个', day: '2026-12-31', at: '15:00', sum: 28800, paid: 10000 } },
      { do: 'keepReceipt', receipt: { no: '1', day: D, to: '陈老师', lines: [{ what: 'x', n: 1, each: 9600 }], paid: 0 } });
    expect(ask('曲奇还剩多少', desk)).toMatch(/^stockLeft: .*4 盒/);
    expect(ask('王姐还差多少', desk)).toMatch(/^owes: .*188\.00/);
    expect(ask('谁还没付清', desk)).toMatch(/^owesAll: .*陈老师 96\.00/);
    expect(ask('王姐订了什么', desk)).toMatch(/^ordered: .*蛋糕 1 个/);
  });
  it('when the doctor is next, and the homework of a day', () => {
    const desk = build({ do: 'keepVisit', visit: { who: '妈妈', day: D, where: '市一院', next: { day: '2027-01-12', at: '09:30' } } }, { do: 'keepBag', text: '跳绳', days: [3] }, { do: 'addHomework', items: [{ subject: '语文', text: '背诵第3课', due: '2026-12-30' }] });
    expect(ask('妈妈下次哪天看病', desk)).toMatch(/^visitNext: .*1月12日.*09:30/);
    expect(ask('明天有什么作业', desk)).toMatch(/^homework: .*语文 背诵第3课/);
    expect(ask('明天要带什么', desk)).toMatch(/^toBring: .*跳绳/);
    expect(ask('what homework is there for tomorrow', { ...desk, homework: [] })).toMatch(/^noHomework/);
    expect(ask('明天要带什么', emptyDesk())).not.toMatch(/Bring/);
  });
  it('and what is only told is not taken for a question', () => {
    const desk = build({ do: 'keepPill', pill: { name: 'Aspirin', who: 'Mum', at: ['08:00'], each: 1, taken: [] } }, { do: 'keepStock', stock: { name: '曲奇', n: 4, unit: '盒', moves: [] } }, { do: 'keepBooking', booking: { who: '王姐', what: '蛋糕 1 个', day: '2026-12-31' } });
    for (const said of ['Mum took Aspirin', 'I have taken Aspirin', '曲奇剩 3 盒', '王姐订了 2 个蛋糕', '王姐还欠 20']) expect(ask(said, desk), said).not.toMatch(/^(?:pill|stock|ordered|owes)/);
    expect(ask('has mum taken her medicine?', desk)).toMatch(/^pillNot/);
    expect(ask('did Mum take Aspirin', desk)).toMatch(/^pillNot/);
  });
});
