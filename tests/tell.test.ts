import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from '../app/shared/i18n';
import { tellAsking, tellBooking, tellHomework, tellOwing, tellSupplier, tellVisit } from '../app/shared/tell';

const D = '2026-12-29';
const cake = { id: 'b1', who: '王姐', what: '生日蛋糕 1 个', day: '2026-12-31', at: '15:00', sum: 28800, paid: 10000, note: '13812345678' };
const bill = { id: 'r1', no: '20261203-01', day: '2026-12-03', to: '王姐', lines: [{ what: '蛋糕', n: 1, each: 8000 }], paid: 0 };

describe('a message to send', () => {
  afterEach(() => setLocale('zh-CN'));
  it('before the day says when to come and what is left to pay, and never the note', () => {
    setLocale('zh-CN');
    const said = tellBooking(cake, D);
    expect(said).toContain('王姐您好');
    expect(said).toContain('生日蛋糕 1 个');
    expect(said).toMatch(/12月31日.*15:00/);
    expect(said).toContain('188.00');
    expect(said).not.toContain('13812345678');
  });
  it('from the day on says it is ready; paid in full or without a price it asks for nothing', () => {
    setLocale('en');
    expect(tellBooking({ ...cake, day: D }, D)).toMatch(/ready/);
    expect(tellBooking({ ...cake, paid: 28800 }, D)).not.toMatch(/288|0\.00/);
    expect(tellBooking({ id: 'b2', who: 'Tom', what: '3 pies', day: D }, D)).toBe('Hello Tom, your order is ready to pick up: 3 pies.');
  });
  it('to who still owes names the bill and what is left, signed when the shop has a name', () => {
    setLocale('zh-CN');
    const said = tellOwing(bill, { name: '小麦烘焙', tel: '', note: '' });
    expect(said).toContain('20261203-01');
    expect(said).toContain('80.00');
    expect(said.endsWith('\n小麦烘焙')).toBe(true);
    expect(tellOwing({ ...bill, to: '' }, { name: '', tel: '', note: '' })).toMatch(/^您好，.*[^\n]$/);
  });
  it('to a firm that has not answered names the post and the day, and nothing written down for oneself', () => {
    setLocale('en');
    const a = { id: 'j1', where: 'Riverside Books', post: 'Assistant', day: '2026-12-01', stage: 'sent' as const, steps: [], note: 'pays badly' };
    expect(tellAsking(a)).toMatch(/Assistant.*Dec 1/);
    expect(tellAsking(a)).not.toMatch(/badly/);
    expect(tellAsking({ ...a, post: '' })).not.toMatch(/post of/);
  });
  it('to whoever brings the goods asks for enough, in whole packs', () => {
    setLocale('zh-CN');
    expect(tellSupplier([{ id: 'k1', name: '包装盒', n: 4, unit: '个', least: 10, pack: 12, moves: [] }, { id: 'k2', name: '蜡烛', n: 0, unit: '', least: 5, moves: [] }])).toBe('您好，麻烦送：包装盒 24 个、蜡烛 10。谢谢。');
  });
  it('to the other one at home says what is still to do and what goes in the bag', () => {
    setLocale('zh-CN');
    const said = tellHomework('明天要交的', [{ id: 'h1', subject: '语文', text: '背诵第3课', due: D }, { id: 'h2', subject: '数学', text: '练习册', due: D, done: D }, { id: 'h3', text: '明天带跳绳', due: D, bring: true }]);
    // What stands above it in the message was about something else.
    setLocale('en');
    expect(tellHomework('For tomorrow', [{ id: 'h1', subject: 'Reading', text: 'Bring a shoebox tomorrow', due: D, bring: true }])).toBe('For tomorrow\nIn the bag: a shoebox');
    expect(said.split('\n')).toEqual(['明天要交的', '语文 背诵第3课', '数学 练习册（做完了）', '放进书包：跳绳']);
  });
  it('to the family after a visit: where, what was said, when again and what to take', () => {
    setLocale('zh-CN');
    const said = tellVisit({ id: 'v1', who: '妈妈', day: D, where: '市一院', why: '血压', said: '药照旧\n少吃盐', next: { day: '2027-01-12', at: '09:30', bring: '病历' } });
    expect(said).toMatch(/^妈妈.*12月29日.*市一院.*血压/);
    expect(said).toContain('药照旧\n少吃盐');
    expect(said).toMatch(/1月12日.*09:30/);
    expect(said).toContain('病历');
    expect(tellVisit({ id: 'v2', day: D, where: '市一院' })).not.toMatch(/undefined|\n/);
  });
});
