import { describe, expect, it } from 'vitest';
import { answersTo, answerSaid } from '../app/shared/answers';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { setLocale } from '../app/shared/i18n';
import { readFileSync } from 'node:fs';
import { FOR_PHONES } from '../app/shared/answers';
import { meant, surely } from '../app/shared/oneline';
import { forLines } from '../app/shared/onday';

// As a person writes who has never seen the shop (D34): vaguely, with a slip of the finger, two things at once, two people with the same medicine.
const D = '2026-12-30';
const NOW = new Date(2026, 11, 30, 20, 5);
const pill = (name: string, who: string, at: string[], morning = false): DeskChange => ({ do: 'keepPill', pill: { name, who, at, each: 1, left: 20, taken: morning ? [{ day: D, at: '08:00', when: '08:10' }] : [] } });
const booking = (who: string, what: string, day: string, sum?: number, paid?: number): DeskChange => ({ do: 'keepBooking', booking: { who, what, day, sum, paid } });
const build = (...cs: DeskChange[]): Desk => cs.reduce((d, c, i) => changeDesk(d, c, D, 100 + i) ?? (() => { throw new Error(JSON.stringify(c)); })(), emptyDesk());
const zh = build(pill('降压药', '妈妈', ['08:00', '20:00'], true), pill('降压药', '爸爸', ['08:00', '20:00']), pill('维生素', '', ['08:00']), pill('维生素D', '小明', ['19:00']), pill('钙片', '妈妈', ['20:00']),
  { do: 'keepStock', stock: { name: '曲奇', n: 10, unit: '盒', moves: [] } }, { do: 'keepStock', stock: { name: '曲奇盒', n: 40, unit: '个', moves: [] } }, { do: 'keepStock', stock: { name: '面粉', n: 5, unit: '袋', moves: [] } },
  booking('王姐', '蛋糕 1 个', '2026-12-31', 28800, 10000), booking('王姐', '曲奇 2 盒', '2027-01-02', 6000), booking('小王', '面包', '2026-12-31'), booking('王小明', '花束', '2026-12-31'),
  { do: 'keepReceipt', receipt: { no: '1', day: D, to: '陈老师', lines: [{ what: '海报', n: 1, each: 9600 }], paid: 0 } },
  { do: 'keepBag', text: '水杯', who: '小明', days: [4] }, { do: 'keepBag', text: '跳绳', who: '小红', days: [4] },
  { do: 'addHomework', items: [{ who: '小明', subject: '语文', text: '背诵第3课', due: '2026-12-31' }, { who: '小红', subject: '数学', text: 'P12', due: '2026-12-31' }] },
  { do: 'keepVisit', visit: { who: '妈妈', day: '2026-12-01', where: '市一院', next: { day: '2027-01-12' } } }, { do: 'keepVisit', visit: { who: '爸爸', day: '2026-12-01', where: '中医院', next: { day: '2027-01-05' } } });
const en = build(pill('Aspirin', 'Mum', ['08:00', '20:00'], true), pill('Aspirin', 'Dad', ['08:00', '20:00']), pill('Vitamin D', '', ['08:00']), { do: 'keepStock', stock: { name: 'cookies', n: 10, unit: '', moves: [] } }, booking('Mrs Lee', '1 cake', '2026-12-31', 8000, 2000), booking('Tom', '2 pies', '2026-12-31'));
const desk = (line: string) => { const l = /[\u4e00-\u9fff]/.test(line); setLocale(l ? 'zh-CN' : 'en'); return l ? zh : en; };
const told = (line: string) => meant(line, desk(line), D, NOW).map((m) => `${m.ask ? '?' : ''}${m.to} ${m.what}`);
const asked = (line: string) => { const a = answersTo(line, desk(line), NOW, D, () => '')[0]; return a ? `${a.of}: ${answerSaid(a)}` : ''; };
const BOOKS = /^\??(?:pill|stock|came|settled|booking|homework|bag|work|each|purse)/;

describe('told loosely', () => {
  it.each([
    ['妈妈吃药了', ['?pill 妈妈 降压药 20:00 + 妈妈 钙片 20:00', '?pill 妈妈 降压药 20:00', '?pill 妈妈 钙片 20:00']],
    ['我吃药了', ['pill 维生素 08:00']],
    ['吃了降压药', ['?pill 妈妈 降压药 20:00', '?pill 爸爸 降压药 20:00']],
    ['妈吃了降压药', ['?pill 妈妈 降压药 20:00']],
    ['妈妈和爸爸都吃了降压药', ['pill 爸爸 降压药 20:00 + 妈妈 降压药 20:00']],
    ['妈妈吃了降压药，曲奇卖了2盒', ['each 妈妈 降压药 20:00 + 曲奇 \u22122 盒']],
    ['妈妈钙片吃完了', ['?pill 妈妈 钙片 20:00', '?buying 钙片']],
    ['曲奇卖了 2 盒，面粉用了 1 袋', ['stock 曲奇 \u22122 盒 + 面粉 \u22121 袋']],
    ['王姐取走了', ['?came 王姐 蛋糕 1 个 12-31 188.00', '?came 王姐 曲奇 2 盒 01-02 60.00']],
    ['王姐取走了一个蛋糕', ['came 王姐 蛋糕 1 个 188.00']], ['王姐的蛋糕取走了，付清了', ['came 王姐 蛋糕 1 个 188.00']],
    ['小王和王小明取走了', ['came 小王 面包 + 王小明 花束']],
    ['陈老师付清了', ['settled 陈老师 96.00']],
    ['语文作业 背诵第4课', ['?homework 小明 语文 背诵第4课', '?homework 小红 语文 背诵第4课']],
    ['小红明天带跳绳', ['bag 小红 跳绳']],
    ['数学作业做完了', ['homeworkDone 小红 数学 P12']],
    ['作业写完了', ['?homeworkDone 小明 语文 背诵第3课', '?homeworkDone 小红 数学 P12']],
    ['小刚数学作业 P5', ['?homework 小刚 数学 P5']],
    ['mum took her medicine', ['pill Mum Aspirin 20:00']], ["I've taken my vitamin d", ['pill Vitamin D 08:00']], ['took aspirin', ['?pill Mum Aspirin 20:00', '?pill Dad Aspirin 20:00']],
    ['Mrs Lee picked up her order', ['came Mrs Lee 1 cake 60.00']],
  ])('%s', (line, want) => { expect(told(line).sort()).toEqual([...want].sort()); });
  it.each(['妈妈没吃降压药', '妈妈忘了吃降压药', '妈妈昨天吃了降压药', '妈妈吃了降压药又吐了', '妈妈吃了爸爸的降压药', '小红吃了维生素D', '奶奶吃了降压药', '妈妈吃了感冒药', '妈妈吃了降压要', '妈妈吃了三次药', '妈妈中午的药吃了',
    '王姐没取走', '王姐明天取走', '李姐取走了', '小明作业没做完', '小明作业快做完了', '语文作业做完了一半', '英语作业做完了', '开工大吉', '饼干卖了 2 盒，面粉用了 1 袋', '曲奇卖了 100 盒',
    "mum hasn't taken aspirin", 'granny took aspirin', "mum took dad's aspirin", "Mrs Lee hasn't picked up", 'Mrs Leeson picked up', 'Mrs Lee collected the kids'])('nothing is written down for: %s', (line) => { expect(told(line).filter((x) => BOOKS.test(x))).toEqual([]); });
  it('with money in it, it is money', () => { expect(told('曲奇卖了 2 盒，60 元')[0]).toMatch(/^purse 60\.00/); });
  it('a choice is never made for the person, where there is room for one offer only', () => {
    expect(surely(meant('吃了降压药', zh, D, NOW))).toBeUndefined();
    expect(surely(meant('爸爸吃了降压药', zh, D, NOW))?.what).toBe('爸爸 降压药 20:00');
  });
  it('two things told at once are both written down, or neither', () => {
    const m = meant('妈妈吃了降压药，曲奇卖了2盒', zh, D, NOW)[0];
    const after = changeDesk(zh, m.change, D, 999)!;
    expect([after.pills[0].taken.length, after.stock[0].n]).toEqual([2, 8]);
    expect(changeDesk(zh, { do: 'each', all: [{ do: 'moveStock', id: zh.stock[0].id, by: -1 }, { do: 'dropSlip', name: 'x' } as never, { do: 'takePill', id: 'q9', at: '08:00', when: '08:00' }] }, D, 1)).toBeNull();
  });
  it('several at once are only ever what a line can come to: nothing that needs a guard of its own goes in with them', () => {
    const inside = (c: unknown) => changeDesk(zh, { do: 'each', all: [c as DeskChange] }, D, 1);
    expect(inside({ do: 'keepManuscript', manuscript: { name: 'x', file: 'C:/x.txt', chapters: [] } })).toBeNull();
    expect(inside({ do: 'dropStock', id: zh.stock[0].id })).toBeNull();
    expect(inside({ do: 'each', all: [] })).toBeNull();
    expect(inside({ do: 'moveStock', id: zh.stock[0].id, by: -1 })!.stock[0].n).toBe(9);
  });
  it('a phone is told nothing of who ordered, who owes and for whom the clock runs', () => {
    setLocale('zh-CN');
    const busy = changeDesk(zh, { do: 'beginWork', who: '张总' }, D, 5)!;
    for (const line of ['陈老师付清了', '小王取走了', '王姐取走了蛋糕', '王姐付清了', '收工', '爸爸吃了降压药', '小王取走了，曲奇卖了2盒']) expect(JSON.stringify(meant(line, forLines(busy), D, NOW)), line).not.toMatch(/96|面包|蛋糕|188|张总|降压药 /);
    expect(meant('数学作业做完了', forLines(busy, true), D, NOW)[0].to).toBe('homeworkDone');
    // The homework only where that phone was let see it.
    expect(JSON.stringify([meant('数学作业做完了', forLines(busy), D, NOW), meant('语文作业 背诵第4课', forLines(busy), D, NOW), answersTo('明天有什么作业', forLines(busy), NOW, D, () => '')])).not.toMatch(/小红|小明|P12|背诵第3课/);
    const main = readFileSync('app/main/index.ts', 'utf8');
    expect(main.match(/surely\(meant\([^;]*?forLines\(memory\.desk\(\), school\)/g)).toHaveLength(2);
    expect(['toBring', 'homework'].every((x) => FOR_PHONES.includes(x as never)) && !['owes', 'owesAll', 'ordered', 'orderedAll', 'pillNot', 'stockLeft'].some((x) => FOR_PHONES.includes(x as never))).toBe(true);
  });
  it('a dose that is still hours away is not ticked by saying it twice', () => {
    const noon = new Date(2026, 11, 30, 10, 0);
    expect(meant('妈妈吃了降压药', zh, D, noon).filter((m) => m.to === 'pill')).toEqual([]);
  });
});

describe('asked loosely', () => {
  it.each([
    ['吃药了吗', /^pillsNot: .*爸爸 降压药 08:00\/20:00，维生素 08:00，小明 维生素D 19:00/],
    ['药吃了吗妈妈', /^pillsNot: .*妈妈 降压药 20:00，妈妈 钙片 20:00$/], ['妈妈有没有吃药', /^pillsNot: .*妈妈 降压药 20:00，妈妈 钙片 20:00$/],
    ['谁还没吃药', /^pillsNot: .*爸爸 降压药/], ['妈妈和爸爸吃药了吗', /^pillsNot: .*爸爸 降压药 08:00\/20:00，妈妈 降压药 20:00/],
    ['妈妈早上的药吃了吗', /^pillTaken: 妈妈 降压药.*08:10/], ['妈妈昨天吃药了吗', /^pillsNot: .*昨天 08:00\/20:00/],
    ['奶奶吃药了吗', /^pillUnknown: .*奶奶/], ['小红吃药了吗', /^pillUnknown: .*小红/], ['妈妈吃感冒药了吗', /^pillUnknown: .*感冒/], ['did Tom take his medicine', /^pillUnknown: .*Tom/], ['who has not taken aspirin', /^pillsNot: .*Dad Aspirin/], ["who hasn't taken aspirin yet", /^pillsNot: .*Dad Aspirin/],
    ['降压药还能吃几天', /^pillsLeft: .*妈妈 降压药 10 天，爸爸 降压药 10 天/],
    ['王姐什么时候来取', /^orderedAll: .*蛋糕 1 个 \(12-31\)，曲奇 2 盒 \(01-02\)/],
    ['小明明天要带什么', /^toBring: [^跳]*水杯$/], ['明天要带什么', /^toBring: .*小明 水杯，小红 跳绳/], ['周五要带什么', /^noBring: 2027年1月1日/],
    ['小明有什么作业', /^homework: .*语文 背诵第3课$/], ['小明数学作业是什么', /^homeworkNone: .*小明 数学/],
    ['爸爸下次什么时候复诊', /^visitNext: 爸爸/], ['曲奇还有吗', /^stockLeft: .*10 盒/], ['家里还有多少曲奇', /^stockLeft: .*10 盒/],
  ])('%s', (line, want) => { expect(asked(line)).toMatch(want); });
  it.each(['妈妈前天吃药了吗', '妈妈明天吃药了吗', '曲奇今天卖了多少', '曲奇和面粉还剩多少', '小刚明天要带什么', '李姐还差多少', '王姐付了多少', '奶奶下次哪天看病', '妈妈上次看病是哪天', '我下次哪天看病', 'how much are the cookies', 'what does Ann need to bring tomorrow'])('no answer about something else for: %s', (line) => {
    expect(asked(line)).not.toMatch(/^(?:pill|stock|owes|ordered|toBring|noBring|homework|noHomework|visit)/);
  });
  it('between two doses it says which one was ticked and when the next is', () => {
    const at = (h: number, m: number) => { setLocale('zh-CN'); return answersTo('妈妈降压药吃了吗', zh, new Date(2026, 11, 30, h, m), D, () => '')[0]; };
    expect(at(19, 50)).toMatchObject({ of: 'pillTakenNext', with: { time: '08:10', next: '20:00' } });
  });
  it('a receipt written out from a booking is the same money, asked for and paid', () => {
    setLocale('zh-CN');
    const both = build(booking('李姐', '蛋糕 1 个', '2026-12-31', 8800, 1000), { do: 'keepReceipt', receipt: { no: '1', day: D, to: '李姐', lines: [{ what: '蛋糕', n: 1, each: 8800 }], paid: 1000 } });
    expect(answersTo('李姐还差多少', both, NOW, D, () => '')[0].with.n).toBe('78.00');
    const m = meant('李姐付清了', both, D, NOW);
    expect(m).toHaveLength(1);
    const after = changeDesk(both, m[0].change, D, 999)!;
    expect([after.purse.map((l) => l.sum), after.bookings[0].paid, after.receipts.list[0].paid]).toEqual([[7800], 8800, 8800]);
  });
});
