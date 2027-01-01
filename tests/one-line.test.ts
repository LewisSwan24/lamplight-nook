import { afterAll, describe, expect, it } from 'vitest';
import { answersTo, unitSaid } from '../app/shared/answers';
import { changeDesk, emptyDesk, type Desk, type DeskChange } from '../app/shared/desk';
import { setLocale, strings } from '../app/shared/i18n';
import { meant, whenSaid } from '../app/shared/oneline';

/** What is written into the one box, and the page it is offered for first. Nothing: it stays a note. */
import { strokes } from '../app/shared/slashday';
strokes.first = undefined;
const T = '2026-12-28';
const deskOf = (zh: boolean): Desk => {
  const has: DeskChange[] = [
    { do: 'keepPerson', name: zh ? '妈妈' : 'Mum', born: '03-04', every: 7, note: '' }, { do: 'keepPerson', name: zh ? '小王' : 'Tom', every: 0, note: '' },
    { do: 'addGauge', name: zh ? '体重' : 'Weight', unit: 'kg', mark: { day: '2026-12-20', v: 60 } }, { do: 'keepDue', due: { text: zh ? '房租' : 'Rent', day: '2027-01-01', every: 'month', sum: 120000, before: 3 } },
  ];
  return has.reduce((d, c, i) => changeDesk(d, c, T, 1798412400000 + i * 1000)!, emptyDesk());
};
const first = (line: string, desk: Desk) => { const [m] = meant(line, desk, T); return m ? `${m.to}: ${m.what}` : ''; };
afterAll(() => setLocale('zh-CN'));

describe('one line goes where it belongs', () => {
  it.each([
    ['午饭 35', 'purse: 35.00 午饭'],
    ['2杯奶茶 36', 'purse: 36.00 2杯奶茶'],
    ['昨天的晚饭 80', 'purse: 80.00 晚饭 (12-27)'],
    ['手机充值50', 'purse: 50.00 手机充值'],
    ['退货退了 89', 'purse: +89.00 退货'],
    ['工资到账 12000', 'purse: +12000.00 工资'],
    ['理发 40', 'purse: 40.00 理发'], ['星巴克 35', 'purse: 35.00 星巴克'], ['健身 30', ''],
    ['把相机放在抽屉里', 'things: 相机 → 抽屉里'], ['又喝了一杯水', 'water: 1/6'], ['卖了旧手机 800', 'purse: +800.00 卖了旧手机'], ['妈妈给我 500', 'purse: +500.00 妈妈给我'],
    ['今天天气真好', ''], ['健身房密码 5566', ''], ['水电表读数 4521', ''], ['鞋 42', ''], ['鞋 420', 'purse: 420.00 鞋'], ['宽带 100', 'purse: 100.00 宽带'], ['买房还是租房', ''], ['把心放在肚子里', ''], ['天天背单词', 'habits: 背单词'],
    ['旅行预算 5000', ''],
    ['小王付了 60', ''],
    ['退了 3 件衣服', ''],
    ['视频会员 15 每个月', 'bills: 视频会员 15 12-28'],
    ['每个月1号交房租', 'bills: 房租'],
    ['每月存 500', 'chores: 存 500，隔 30 天一次'],
    ['隔周倒垃圾', 'chores: 倒垃圾，隔 14 天一次'],
    ['房租交了', 'paid: 房租 1200.00'],
    ['体重 60.5公斤', 'gauge: 体重 60.5 kg'],
    ['护照放在行李箱', 'things: 护照 → 行李箱'],
    ['给妈妈打了电话', 'person: 妈妈'],
    ['5分钟后提醒我', 'timers: 5′'],
    ['下午三点到五点图书馆', 'plan: 图书馆 15:00–17:00'],
    ['买牛奶、鸡蛋和面包', 'buying: 牛奶、鸡蛋和面包'],
    ['密码是 1234', ''],
  ])('%s', (line, to) => { setLocale('zh-CN'); expect(first(line, deskOf(true))).toBe(to); });
  it.each([
    ['lunch 12', 'purse: 12.00 lunch'],
    ['2 coffees 9', 'purse: 9.00 2 coffees'],
    ['taxi 23 last Friday', 'purse: 23.00 taxi (12-25)'],
    ['refund 20 from Amazon', 'purse: +20.00 refund Amazon'],
    ['haircut 40', 'purse: 40.00 haircut'], ['beer 8', 'purse: 8.00 beer'], ['gym 45', ''],
    ['wake up at 7 every day', 'habits: wake up 07:00'], ['bed at 11 every night', 'habits: bed 23:00'], ['pills every night at 12', 'habits: pills 23:59'], ['stretch every morning at 6', 'habits: stretch 06:00'],
    ['laundry detergent is finished', 'buying: laundry detergent'], ['sold the old phone 200', 'purse: +200.00 sold the old phone'], ['mum gave me 500', 'purse: +500.00 mum gave me'],
    ['gym code 5566', ''], ['gym plan week 2', ''], ['Netflix episode 4', ''], ['cinema tickets 32', 'purse: 32.00 cinema tickets'], ['shoes 42', ''], ['sofa width 210', ''], ['he is in Shanghai', ''], ['the shop is on the corner', ''], ['don’t wait for me for dinner', ''],
    ['trip budget 5000', ''],
    ['Tom paid 60 for lunch', ''],
    ['Netflix 15.99 every month', 'bills: Netflix 15.99 12-28'],
    ['trash every two weeks', 'chores: trash, every 14 days'],
    ['electricity bill 120 due 5 Jan', 'billOnce: electricity bill 120 01-05'],
    ['rent paid', 'paid: Rent 1200.00'],
    ['paid the rent', 'paid: Rent 1200.00'],
    ['save 500 by June for Japan', 'aims: Japan 500 (06-01)'],
    ['weight 133 lb', 'gauge: Weight 60.3 kg'],
    ['passport is in the suitcase', 'things: passport → in the suitcase'],
    ['called mum', 'person: Mum'],
    ['buy milk, eggs and bread', 'buying: milk, eggs and bread'],
    ['gym every Tuesday and Thursday 6-7pm', 'weekly: gym 18:00–19:00'],
    ['room 204', ''],
    ['version 2.1 released', ''],
  ])('%s', (line, to) => { setLocale('en'); expect(first(line, deskOf(false))).toBe(to); });
});
describe('a note has the day it speaks of', () => {
  const at = (line: string) => { const w = whenSaid(line, new Date('2026-12-28T10:00:00'), strings.ui.mini.dayWords); return `${w.due ?? '-'} ${w.at ?? ''}`.trim(); };
  it.each([['明天晚上12点交作业', '2026-12-29 23:59'], ['下周一到周三出差', '2027-01-04'], ['周日之前把书还了', '2027-01-03'], ['半夜两点抢票', '2026-12-29 02:00'], ['半夜1点看球', '2026-12-29 01:00'], ['超市 9 点关门', '-'], ['座位 12 排 5 号', '-'], ['电池 5 号', '-'], ['周报写到第 4 点', '-'], ['晚上12点半睡', '2026-12-29 00:30'], ['明天3:30接孩子', '2026-12-29 15:30'], ['明早3:30赶飞机', '2026-12-29 03:30'], ['明天差一刻八点出门', '2026-12-29 07:45'], ['半个月后复查', '2027-01-12'], ['1/15考试', '2027-01-15'], ['1/2杯牛奶', '-'], ['十天内交', '2027-01-07'], ['除夕回家', '2027-02-05']])('%s', (line, day) => { setLocale('zh-CN'); expect(at(line)).toBe(day); });
  it.each([['dentist tomorrow at 3', '2026-12-29 15:00'], ['day after tomorrow lunch', '2026-12-30'], ['report by end of next month', '2027-01-31'], ['rent on the 5th of next month', '2027-01-05'], ['party Friday week', '2027-01-08'], ['15th of January exam', '2027-01-15'], ['reply within 10 days', '2027-01-07'], ['tomorrow at 6 in the morning flight', '2026-12-29 06:00'], ['tomorrow morning at 6 run', '2026-12-29 06:00'], ['party tomorrow night at 8', '2026-12-29 20:00'], ['dinner tomorrow at 7:30', '2026-12-29 19:30'], ['breakfast tomorrow at 6', '2026-12-29 06:00'], ['class tomorrow 2-4pm', '2026-12-29 14:00'], ['class tomorrow 11-1pm', '2026-12-29 11:00'], ['essay due 15/1', '2027-01-15'], ['essay due 1/15', '2027-01-15'], ['essay due 5/1', '-'], ['midnight submit form', '2026-12-28 23:59']])('%s', (line, day) => { setLocale('en'); expect(at(line)).toBe(day); });
});
describe('what is asked in one line', () => {
  const answer = (line: string, zh: boolean) => {
    const desk = [{ do: 'keepThing', thing: { name: zh ? '雨伞' : 'umbrella', place: '', to: zh ? '小王' : 'Tom' } }, { do: 'keepThing', thing: { name: zh ? '护照' : 'passport', place: zh ? '书柜' : 'top drawer' } },
      { do: 'keepLine', line: { day: '2026-12-27', sum: 3500, kind: 'eatout', note: zh ? '午饭' : 'lunch' } }].reduce((d, c, i) => changeDesk(d, c as DeskChange, T, 1798412500000 + i * 1000)!, deskOf(zh));
    return answersTo(line, desk, new Date('2026-12-28T10:00:00'), T, unitSaid)[0]?.copy ?? '';
  };
  it.each([['护照在哪', '书柜'], ['15%的240', '36'], ['一英里多少公里', '1.6093'], ['5英尺10英寸是多少厘米', '177.8'], ['雨伞在谁那', '小王'], ['谁借了我的伞', '雨伞 → 小王'], ['昨天午饭多少钱', '35.00'], ['这个月还剩多少钱', ''], ['体重多少', '60 kg'], ['一公里等于多少米', '1000'], ['180斤是多少公斤', '90']])('%s', (line, to) => { setLocale('zh-CN'); expect(answer(line, true)).toBe(to); });
  it.each([['where’s my passport', 'top drawer'], ['100 days from now', '2027-04-07'], ['3 weeks from today', '2027-01-18'], ['30 days after Jan 5', '2027-02-04'], ['5 ft 10 in cm', '177.8'], ['miles in 10 km', '6.2137'], ['how many days left this year', '3'], ['who has my umbrella', 'umbrella → Tom'], ['how much was lunch yesterday', '35.00'], ['how much was the thing yesterday', ''], ['how much do I weigh', '60 kg'], ['convert 3 cups to ml', '720'], ['how many cm in 6 feet', '182.88'], ['70f in c', '21.111']])('%s', (line, to) => { setLocale('en'); expect(answer(line, false)).toBe(to); });
});
