import { aimNow } from './aims';
import type { Answer } from './answers';
import { nextOf } from './counts';
import { fixedOn } from './weekly';
import type { Desk } from './desk';
import { money } from './echo';
import { strings } from './i18n';
import { spokenOf } from './asklists';
import { mealsOn } from './meals';
import { onDay } from './onday';
import { daysSaid, writtenDay } from './saiddays';
import { lunarIn, lunarOf, nextLunar, dayName, monthName } from './lunar';
import { partSaid, takenAt } from './gaugeparts';

/** What the user wrote down, asked for again in a line (plan-2.1.md K497): "体重多少", "上次换床单是什么时候", "when is the dentist". Pure. */
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const add = (day: string, n: number) => new Date(at(day) + n * DAY_MS).toISOString().slice(0, 10);
const between = (a: string, b: string) => Math.round((at(b) - at(a)) / DAY_MS);
const plain = (n: number) => String(Math.round(n * 100) / 100);

const WHEN = /什么时候|几点|几号|哪天|哪一天|星期几|周几|几天|多久|\bwhen(?:'s| is| are| was| do| did)?\b|\bwhat (?:time|day)\b|\bhow (?:long|many days)\b/i;
const LAST = /上次|上一次|最后一次|多久没|几天没|\blast\b|\bhow long since\b|\bdid I\b/i;
const MUCH = /多少|几|最近|\bwhat(?:'s| is| was)?\b|\bhow (?:much|many|far)\b|\blatest\b/i;
const named = <T extends { name: string }>(list: readonly T[], low: string) => list.filter((x) => low.includes(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];

/** Feasts by name: the day of the year they fall on next. */
const nth = (today: string, month: number, weekday: number, n: number): string => {
  for (let y = Number(today.slice(0, 4)); ; y++) {
    const first = new Date(Date.UTC(y, month - 1, 1)).getUTCDay();
    const day = new Date(Date.UTC(y, month - 1, 1 + ((weekday - first + 7) % 7) + (n - 1) * 7)).toISOString().slice(0, 10);
    if (day >= today) return day;
  }
};
const lunar = (month: number, day: number) => (today: string) => nextLunar({ month, day, leap: false }, today);
const solar = (md: string) => (today: string) => { const y = Number(today.slice(0, 4)); return `${y}-${md}` >= today ? `${y}-${md}` : `${y + 1}-${md}`; };
const FEASTS: [RegExp, (today: string) => string][] = [
  [/除夕|大年三十|年三十/, (today) => { const eve = add(lunar(1, 1)(today), -1); return eve >= today ? eve : add(lunar(1, 1)(add(today, 1)), -1); }],
  [/春节|过年|大年初一|\b(?:chinese|lunar) new year\b|\bspring festival\b/i, lunar(1, 1)],
  [/元宵/, lunar(1, 15)], [/端午|\bdragon boat\b/i, lunar(5, 5)], [/七夕/, lunar(7, 7)], [/中秋|\bmid-?autumn\b/i, lunar(8, 15)], [/重阳/, lunar(9, 9)], [/腊八/, lunar(12, 8)],
  [/元旦|\bnew year\b/i, solar('01-01')], [/情人节|\bvalentine/i, solar('02-14')], [/妇女节/, solar('03-08')], [/五一|劳动节|\bmay day\b/i, solar('05-01')], [/六一|儿童节/, solar('06-01')], [/教师节/, solar('09-10')],
  [/国庆|十一放假/, solar('10-01')], [/万圣|\bhalloween\b/i, solar('10-31')], [/平安夜|\bchristmas eve\b/i, solar('12-24')], [/圣诞|\bchristmas\b/i, solar('12-25')],
  [/母亲节|\bmother'?s'? day\b/i, (today) => nth(today, 5, 0, 2)], [/父亲节|\bfather'?s'? day\b/i, (today) => nth(today, 6, 0, 3)], [/感恩节|\bthanksgiving\b/i, (today) => nth(today, 11, 4, 4)],
];
export const feastNamed = (line: string, today: string): string | null => FEASTS.find(([name]) => name.test(line.replace(/\u2019/g, "'")))?.[1](today) ?? null;

const until = (name: string, day: string, today: string, hour = ''): Answer => ({ of: day === today ? 'setNow' : 'set', with: { name, day, at: hour && ` ${hour}`, n: String(between(today, day)) }, copy: hour ? `${day} ${hour}` : day });

/** Lines that would do something as they stand, made of what is written down here (K501): one of each kind. */
export function ownLines(desk: Desk, today: string): string[] {
  const O = strings.ui.finder.own;
  const say = (words: string, name: string | undefined) => (name && [...name].length <= (/[a-z]/i.test(name) ? 24 : 12) ? [words.replace('{name}', () => name)] : []);
  const next = [...desk.notes].filter((n) => !n.done && n.due && n.due > today).sort((a, b) => a.due!.localeCompare(b.due!))[0];
  return [
    ...say(O.gauge, desk.gauges.find((g) => g.list.length)?.name), ...say(O.chore, desk.chores.find((c) => c.done.length)?.name), ...say(O.bill, desk.bills.find((b) => b.every && between(today, b.day) <= 10)?.text),
    ...say(O.person, desk.people.find((p) => p.every)?.name), ...say(O.when, next?.text ?? desk.counts.find((c) => nextOf(c, today) >= today)?.name), ...say(O.aim, desk.aims.find((a) => !aimNow(a, today).done)?.name),
    ...(desk.purse.length > 5 ? [O.spent] : []),
  ];
}

/** What stands on a day: its notes, what is planned, birthdays, bills and the rest (K510). */
function agenda(line: string, desk: Desk, today: string): Answer | null {
  if (!/(?:有|要)(?:什么|啥|哪些)(?:事|安排|计划|要做|做|活动|日程|吗?$)|(?:什么|啥)(?:安排|事)|要做(?:什么|啥)|(?:有|几)(?:没有)?(?:安排|空)吗?$|\bwhat(?:'s|\u2019s| is) (?:on|happening|planned|due|up)\b|\bwhat (?:do|have) I (?:have|got|need to do)\b|\bam I (?:free|busy)\b|\bmy (?:day|agenda|schedule)\b/i.test(line)) return null;
  const now = new Date(`${today}T00:00:00`);
  const said = daysSaid(line, now)[0]?.day ?? writtenDay(line, now);
  if (!said && !/今|\btoday\b|\bmy day\b/i.test(line)) return null;
  const day = said ?? today;
  if (day < today) return null;
  const O = strings.ui.monthPrint.born;
  const hours = onDay(desk, day, today, new Map());
  const texts = [...new Set([
    // By the hour, whatever it is written on.
    ...[...hours.filter((x) => x.time).map((x) => `${x.time!.slice(0, 5)} ${x.text}`), ...desk.notes.filter((n) => !n.done && n.due === day && n.at).map((n) => `${n.at} ${n.text}`)].sort(),
    ...desk.notes.filter((n) => !n.done && n.due && ((n.due === day && !n.at) || (day === today && n.due < today))).map((n) => n.text),
    ...hours.filter((x) => !x.time && x.text).map((x) => (x.kind === 'birth' ? O.replace('{name}', () => x.text) : x.text)),
  ])];
  if (!texts.length) return { of: 'free', with: { day }, copy: day };
  const most = 6;
  return { of: texts.length > most ? 'agendaMore' : 'agenda', with: { day, n: String(texts.length), what: texts.slice(0, most).map((t) => ([...t].length > 24 ? `${[...t].slice(0, 24).join('')}\u2026` : t)).join(strings.ui.answers.and) }, copy: texts.join('\n') };
}

export function askDesk(line: string, desk: Desk, today: string): Answer | null {
  const low = line.toLowerCase();
  const day = agenda(line, desk, today);
  if (day) return day;
  if ((/农历|阴历|\blunar\b/i.test(line) || (lunarIn(line) && /几号|哪天|什么时候|多少天|几天|[?？]$/.test(line))) && !/生日|每年/.test(line)) {
    const said = lunarIn(line);
    if (said) return until(said.said, nextLunar({ ...said, leap: false }, today), today);
    const day = /明天|\btomorrow\b/i.test(line) ? add(today, 1) : today;
    const l = lunarOf(day);
    return { of: 'lunar', with: { day, lunar: monthName(l) + dayName(l.day), m: String(l.month), d: String(l.day) }, copy: monthName(l) + dayName(l.day) };
  }
  // "小李电话" asks as well as "小李电话多少".
  const byKey = /(?:电话|手机|微信|邮箱|地址|住址|车牌|鞋码|尺码)(?:号码?)?$|['\u2019]s (?:phone(?: number)?|number|email|address|size)$/i.test(line);
  // "血压", "morning blood pressure?": nothing but the name of a number asks for it (D44).
  const bare = (takenAt(line, today)?.rest ?? line).toLowerCase();
  if (!byKey && !desk.gauges.some((g) => g.name.toLowerCase() === bare) && !WHEN.test(line) && !MUCH.test(line) && !/什么|啥|哪/.test(line)) return null;
  // What is known about somebody (plan-2.1.md K515): the part of their note that was asked for.
  const who = named(desk.people, low);
  if (who?.note) {
    const parts = who.note.split(/[;；\n]/).map((s) => s.trim()).filter(Boolean);
    const key = /电话|手机|微信|邮箱|地址|住址|车牌|鞋码|尺码|QQ|\b(?:phone|number|mobile|email|address|wechat|size)\b/i.exec(line)?.[0].toLowerCase();
    const no = /不|过敏|怕|讨厌|\b(?:allergic|hates?|can['\u2019]t|does(?:n['\u2019]t| not))\b/i;
    const like = /喜欢|爱吃|爱喝|\b(?:like|love)s?\b/i.test(line) || no.test(line) || /\beat\b/i.test(line);
    const found = key ? parts.filter((s) => s.toLowerCase().includes(key) || (/电话|手机|phone|number|mobile/.test(key) && /^(?:电话|手机|phone|number|mobile)/i.test(s))) : like ? parts.filter((s) => (no.test(line) ? no.test(s) : !no.test(s) && /喜欢|爱|\b(?:like|love)s?\b/i.test(s))) : [];
    if (found.length) { const what = found.join(strings.ui.answers.and); return { of: 'about', with: { name: who.name, what }, copy: key ? found[0].replace(/^\S+(?: number)?\s+/, '') : what }; }
  }
  if (LAST.test(line)) {
    const p = named(desk.people, low);
    if (p?.last) return { of: p.last === today ? 'spokeNow' : 'spoke', with: { name: p.name, day: p.last, n: String(between(p.last, today)) }, copy: p.last };
    const c = spokenOf(desk.chores, line) ?? spokenOf(desk.habits, line);
    const day = c ? [...c.done].sort().at(-1) : undefined;
    if (c && day) return { of: day === today ? 'lastNow' : 'last', with: { name: c.name, day, n: String(between(day, today)) }, copy: day };
  }
  const g = named(desk.gauges, low.replace(/\bweigh\b/, 'weight').replace('多重', '体重'));
  // The last day's, the morning's beside the evening's; asked for one of them, the last of those (D44).
  const so = g?.list.filter((m) => m.day <= today) ?? [];
  const of = g?.two ? takenAt(line, today) : null;
  const one = of && so.filter((m) => m.part === of.part && (of.day === today || m.day === of.day)).at(-1);
  const mark = one || so.at(-1);
  if (g && mark) { const n = `${(one ? [one] : so.filter((m) => m.day === mark.day)).map((m) => `${partSaid(m.part)} ${plain(m.v)}${m.w === undefined ? '' : `/${plain(m.w)}`}`.trim()).join(strings.app.listSeparator)} ${g.unit}`.trim(); return { of: 'gauge', with: { name: g.name, n, day: mark.day }, copy: n }; }
  const a = named(desk.aims, low);
  if (a) { const now = aimNow(a, today); const [n, left] = [now.sum, now.left].map((x) => `${plain(x / 100)} ${a.unit}`.trim()); return { of: now.done ? 'aimDone' : 'aim', with: { name: a.name, n, left }, copy: n }; }
  if (/吃什么|吃啥|\bfor (?:breakfast|lunch|dinner|supper)\b/i.test(line)) {
    const day = /后天/.test(line) ? add(today, 2) : /明|\btomorrow\b/i.test(line) ? add(today, 1) : today;
    const had = mealsOn(desk.meals, day, strings.ui.meals.meals);
    if (had.length) return { of: 'eat', with: { day, what: had.join(strings.ui.answers.and) }, copy: had.join(strings.ui.answers.and) };
  }
  const book = desk.reading.filter((b) => b.page && low.includes(b.title.toLowerCase())).sort((x, y) => y.title.length - x.title.length)[0];
  if (book) return { of: 'page', with: { name: book.title, n: String(book.page) }, copy: String(book.page) };
  if (/(?:几|多少)杯|\bglass(?:es)?\b/i.test(line) && /水|\bwater\b/i.test(line)) return { of: 'water', with: { n: String(desk.water.days[today] ?? 0), goal: String(desk.water.goal) }, copy: String(desk.water.days[today] ?? 0) };
  const bill = desk.bills.filter((b) => low.includes(b.text.toLowerCase())).sort((x, y) => x.day.localeCompare(y.day))[0];
  if (bill && !WHEN.test(line) && bill.sum) return { of: 'bill', with: { name: bill.text, n: money(bill.sum), day: bill.day }, copy: money(bill.sum) };
  if (!WHEN.test(line)) return null;
  if (bill) return until(bill.text, bill.day, today);
  const count = named(desk.counts, low);
  if (count) { const day = nextOf(count, today); return day >= today ? until(count.name, day, today) : null; }
  // Something in the plan, on the board or in the times of every week, by the words asked for.
  const what = line.replace(/还有|还要|距离?|到|离|下次|下一次|是|在|要|去|我|的|\b(?:is|are|do|does|the|my|our|I|have|next|until|till|to)\b/gi, ' ').replace(WHEN, ' ').replace(/[\s?？,，。]+/g, ' ').trim().toLowerCase().replace(/^[看见](?=..)/, '');
  if ([...what].length < 2) return null;
  const has = (text: string) => ([...text].length > 1 && low.includes(text.toLowerCase())) || text.toLowerCase().includes(what);
  const found = [
    ...Object.entries(desk.plan).flatMap(([day, list]) => (day < today ? [] : list.filter((b) => !b.done && has(b.text)).map((b) => ({ text: b.text, day, hour: b.at })))),
    ...desk.notes.flatMap((n) => (!n.done && n.due && n.due >= today && has(n.text) ? [{ text: n.text, day: n.due, hour: n.at ?? '' }] : [])),
    ...Array.from({ length: 14 }, (_, i) => add(today, i)).flatMap((day) => fixedOn(desk.weekly.list, day).filter((b) => has(b.text)).map((b) => ({ text: b.text, day, hour: b.at }))),
  ].sort((x, y) => x.day.localeCompare(y.day) || x.hour.localeCompare(y.hour))[0];
  return found ? until([...found.text].slice(0, 30).join(''), found.day, today, found.hour) : null;
}
