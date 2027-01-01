import { meantBooks } from './onelinebook';
import type { Desk, DeskChange } from './desk';
import { feastNamed } from './asks';
import { BLOCK_CHARS, BLOCKS_MAX } from './dayplan';
import { habitsOn } from './habits';
import { localDay } from './localday';
import { addDays } from './flowers';
import { aisleOf, splitBuy } from './buying';
import { paidIn, type Paid } from './split';
import { PERSON_NOTE } from './people';
import { lunarIn, nextLunar } from './lunar';
import { DIGIT, hanSum } from './hansum';
import { fill, locale, strings } from './i18n';
import { kindOf, lastLike, type PurseKind } from './purse';
import { dateIn } from './datesin';
import { slashDay } from './slashday';
import { daysSaid, pastDay, writtenDay } from './saiddays';
import { bare, fixedLines, spanIn, WEEKLY_MOST } from './weekly';
import { momentOf, smallHours, timeIn } from './when';
import { takenAt, withPart } from './gaugeparts';
import type { Part } from './gauges';

/**
 * One line of writing and where it belongs (plan-2.1.md K406): money into the accounts, a number under its name, something to buy, where a
 * thing is, a habit done, a glass of water, a birthday, a book. Only what is said plainly; everything else stays a note. Pure.
 */
export type Meant = { to: 'purse' | 'gauge' | 'buying' | 'things' | 'habit' | 'chore' | 'aim' | 'water' | 'people' | 'reading' | 'timers' | 'bills' | 'chores' | 'habits' | 'lent' | 'back' | 'page' | 'weekly' | 'plan' | 'counts' | 'person' | 'meal' | 'paid' | 'got' | 'billYear' | 'billOnce' | 'mood' | 'about' | 'aims' | 'split' | 'pill' | 'stock' | 'came' | 'settled' | 'booking' | 'homework' | 'bag' | 'workOn' | 'workEnd' | 'homeworkDone' | 'each'; /** It may be this one or another: only the person can say, so it is never done unasked (D34). */ ask?: true; /** What is told before it is done. */ what: string; change: DeskChange };
const NUM = String.raw`(\d{1,9}(?:\.\d{1,2})?)`;
const cents = (n: string) => Math.round(Number(n) * 100);
const clean = (s: string) => s.replace(/^[\s,，、:：。.]+|[\s,，、:：。.]+$/g, '');

const HAN_SUM = '[一二两三四五六七八九十百千万零]{1,9}';
/** Sums said in characters, and "35块5", as figures; only where a sum is plainly meant, as "两块电池" is not one. */
const figures = (line: string) => line
  .replace(new RegExp(`(${HAN_SUM})(?=(?:块钱?|元|圆)(?:[一二三四五六七八九]毛?)?(?:$|[\\s,，。]))`, 'g'), (s) => String(hanSum(s)))
  .replace(new RegExp(`((?:花了?|付了?|用了|交了|收到了?|工资|退款)\\s*)(${HAN_SUM})(?=$|[\\s,，。])`, 'g'), (_, before: string, s: string) => before + hanSum(s))
  .replace(/(?<=\d),(?=\d{3}(?!\d))/g, '')
  .replace(/(\d)\s*[块元]\s*(\d)\s*毛?$/, (_, a: string, b: string) => `${a}.${b}元`)
  .replace(/(\d)[块元]([一二三四五六七八九]|\d)毛?(?=$|[\s,，。])/g, (_, a: string, b: string) => `${a}.${DIGIT.includes(b) ? DIGIT.indexOf(b) : b}元`);
/** Words with a number after them that is seldom a price: a bus, an amount of something, how long one read. */
const NO_PRICE = /密码|口令|暗号|读数|尺[寸码]|[宽长高]度|宽(?!带)|身高|^鞋子?\s*(?:3[4-9]|4[0-7])$|^shoes? (?:3[4-9]|4[0-7])$|存档|蓝牙|\btickets? \d$|\b(?:account|bay|week|level|episode|season|part|volume|unit|vouchers?|platform|code|pin|password|reading|width|height|length|size|speed|team|seat|gate|floor|flat|number|extension)\b|第|号|路|线|车位|车牌|车厢|房间|看书|读书|背书|吃药|[a-z]\d|\bgym \d|\b(?:at|by|until|till|before|after|to|page|chapter|class|course|room|version|bus|no\.?|number)\s*\d/i;
/** What is plainly paid for, though it is of no kind of its own. */
const PAID_FOR = /理发|剪头发|剪发|美甲|快递费|寄快递|打印|淘宝|京东|拼多多|口红|护肤品|化妆品|猫粮|狗粮|宠物|捐款|保险|手续费|\b(?:haircut|barber|hairdresser|salon|laundry|amazon|ebay|cat food|dog food|vet|donation|insurance|postage)\b/i;
/** "午饭 35": a kind of spending the shop knows, or words written before, and a bare number at the end. */
function barePrice(line: string, desk: Desk): RegExpExecArray | null {
  // "2杯奶茶 36" and "2 coffees 9" begin with how many there were.
  const m = /^([^\d:]{1,20}?)\s*(\d{1,6}(?:\.\d{1,2})?)$/.exec(line.replace(/^\d{1,2}\s*(?:杯|份|碗|瓶|张|盒|个|斤|件|袋|串)(?=[\u4e00-\u9fff])|^\d{1,2} (?=[a-z ]+s \d)/i, ''));
  if (!m || Number(m[2]) < 2 || NO_PRICE.test(line)) return null;
  const note = clean(m[1]);
  const kind = lastLike(desk.purse, note) ? 'said' : kindOf(note);
  if ((kind === 'other' && !PAID_FOR.test(note)) || (kind === 'food' && !/菜|超市|便利店|山姆|盒马|\b(?:grocer(?:y|ies|s)?|supermarket|coles|woolworths|aldi|costco|lidl|tesco)\b/i.test(note)) || (/公交|地铁|\b(?:bus|metro|train|tram)\b|火车|高铁/i.test(note) && kind !== 'said' && Number(m[2]) > 60)) return null;
  return new RegExp(`${NUM}$`).exec(line);
}

const low = (s: string) => s.toLowerCase();
function moneyIn(typed: string, desk: Desk, today: string): Meant | null {
  // Yesterday's is yesterday's (plan-2.1.md K454); what is still to be paid is no spending yet.
  const past = /^(?:(昨天|昨晚|yesterday,?)|(前天))\s*|\s*(yesterday|昨天)$/i.exec(typed);
  // "上周五" and "last Friday" (plan-2.1.md K496): the day of the week before, and the last one there was.
  const week = past ? null : /^上(?:个)?(?:周|星期|礼拜)([一二三四五六日天])\s*|^last (monday|tuesday|wednesday|thursday|friday|saturday|sunday),?\s*|\s*last (monday|tuesday|wednesday|thursday|friday|saturday|sunday)$/i.exec(typed);
  const weekday = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
  const ago = !week ? 0 : week[1] ? weekday + 7 - HAN_WEEK.indexOf(week[1] === '天' ? '日' : week[1]) : (weekday - EN_WEEK.indexOf((week[2] ?? week[3]).toLowerCase()) + 6) % 7 + 1;
  // "12月20日 午饭 35", "20号 打车 23": spent on a day not long over (plan-2.1.md K526).
  const dated = past || week ? null : /^(?:\d{4}\s*[-/.年]\s*)?\d{1,2}\s*[-/月]\s*\d{1,2}(?!\d)\s*[日号]?[\s,，:：]+(?=\D)|^\d{1,2}\s*[号日]\s*(?=[^\d\s楼线店院])|^(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?[\s,:]+/i.exec(typed);
  const over = dated ? pastDay(dated[0], today) : null;
  if (dated && over && over >= addDays(today, -62) && !/(?:要|记得|别忘)|交(?!了)|还(?!了)|付(?!了)|\b(?:pay|due)\b/i.test(typed)) return ((m) => (m && m.change.do === 'keepLine' ? { ...m, what: over === today ? m.what : `${m.what} (${over.slice(5)})`, change: { do: 'keepLine', line: { ...m.change.line, day: over } } } : null))(moneyIn(typed.slice(dated[0].length), desk, today));
  const day = past ? addDays(today, past[2] ? -2 : -1) : addDays(today, -ago);
  const line = figures((past ?? week ? typed.replace((past ?? week)![0], '').replace(/^的/, '') : typed.replace(/^(?:今天|today,?)\s*/i, '')).trim()).replace(/\b(?:on )?(?:the )?\d{1,2}(?:st|nd|rd|th)\b/gi, ' ').trim()
    // "花了 45+18+7": what it comes to.
    .replace(/((?:花|付|用)了?|\b(?:spent|paid))(\s*[￥¥$€£]?\s*)(\d+(?:\.\d+)?(?:\s*[+\uFF0B]\s*[￥¥$€£]?\d+(?:\.\d+)?)+)/i, (_, how: string, gap: string, all: string) => `${how}${gap}${Math.round(all.split(/[+\uFF0B]/).reduce((n, x) => n + Number(x.replace(/[^\d.]/g, '')), 0) * 100) / 100}`);
  // What is paid every month is a bill, not something spent today (plan-2.1.md K495).
  if (/每(?:个)?(?:月|年|周|星期)|\b(?:every|each|per) (?:month|week|year|quarter)\b|\b(?:monthly|weekly|yearly) on\b/i.test(line)) return null;
  // Meant to be spent, or paid by somebody one knows, is not one's own money gone.
  if (/预算|\bbudget\b/i.test(line)) return null;
  const other = desk.people.find((p) => low(line).startsWith(low(p.name)));
  if (other && /^\s*(?:帮我|替我)?(?:付了?|买单|请客|花了|(?:has )?paid\b)/i.test(line.slice(other.name.length))) return null;
  // "周五前交" and "pay it by Friday" are still to do, whatever day it is.
  if (/前\s*(?:要|得|记得)?(?:交|付|还|缴)(?!了)|^(?:remember to )?pay\b.*\b(?:by|before)\b/i.test(line)) return null;
  const then = new Date(`${today}T00:00:00`);
  if (daysSaid(line, then).some((d) => d.day > today) || (writtenDay(typed, then) ?? today) > today) return null;
  const cameIn = /^(?:收到|收入|进账|工资(?=\s*\d)|退款|got|received|earned|refund|(?:salary|wages)(?=\s*\d))|^.{0,6}(?:工资|奖金|退款|报销|稿费|押金|红包).{0,3}(?:到账|到了|发了|进账|退了)|^(?:.{0,8}退货)?退了\s*[￥¥]?\d+(?:\.\d{1,2})?\s*(?:元|块钱?)?$|(?:^(?:卖了|卖掉了?)(?!\s*\d).{1,12}?|^.{1,6}给了?我(?:转了)?|^兼职|^sold (?:the|my|an?|some) .{1,24}?|^.{1,16}? gave me)\s*[￥¥$€£]?\d+(?:\.\d{1,2})?\s*(?:元|块钱?)?$|^发(?:了)?(?:工资|奖金)/i.test(line);
  const spent = /^(?:花了?|付了?|用了|交了|spent|paid|pay)|(?:花了|付了|用了|充值|充了|spent|paid)\s*[￥¥$€£]?\s*\d/i.test(line);
  const m = new RegExp(String.raw`(?:[￥¥$€£]\s*${NUM}|${NUM}\s*(?:元|块钱|块(?!牌|布|石|地|糕|蛋糕|肉|表|砖|板|玻璃)|圆|yuan|rmb|dollars?|bucks))`, 'i').exec(line) ?? (cameIn || spent ? new RegExp(NUM).exec(line) : /^(?:买了|买到了?|(?:I )?bought\s).{1,30}\s\d/i.test(line) ? new RegExp(`(?<=\\s)${NUM}$`).exec(line) : barePrice(line, desk));
  // "10-20 元" is what it may cost.
  if (!m || /\d\s*(?:[-~\u2013\uFF5E]|到|至)\s*$/.test(line.slice(0, m.index))) return null;
  const sum = cents(m[1] ?? m[2]);
  const note = clean((line.slice(0, m.index).replace(/^发了?(工资|奖金)了?/, '$1') + ' ' + line.slice(m.index + m[0].length)).replace(/花了?|付了?|用了|交了|退了|收到了?|收入|进账|到账了?|到了|发了|元|块钱|块|\b(?:spent|paid|pay|got|received|earned|on|for|from|back)\b/gi, ' ').replace(/\s+/g, ' '));
  const kind: PurseKind = cameIn ? (/工资|薪|\b(?:salary|wages?|pay(?:day|che(?:ck|que)|slip)?)\b/i.test(line) ? 'pay' : /退款|退货|退了|refund|\bback$/i.test(line) ? 'refund' : /红包|\bgifts?\b/i.test(line) ? 'given' : 'income') : lastLike(desk.purse, note)?.kind ?? kindOf(note);
  return sum > 0 ? { to: 'purse', what: `${cameIn ? '+' : ''}${(sum / 100).toFixed(2)} ${note}${day === today ? '' : ` (${day.slice(5)})`}`.trim(), change: { do: 'keepLine', line: { day, sum, kind, note } } } : null;
}

/** "午饭35，咖啡18": each its own line in the accounts (plan-2.1.md K496); a day said for the first goes for those after it. */
function several(sums: readonly Meant[]): Meant {
  const first = sums[0].change;
  const day = first.do === 'keepLine' ? first.line.day : undefined;
  const lines = sums.flatMap((s) => (s.change.do === 'keepLine' ? [{ ...s.change.line, day: day ?? s.change.line.day }] : []));
  return { to: 'purse', what: sums.map((s) => s.what).join(' + '), change: { do: 'keepLines', lines } };
}

/** "交了房租" is the bill that stands under that name, and what it comes to goes into the accounts once (plan-2.1.md K500). A sum of another size stays a line of its own. */
function paidBill(line: string, desk: Desk): Meant | null {
  const m = /^(?:已经)?(?:交|付|还|缴)(?:了|过了?|完了?|掉了?)\s*(.{1,40})$/.exec(line) ?? /^(.{1,40}?)\s*(?:已经)?(?:交|付|还|缴)(?:了|过了|完了|掉了|好了)$/.exec(line) ?? /^(?:I )?paid (?:the |my )?(.{1,40})$/i.exec(line) ?? /^(?:the |my )?(.{1,40}?) (?:is |was |has been )?paid(?: off)?$/i.exec(line);
  if (!m) return null;
  const sum = new RegExp(`[￥¥$€£]?\\s*${NUM}\\s*(?:元|块钱?)?$`).exec(m[1]);
  const name = clean(sum ? m[1].slice(0, sum.index) : m[1]).toLowerCase();
  const bill = desk.bills.filter((b) => (b.every || b.sum) && name && (b.text.toLowerCase() === name || ([...name].length > 1 && b.text.toLowerCase().includes(name)))).sort((a, b) => a.day.localeCompare(b.day))[0];
  if (!bill || (sum && cents(sum[1]) !== bill.sum)) return null;
  return { to: 'paid', what: `${bill.text}${bill.sum ? ` ${(bill.sum / 100).toFixed(2)}` : ''}`, change: { do: 'paidDue', id: bill.id, purse: true } };
}
/** What it cost, at the end of the line. */
const PRICE = /\s+(?:for )?[￥¥$€£]?\d{1,6}(?:\.\d{1,2})?\s*(?:元|块钱?)?$/i;
const MEAL_AT = (s: string) => (/早|breakfast/i.test(s) ? 0 : /午|中饭|lunch/i.test(s) ? 1 : 2);
/** "交电费 120 28号", "pay the phone bill 45 by Friday": paid once, on a day still to come (K512). */
function toPay(typed: string, today: string): Meant | null {
  const line = typed.replace(/(?<=\d),(?=\d{3}(?!\d))/g, '');
  if (/每|\b(?:every|each|monthly|yearly)\b/i.test(line)) return null;
  const m = /(?:交|付|还|缴)(?!通|了|过|完|给我|作业|报告|稿|表|书|班|接|代|流|换|差)/.exec(line) ?? /^(?:remember to )?pay (?!attention|a visit|back )/i.exec(line) ?? /(?<=\b(?:bill|rent|fees?|invoice|tax|insurance|rego)\b.{0,20})\bdue\b/i.exec(line);
  if (!m) return null;
  const now = new Date(`${today}T00:00:00`);
  const said = daysSaid(line, now)[0];
  const day = said?.day ?? writtenDay(line, now);
  if (!day || day < today) return null;
  const rest = (said ? line.replace(said.said, ' ') : line.replace(DAY_WORDS, ' ').replace(/\b(?:on|by|before) the \d{1,2}(?:st|nd|rd|th)\b/i, ' ')).replace(m[0], ' ').replace(/(?:之前|以前|前)(?=\s|$)|\b(?:by|on|before|due)\s*(?=\s|$)/gi, ' ').replace(/\s+/g, ' ').trim();
  const sum = new RegExp(`(?<![\\d.])[￥¥$€£]?${NUM}(?![\\d.])\\s*(?:元|块钱?)?`).exec(rest);
  const bare = clean((sum ? `${rest.slice(0, sum.index)} ${rest.slice(sum.index + sum[0].length)}` : rest).replace(/^(?:the|my) /i, '').replace(/\s+/g, ' '));
  const text = bare === '款' ? `${m[0]}款` : bare;
  // With no sum it does as well as a note for that day.
  if (!text || [...text].length > 30 || !sum) return null;
  return { to: 'billOnce', what: `${text} ${sum[1]} ${day.slice(5)}`, change: { do: 'keepDue', due: { text, day, before: 1, sum: cents(sum[1]) } } };
}
/** Somebody spoken to, a thing on the shopping list that was got, and what there is to eat (K500). */
function settledIn(line: string, desk: Desk, today: string): Meant[] {
  const same = (a: string, b: string) => a.toLowerCase() === clean(b).toLowerCase();
  const spoke = /^(?:今天|刚刚?|刚才)?(?:给|跟|和|同)(.{1,12}?)(?:打了(?:个|一个)?电话|打过电话了|通了(?:个)?电话|聊了|聊过了|视频了|视频过了|见了面|见过面了|见面了|吃了饭|吃了顿饭).{0,4}$/.exec(line) ?? /^(?:今天|刚刚?|刚才)?(?:见了|见到了?|看望了|去看了|打电话给了)(.{1,12})$/.exec(line)
    ?? /^(?:I )?(?:called|rang|phoned|met|saw|visited|(?:talked|spoke) (?:to|with)|had (?:breakfast|lunch|dinner|coffee|tea) with|caught up with) (.{1,30}?)(?: today| just now)?$/i.exec(line);
  const p = spoke && desk.people.find((x) => same(x.name, spoke[1]));
  if (p) return [{ to: 'person', what: p.name, change: { do: 'sawPerson', id: p.id } }];
  const bought = /^(?:已经)?(?:买到了?|买好了|买了)\s*(.{1,40}?)了?$/.exec(line.replace(PRICE, '')) ?? /^(.{1,40}?)\s*(?:已经)?(?:买到了|买好了|买了)$/.exec(line) ?? /^(?:I )?(?:got|bought) (?:the |some |a |an )?(.{1,40})$/i.exec(line.replace(PRICE, ''));
  const item = bought && desk.buying.list.find((t) => !t.got && (same(t.text, bought[1]) || ([...clean(bought[1])].length > 1 && t.text.toLowerCase().startsWith(clean(bought[1]).toLowerCase()))));
  if (item) return [{ to: 'got', what: item.text, change: { do: 'gotBuy', id: item.id, got: true } }];
  const meal = /^(今天|今晚|明天|明晚|后天)?\s*(早饭|早餐|午饭|中饭|午餐|晚饭|晚餐)?\s*(?:要)?(?:吃|做|煮|炒)(?!了|什么|啥|不|药|过|完|饭|得|作业|完)([^\d?？]{1,30})$/.exec(line);
  const en = meal || /\b(?:don't|do not|not|wait|who|what|ideas?|maybe|free|meet|late|time)\b/i.test(line) ? null : /^(?:(today|tonight|tomorrow)(?:'s)? )?(breakfast|lunch|dinner|supper)(?: (today|tonight|tomorrow))?(?: is|:| will be) ([^\d?]{1,30})$/i.exec(line) ?? /^()()()([^\d?]{1,30}? for (?:breakfast|lunch|dinner|supper)(?: today| tonight| tomorrow)?)$/i.exec(line);
  const [when, which, food] = meal ? [meal[1] ?? '', meal[2] ?? (/晚/.test(meal[1] ?? '') ? meal[1] : ''), meal[3]] : en?.[2] ? [en[1] ?? en[3] ?? '', en[2], en[4]] : en ? [line, / for (\w+)/i.exec(line)![1], en[4].replace(/ for (?:breakfast|lunch|dinner|supper).*$/i, '')] : ['', '', ''];
  if (!which || !food || /\bwhat\b|\btable\b|\bbook\b/i.test(food)) return [];
  const day = addDays(today, /后天/.test(when) ? 2 : /明|tomorrow/i.test(when) ? 1 : 0);
  const n = MEAL_AT(which);
  const had = desk.meals[day]?.[n];
  const words = had && !had.includes(clean(food)) ? `${had}${/[a-z]$/i.test(had) ? ', ' : '、'}${clean(food)}` : clean(food);
  return [{ to: 'meal', what: `${strings.ui.meals.meals[n]} ${words}${day === today ? '' : ` (${day.slice(5)})`}`, change: { do: 'setMeal', day, meal: n, words } }];
}

/** What is known about somebody: a number, an address, what they like (plan-2.1.md K515). It goes with that person's note. */
function aboutPerson(line: string, desk: Desk): Meant | null {
  if (/[?？]|多少|什么|哪|几号|吗$|\b(?:what|where|which)\b/i.test(line)) return null;
  const told = /^(.{1,20}?)(?:的)?(电话号码|电话|手机号码?|手机|微信号?|邮箱|地址|住址|车牌号?|鞋码|尺码|衣服码数|生肖|QQ)\s*(?:号)?(?:是|:|：)?\s*(\S.{0,80})$/i.exec(line) ?? /^(.{1,30}?)['\u2019]s (phone number|phone|number|mobile|email|address|wechat|(?:shoe |shirt |dress |ring )?size|number plate)(?: is|:)? (.{2,80})$/i.exec(line);
  const person = told && desk.people.find((p) => p.name.toLowerCase() === clean(told[1]).toLowerCase());
  const likes = told ? null : [...desk.people].filter((p) => line.toLowerCase().startsWith(p.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length).map((p) => ({ p, rest: line.slice(p.name.length).trim() })).find(({ rest }) => /^(?:最|很|不太)?(?:喜欢|不喜欢|讨厌|爱吃|爱喝|不吃|不喝|不能吃|对.{1,10}过敏|怕|穿\s*\d+)|^(?:really )?(?:likes|loves|hates|dislikes|is allergic to|can['\u2019]t eat|does(?:n['\u2019]t| not) (?:eat|like|drink)|wears size) /i.test(rest) && !/\b(?:better|best|more|version|idea|design|draft|plan|option|layout)\b|版|方案|设计|这个|那个|的那|稿|第.个/i.test(rest));
  // Somebody new only with a number or an address that is plainly one.
  const fresh = told && !person && /\d{5}|@/.test(told[3]) && !/^(?:公司|客服|酒店|餐厅|the )/i.test(told[1]);
  const p = person ?? likes?.p;
  if (!p && !fresh) return null;
  const words = told ? `${told[2]} ${told[3].trim()}` : likes!.rest;
  if (p?.note?.includes(words)) return null;
  // A number told again takes the place of the old one.
  const kept = (p?.note ?? '').split(/[;；\n]/).map((s) => s.trim()).filter((s) => s && !(told && s.toLowerCase().startsWith(`${told[2].toLowerCase()} `)));
  const note = [...kept, words].join(locale().startsWith('zh') ? '；' : '; ');
  if ([...note].length > PERSON_NOTE) return null;
  const name = p?.name ?? clean(told![1]);
  return { to: 'about', what: `${name}${locale().startsWith('zh') ? '，' : ', '}${words}`, change: { do: 'keepPerson', ...(p ? { id: p.id, ...(p.born ? { born: p.born } : {}) } : {}), name, every: p?.every ?? 0, note } };
}
const MONTHS_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
/** "想攒 5000 去旅行", "save 5000 for a trip by June": something to put money by for (plan-2.1.md K516). */
function aimIn(typed: string, desk: Desk, today: string): Meant | null {
  const line = typed.replace(/^((?:I want to |want to )?save .{1,20}?) (by .{2,20}?) ((?:for|towards?) .+)$/i, '$1 $3 $2');
  const zh = /^(?:我)?(?:想要?|要|打算|准备|计划)?(?:在)?(?:(.{1,12}?)(?:前|之前|以前))?(?:存|攒)(?:够|到|下)?\s*(\d{1,8}(?:\.\d+)?)\s*(万|千)?\s*(?:元|块钱?)?\s*(?:用来|拿来|准备|去|来|买|做)\s*(.{1,30})$/.exec(line);
  const en = zh ? null : /^(?:I want to |want to |I'm )?sav(?:e|ing) (?:up )?[$€£]?(\d{1,8}(?:\.\d+)?)(k)? (?:for|towards?) (?:a |an |the |my )?(.{1,40}?)(?: by (.{2,20}))?$/i.exec(line);
  if (!zh && !en) return null;
  const n = zh ? Number(zh[2]) * (zh[3] === '万' ? 10_000 : zh[3] === '千' ? 1000 : 1) : Number(en![1]) * (en![2] ? 1000 : 1);
  const buying = zh && new RegExp('买\\s*' + zh[4].replace(/[.*+?^${()|[\]\\]/g, '\\$&') + '$').test(line);
  const name = [...clean((zh ? `${buying ? '买' : ''}${zh[4]}` : en![3]))].slice(0, 30).join('');
  if (!name || !(n >= 1) || desk.aims.some((a) => a.name.toLowerCase() === name.toLowerCase())) return null;
  const when = zh ? zh[1] : en![4];
  // "6月前" is before the first of June.
  const month = when && /^(?:(\d{1,2})月(底)?|(january|february|march|april|may|june|july|august|september|october|november|december))$/i.exec(when.trim());
  const m = month ? (month[1] ? Number(month[1]) + (month[2] ? 1 : 0) : MONTHS_EN.indexOf(month[3].toLowerCase()) + 1) : 0;
  const by = when && /^(?:今年)?年底$|^(?:the )?(?:end of (?:the |this )?year|year[- ]end)$/i.test(when.trim()) ? `${today.slice(0, 4)}-12-31` : m ? dateIn(`${((m - 1) % 12) + 1}月1日`, today, 0) : when ? dateIn(when, today, 0) : null;
  if (when && (!by || by <= today)) return null;
  const unit = zh ? '元' : ({ $: 'dollars', '€': 'euros', '£': 'pounds' } as Record<string, string>)[/[$€£]/.exec(line)?.[0] ?? ''] ?? '';
  return { to: 'aims', what: `${name} ${n}${unit && ` ${unit}`}${by ? ` (${by.slice(5)})` : ''}`, change: { do: 'addAim', name, unit, goal: Math.round(n * 100), ...(by ? { by } : {}) } };
}
const takenWords = (g: { name: string; unit: string }, t: { part: Part; day: string }, n: string, today: string) => `${withPart(g.name, t.part)} ${n} ${g.unit}${t.day === today ? '' : ` (${t.day.slice(5)})`}`.trim();
/** One of the numbers most people write down each day: which of `ui.gauges.usual`, and how much. */
function numberOfDay(line: string): { of: 0 | 1 | 2 | 3; v: number; w?: number; said: string } | null {
  const N = '(\\d{1,3}(?:\\.\\d{1,2})?)';
  const weight = new RegExp(`^(?:今天|今早|早上)?(?:我)?(?:的)?体重\\s*(?:是|到)?\\s*${N}\\s*(公斤|千克|kg|斤)?$`, 'i').exec(line) ?? new RegExp(`^(?:my weight(?: is)?|weight:?|I weigh) ${N}\\s*(kg|kilos?|lbs?|pounds?)?$`, 'i').exec(line);
  // Kept in kilos, whatever it was said in.
  const kilos = weight && Math.round(Number(weight[1]) * (weight[2] === '斤' ? 0.5 : /^(?:lb|pound)/i.test(weight[2] ?? '') ? 0.45359237 : 1) * 10) / 10;
  if (kilos && kilos >= 2 && kilos <= 400) return { of: 0, v: kilos, said: String(kilos) };
  const blood = /^(?:今天|今早)?(?:血压|(?:my )?blood pressure(?: is)?|bp):?\s*(?:是)?\s*(\d{2,3})\s*[\/\s]\s*(\d{2,3})$/i.exec(line);
  if (blood) return { of: 1, v: Number(blood[1]), w: Number(blood[2]), said: `${blood[1]}/${blood[2]}` };
  const slept = /^(?:昨晚|昨天晚上|今天)?(?:只|才)?睡(?:了|眠)\s*(\d{1,2}(?:\.\d)?|[一二两三四五六七八九十]{1,2})\s*个?(半)?(?:小时|钟头)(半)?$/.exec(line) ?? /^(?:I )?slept (?:for )?(\d{1,2}(?:\.\d)?)\s*(?:hours?|hrs?|h)(?: last night)?$/i.exec(line);
  const hours = slept && (/\d/.test(slept[1]) ? Number(slept[1]) : hanSum(slept[1])) + (slept[2] || slept[3] ? 0.5 : 0);
  if (hours && hours <= 24) return { of: 2, v: hours, said: String(hours) };
  const steps = /^(?:今天)?(?:走了|走)\s*(\d{1,6}|\d{1,2}(?:\.\d+)?万)\s*步$/.exec(line) ?? /^(?:I )?walked (\d{1,6}|\d{1,3}(?:\.\d)?k) steps(?: today)?$/i.exec(line);
  if (steps) { const v = Math.round(parseFloat(steps[1]) * (/万$/.test(steps[1]) ? 10_000 : /k$/i.test(steps[1]) ? 1000 : 1)); return { of: 3, v, said: String(v) }; }
  return null;
}
/** How many kilos one of each is. */
const KILOS: Readonly<Record<string, number>> = { 公斤: 1, 千克: 1, kg: 1, kilo: 1, kilos: 1, 斤: 0.5, lb: 0.45359237, lbs: 0.45359237, pound: 0.45359237, pounds: 0.45359237, 磅: 0.45359237 };
/** A weight said in one unit, for a page kept in another; anything else stays the number it is. */
const inUnit = (v: number, said: string, kept: string) => { const [a, b] = [KILOS[said.toLowerCase()], KILOS[kept.toLowerCase()]]; return a && b && a !== b ? Math.round((v * a * 10) / b) / 10 : v; };
/** How the day was, only when that is all the line says. */
function moodIn(line: string): number | null {
  const m = /^(?:今天|我)?(?:的)?(?:心情|感觉|过得)?(?:还是)?(很|挺|好|太|特别|非常|超|有点|不太|不)?(开心|高兴|好|棒|不错|还行|一般|平常|难过|糟糕|糟|差|低落)(?:了|啊|呀|的)?[!。.]?$/.exec(line);
  if (m && (/^(?:今天|我)|心情|感觉|过得/.test(line))) {
    if (/还行|一般|平常/.test(m[2])) return 2;
    if (!/开心|高兴|好|棒|不错/.test(m[2])) return 1;
    return /^不/.test(m[1] ?? '') ? 1 : /^(?:很|太|特别|非常|超)$/.test(m[1] ?? '') ? 4 : 3;
  }
  const en = /^(?:I(?:'m| am| feel| felt)|feeling|(?:today|my day) was)\s+(?:(so|very|really|a bit|quite)\s+)?(great|good|happy|fine|ok(?:ay)?|so-so|sad|bad|awful|terrible|low)(?: today)?[!.]?$/i.exec(line);
  if (!en) return null;
  const w = en[2].toLowerCase();
  return w === 'great' || (/good|happy/.test(w) && /so|very|really/i.test(en[1] ?? '')) ? 4 : /good|happy/.test(w) ? 3 : /fine|ok|so-so/.test(w) ? 2 : 1;
}

/** "小王付了 300.00，晚饭" as it is told, with whose it was when it was not everybody's. */
export const paidWords = (p: Paid, who: readonly string[]): string => fill(strings.ui.split.line, { who: who[p.by], sum: (p.sum / 100).toFixed(2), what: p.what || strings.ui.split.something }) + (p.for.length === who.length ? '' : ` (${p.for.map((i) => who[i]).join(strings.app.listSeparator)})`);
/** "读书了吗", "房租交了没", "每周几游泳": asked, not told. */
const ASKED = /(?:吗|了没(?:有)?)[?!。]*$|每(?:周|星期|月|隔)几(?![天周个月])/;
/** "什么", "哪里了", "who": where the thing itself should be, so there is nothing to write down ("要买什么"). */
const UNKNOWN = /^(?:(?:点|些)?(?:什么|啥)|谁|哪(?:儿|里|些|个)?)(?:好|了|呢|东西)?$|^(?:what|who|whom|where|which)$/i;
/** What a line goes to where there is room for one offer only: nothing, when there is a choice to make first. */
export const surely = (all: readonly Meant[]): Meant | undefined => (all[0]?.ask ? undefined : all[0]);
export function meant(typed: string, desk: Desk, today: string, clock = new Date()): Meant[] {
  const line = typed.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (ASKED.test(line)) return [];
  const books = meantBooks(line, desk, today, clock);
  if (!books || books.length) return books ?? [];
  const low = line.toLowerCase();
  const out: Meant[] = [];
  const named = <T extends { name: string }>(list: readonly T[]) => [...list].filter((x) => low.startsWith(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
  const rest = (name: string) => clean(line.slice(name.length));
  // Somebody of the shared bill paid for something (plan-2.1.md K536).
  const bill = desk.split.who.length ? paidIn(line, desk.split.who, true) : null;
  if (bill) return [{ to: 'split', what: paidWords(bill, desk.split.who), change: { do: 'split', paid: [...desk.split.paid, bill] } }];
  // "早上血压 135/88", "昨晚血压 128/82" (D44): the word goes with the reading, wherever it stands.
  const taken = takenAt(line, today);
  const pair = taken && [...desk.gauges].filter((x) => x.two && taken.rest.toLowerCase().startsWith(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
  const g = pair || named(desk.gauges);
  if (g) {
    const after = (pair ? clean(taken.rest.slice(g.name.length)) : rest(g.name)).replace(/^(?:是|到|is|was|=)\s*/i, '');
    const m = (g.two ? /^(-?\d+(?:\.\d+)?)\s*[\/\s]\s*(-?\d+(?:\.\d+)?)/ : /^(-?\d+(?:\.\d+)?)/).exec(after);
    const v = m && (g.two ? Number(m[1]) : inUnit(Number(m[1]), after.slice(m[0].length).trim(), g.unit));
    if (m && v !== null) out.push({ to: 'gauge', what: pair ? takenWords(g, taken, m[0], today) : `${g.name} ${g.two ? m[0] : v} ${g.unit}`.trim(), change: { do: 'markGauge', id: g.id, ...(g.two && !pair ? { byHour: true } : {}), mark: { day: pair ? taken.day : today, v, ...(g.two ? { w: Number(m[2]) } : {}), ...(pair ? { part: taken.part } : {}) } } });
  }
  else {
    // "睡了 7 小时", "体重 65.2", with or without the page for it begun already (plan-2.1.md K514).
    const blood = taken && numberOfDay(taken.rest);
    const said = blood?.w ? taken : null;
    const day = said ? blood : numberOfDay(line);
    const [name, unit] = day ? [strings.ui.gauges.usual[day.of].name, strings.ui.gauges.usual[day.of].unit] : ['', ''];
    const had = day && desk.gauges.find((x) => x.name === name);
    if (day && !had) out.push({ to: 'gauge', what: said ? takenWords({ name, unit }, said, day.said, today) : `${name} ${day.said} ${unit}`, change: { do: 'addGauge', name, unit, ...(day.w ? { two: true } : {}), mark: { day: said?.day ?? today, v: day.v, ...(day.w ? { w: day.w } : {}), ...(said ? { part: said.part } : {}) } } });
    else if (had && !!had.two === !!day.w) out.push({ to: 'gauge', what: `${name} ${day.of ? day.said : inUnit(day.v, 'kg', had.unit)} ${had.unit}`.trim(), change: { do: 'markGauge', id: had.id, ...(had.two && !said ? { byHour: true } : {}), mark: { day: said?.day ?? today, v: day.of ? day.v : inUnit(day.v, 'kg', had.unit), ...(day.w ? { w: day.w } : {}), ...(said ? { part: said.part } : {}) } } });
  }
  const mood = moodIn(line);
  if (mood) out.push({ to: 'mood', what: strings.ui.month.moods[mood - 1], change: { do: 'setMood', day: today, mood } });
  // "存 500 旅行" as well as "旅行存了 500".
  const saved = new RegExp(`^(?:又|再)?(?:存|攒)了?\\s*${NUM}\\s*(?:元|块钱?)?\\s*(?:到|进|给|去)?\\s*(.{1,30})$`).exec(line) ?? new RegExp(`^(?:put|add(?:ed)?|saved?) [$€£]?${NUM} (?:to|towards?|into|for) (?:the |my |a )?(.{1,30})$`, 'i').exec(line);
  const into = saved && desk.aims.find((x) => x.name.toLowerCase() === clean(saved[2]).toLowerCase());
  if (saved && into) out.push({ to: 'aim', what: `${into.name} +${saved[1]} ${into.unit}`.trim(), change: { do: 'addToAim', id: into.id, n: cents(saved[1]) } });
  const a = into ? undefined : named(desk.aims);
  const more = a && new RegExp(`^\\+?${NUM}`).exec(rest(a.name).replace(/^(?:又|再|已经)?(?:存|攒|加|做|完成)了?\s*/, ''));
  if (a && more) out.push({ to: 'aim', what: `${a.name} +${more[1]} ${a.unit}`.trim(), change: { do: 'addToAim', id: a.id, n: cents(more[1]) } });
  const done = /^(?:did|done:?|finished) (?=.)/i.exec(line)?.[0].length ?? 0;
  const now = low.replace(/^(?:今天|刚刚?|刚才)\s*/, '');
  const after = (name: string) => clean(now.slice(name.length));
  const undone = now.replace(/^(\S)了/, '$1');
  const did = (name: string) => (undone !== now && undone === name.toLowerCase()) || /^(?:$|做了|好了|完了|打卡|了|done|did|(?:了)?\s*\d+(?:\.\d+)?\s*(?:公里|千米|米|分钟|个?小时|次|个|组|页|圈|km|k|m|miles?|min(?:ute)?s?|hours?|reps?|pages?|times)$)/i.test(after(name)) || (done > 0 && low.slice(done) === name.toLowerCase());
  const doing = <T extends { name: string }>(list: readonly T[]) => [...list].filter((x) => now.startsWith(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0] ?? list.find((x) => undone !== now && x.name.toLowerCase() === undone) ?? (done ? list.find((x) => low.slice(done) === x.name.toLowerCase()) : undefined);
  // "跑了 5 公里" is the running.
  const far = /^(?:今天)?(\S)了\s*\d+(?:\.\d+)?\s*(?:公里|千米|米|分钟|个?小时|圈|页|组)$/.exec(line);
  const h = (far && habitsOn(desk.habits, today).find((x) => !x.done.includes(today) && [...x.name].length === 2 && x.name.startsWith(far[1]))) ?? doing(habitsOn(desk.habits, today).filter((x) => !x.done.includes(today)));
  if (h && (did(h.name) || far)) out.push({ to: 'habit', what: h.name, change: { do: 'tickHabit', id: h.id, day: today, done: true } });
  // "ran 5 km", "watered the plants": told as done, kept as to do.
  const base = (w: string) => ({ ran: 'run', swam: 'swim', took: 'take', did: 'do', fed: 'feed', swept: 'sweep', went: 'go', made: 'make', read: 'read', cut: 'cut' } as Record<string, string>)[w];
  const toldEn = /^(?:i )?([a-z]+)( .+)?$/.exec(now);
  const bases = toldEn ? [base(toldEn[1]), ...(/[a-z]{2}ed$/.test(toldEn[1]) ? [toldEn[1].slice(0, -2), toldEn[1].slice(0, -1), toldEn[1].slice(0, -3), toldEn[1].replace(/ied$/, 'y')] : [])].filter(Boolean).map((w) => w + (toldEn[2] ?? '').replace(/ today$/, '')) : [];
  const inPast = <T extends { name: string }>(list: readonly T[]) => list.find((x) => bases.some((b) => b === x.name.toLowerCase() || (b.startsWith(`${x.name.toLowerCase()} `) && /^\d+(?:\.\d+)? ?(?:km|k|m|miles?|min(?:ute)?s?|hours?|pages?|laps?)$/.test(b.slice(x.name.length + 1)))));
  const c = inPast(desk.chores.filter((x) => !x.done.includes(today))) ?? doing(desk.chores.filter((x) => !x.done.includes(today)));
  const hd = h ? undefined : inPast(habitsOn(desk.habits, today).filter((x) => !x.done.includes(today)));
  if (hd) out.push({ to: 'habit', what: hd.name, change: { do: 'tickHabit', id: hd.id, day: today, done: true } });
  if (c && (did(c.name) || inPast([c]))) out.push({ to: 'chore', what: c.name, change: { do: 'didChore', id: c.id, done: true } });
  if (/^(?:喝了?(?:一|1)?杯?水|a glass of water|drank water)$/i.test(line)) out.push({ to: 'water', what: `${(desk.water.days[today] ?? 0) + 1}/${desk.water.goal}`, change: { do: 'water', n: (desk.water.days[today] ?? 0) + 1 } });
  const drunk = /^(?:又?喝了?)([一两二三四五六\d])杯水$/.exec(line) ?? /^(?:drank|had) (?:(?:a|one|another|(\d)) (?:more )?)?(?:glass(?:es)?|cups?) of water$/i.exec(line);
  if (drunk) { const n = (desk.water.days[today] ?? 0) + (drunk[1] ? num(drunk[1]) : 1); out.push({ to: 'water', what: `${n}/${desk.water.goal}`, change: { do: 'water', n } }); }
  // "午饭 35 晚饭 60" too: a sum, a space, and the next thing.
  const parts = figures(line).split(/[,，;；、。]|(?<=[\u4e00-\u9fffa-z]\s?[$￥¥]?\d{1,6}(?:\.\d{1,2})?(?:元|块)?)\s+(?=[\u4e00-\u9fff]{1,8}\s*\d)/i).map((p) => p.trim()).filter(Boolean);
  const sums = parts.length > 1 && parts.length <= 12 ? parts.map((p) => moneyIn(p, desk, today)) : [];
  const money = sums.length && sums.every((s) => s) ? several(sums as Meant[]) : moneyIn(line, desk, today);
  const paid = paidBill(line, desk);
  const settled = settledIn(line, desk, today);
  const owed = paid || money ? null : toPay(line, today);
  if (owed) out.push(owed);
  if (paid) out.push(paid);
  else if (money) out.push(money);
  out.push(...settled);
  const none = /^(?:家里)?(?:没有?|缺|少)(.{1,12}?)了$/.exec(line) ?? /^(?:家里的?)?(.{1,12}?)(?:快)?(?:喝|用|吃)?(?:完|没|光)了$/.exec(line) ?? /^(?:the |our )?(.{2,30}?) (?:is|are|has|have) (?:all )?(?:finished|gone|run out)$/i.exec(line) ?? /^(?:we're |we are |I'm )?(?:running )?(?:low on|short of) (?!batter|time)(.{1,30})$/i.exec(line);
  const buy = /^(?:要买的?|还要买|需要买|记得买|顺便买|去买|(?:去)?超市买|买|(?:remember to |don't forget to )?buy\b(?! time\b)|need to buy\b)\s*(?:[:：]\s*)?(?!了|到|好|一送|单$|卖|房子?$|家$|手$|点$)(?:一?点(?!心)|一?些)?(.+)$/i.exec(line)
    // "pick up milk", not "pick up the kids".
    ?? ((m) => (m && m[1].split(/,| and /i).every((t) => aisleOf(clean(t)) !== 'other') ? m : null))(/^(?:grab|pick up|get|need to get|(?:we are |we're |we |I'm )?(?:ran |run |running |all )?out of|(?:we |I )?need(?= (?!to\b)))(?: some)? (.{1,60})$/i.exec(line))
    ?? /^(?:add|put) ()?(.{1,60}?) (?:to|on) (?:the |my )?(?:shopping |grocery )?list$/i.exec(line)?.filter((_, i) => i !== 1) as RegExpExecArray | undefined
    // What has run out, when it is something one buys.
    ?? (none && aisleOf(clean(none[1])) !== 'other' ? none : null);
  if (buy) buy[1] = buy[1].replace(/(^|,|\band )\s*(?:an?|some|the|my|our) (?=\S)/gi, '$1 ').replace(/\s+/g, ' ').trim();
  // Bought on a day to come, it waits for that day as a note.
  const for_ = new Date(`${today}T00:00:00`);
  if (buy && !/.还是./.test(buy[1]) && !money && !settled.length && !((writtenDay(line, for_) ?? daysSaid(line, for_)[0]?.day ?? feastNamed(line, today) ?? today) > today)) out.push({ to: 'buying', what: clean(buy[1].replace(/^(?:菜|东西)\s*[:：]/, '')), change: { do: 'addBuy', texts: splitBuy(buy[1].replace(/^(?:菜|东西)\s*[:：]/, ''), true).map((t) => clean(t).replace(/^(?:some|(?:一)?点(?!心)|(?:一)?些)\s*(?=\S)/i, '')).filter(Boolean) } });
  const put = /^(.{1,40}?)(?:放在了?|放到了?|收在了?|搁在了?|藏在了?)(.{1,40})$/.exec(line) ?? /^(?:the |my )?(.{1,40}?) (?:is|are) (?=(?:in|on|under|behind|beside|at|inside) (?!\d|(?:me|us|you|him|her|them|time|sale|fire|holiday)\b|(?:next |this )?(?:(?:mon|tues|wednes|thurs|fri|satur|sun)day|week|month|year|january|february|march|april|may|june|july|august|september|october|november|december|noon|night|the (?:morning|afternoon|evening))\b))(.{1,40})$/i.exec(line)
    ?? /^(?:I )?put (?:the |my )?(.{1,40}?) (?=(?:in|on|under|behind|beside|inside) (?!(?:the |my |our )?(?:(?:shopping |grocery |to-?do )?list|calendar|agenda|schedule|phone|website|site|page|slides?|deck|report|email|doc|table of contents)$))(.{1,40})$/i.exec(line)
    ?? /^(?!我|你|他|她|人|谁|会|开会|上课|考试|面试|比赛|聚餐|问题|关键|重点|原因)([^\d在正现存还不都好所潜实内外]{1,20})在(?!路上|网上|手上|心里|群里|线上|楼上|楼下|班上|晚上|早上)(.{1,20}?(?:里|上|下|格|层|抽屉|柜子|盒子|旁边|后面))$/.exec(line);
  // People, and what stands where it stands, are not lost things; neither is a heart that is put at rest.
  const lost = put && !/^(?:s?he|they|we|I|it|this|that|there|here|who|what|(?:.* )?(?:shop|store|cafe|hotel|restaurant|office|school|house|station|party|meeting|game|film|exam|class|event|answer|time))$|^把?心$/i.test(put[1].trim()) && !desk.people.some((x) => x.name.toLowerCase() === put[1].trim().toLowerCase()) && !/^at (?:work|home|school)$/i.test(put[2].trim());
  if (put && lost) { const [name, place] = [clean(put[1].replace(/^(?:我)?把(?=.)/, '')), clean(put[2])]; const had = desk.things.find((t) => t.name.toLowerCase() === name.toLowerCase()); if (name && place) out.push({ to: 'things', what: `${name} \u2192 ${place}`, change: { do: 'keepThing', thing: { ...(had ? { id: had.id, ...(had.to ? { to: had.to, since: had.since } : {}) } : {}), name: had?.name ?? name, place } } }); }
  // Lent out, and back again: the same page of things that says where they are.
  // "借给小王一把伞", and money lent, which waits on the same page (plan-2.1.md K496).
  const lentTo = /^(?:我)?(?:今天)?借给?了?\s*(?!我)(.{1,10}?)\s*(?:(?:[一两二三\d]|\s)\s*[把本件个台辆双支条张副盒套部只块](?!钱)\s*(.{1,30})|(\d{1,7})\s*(?:元|块钱?)?)$/.exec(/借给/.test(line) ? line : '') ?? /^(?:I )?lent (.{1,20}?) ()[$€£]?(\d{1,7})(?: dollars?| bucks)?$/i.exec(line);
  if (lentTo) {
    const [to, name] = [clean(lentTo[1]), lentTo[2] ? clean(lentTo[2]) : `${strings.ui.oneLine.cash} ${lentTo[3]}`];
    const had = desk.things.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (name && to) out.push({ to: 'lent', what: `${name} \u2192 ${to}`, change: { do: 'keepThing', thing: { ...(had ? { id: had.id } : {}), name: had?.name ?? name, place: had?.place ?? '', to, since: today } } });
  }
  // "小王欠我 50", "Tom owes me 20": the same as money lent (plan-2.1.md K516).
  const owes = lentTo ? null : /^(.{1,10}?)(?:还)?(?:欠了?我|(?:跟|向|找)我借了?|借了我)\s*(\d{1,7})\s*(?:元|块钱?)?$/.exec(line) ?? /^(.{1,20}?) (?:owes me|borrowed) [$€£]?(\d{1,7})(?: dollars?| bucks)?(?: from me)?$/i.exec(line);
  if (owes) out.push({ to: 'lent', what: `${strings.ui.oneLine.cash} ${owes[2]} \u2192 ${clean(owes[1])}`, change: { do: 'keepThing', thing: { name: `${strings.ui.oneLine.cash} ${owes[2]}`, place: '', to: clean(owes[1]), since: today } } });
  const goal = aimIn(line, desk, today);
  if (goal) out.push(goal);
  const lent = lentTo ? null : /^(.{1,30}?)借给了?\s*(.{1,20}?)了?$/.exec(line) ?? /^(?:I )?lent (?:the |my )?(.{1,30}?) to (.{1,20})$/i.exec(line);
  const gave = lent ? null : /^(?:I )?lent (.{1,20}?) (?:the|my|a|an) (.{1,30})$/i.exec(line);
  if (lent || gave) {
    const [name, to] = lent ? [clean(lent[1].replace(/^把/, '')), clean(lent[2])] : [clean(gave![2]), clean(gave![1])];
    const had = desk.things.find((t) => t.name.toLowerCase() === name.toLowerCase());
    if (name && to) out.push({ to: 'lent', what: `${name} \u2192 ${to}`, change: { do: 'keepThing', thing: { ...(had ? { id: had.id } : {}), name: had?.name ?? name, place: had?.place ?? '', to, since: today } } });
  }
  const back = /^(.{1,30}?)(?:已经)?(?:还了|还回来了|拿回来了|还给我了)$/.exec(line) ?? /^(?:the |my )?(.{1,30}?) (?:is|came) back$/i.exec(line) ?? /^.{1,20}? (?:returned|gave back|brought back) (?:the |my )?(.{1,30})$/i.exec(line);
  const who = desk.things.filter((t) => t.to && low.startsWith(t.to.toLowerCase()));
  const said = who.length ? /^(?:已经)?(?:把)?(.{0,20}?)还(?:给我)?(?:回来)?了?\s*(.{0,20}?)(?:元|块钱?)?了?$/.exec(rest(who[0].to!)) ?? /^ ?(?:returned|gave back|brought back|paid back) ?(?:the |my )?(.{0,30})$/i.exec(rest(who[0].to!)) : null;
  const which = said ? clean(`${said[1] ?? ''}${said[2] ?? ''}`).toLowerCase() : '';
  const home = (back && desk.things.find((t) => t.to && t.name.toLowerCase() === clean(back[1]).toLowerCase())) || (said ? (which ? who.find((t) => t.name.toLowerCase().includes(which)) : who.length === 1 ? who[0] : undefined) : undefined);
  if (home) out.push({ to: 'back', what: home.name, change: home.place ? { do: 'keepThing', thing: { id: home.id, name: home.name, place: home.place } } : { do: 'dropThing', id: home.id } });
  const at = /^(?:(?:今天)?读|看)?\s*(?:《(.{1,80})》|(.{1,80}?))\s*(?:读到|看到|到)了?第?\s*(\d{1,5})\s*页$/.exec(line) ?? /^(?:今天)?(?:读到|看到)?\s*(?:《(.{1,80})》|(.{1,80}?))\s*的?\s*第?\s*(\d{1,5})\s*页$/.exec(line) ?? /^(?:read )?()(.{1,80}?),? (?:up to |to |at |on )?(?:page|p\.?) ?(\d{1,5})$/i.exec(line);
  const open = at && desk.reading.find((b) => b.title.toLowerCase() === clean(at[1] || at[2]).toLowerCase());
  if (open && Number(at[3]) > 0) out.push({ to: 'page', what: `${open.title} ${at[3]}`, change: { do: 'editBook', id: open.id, patch: { page: Number(at[3]), ...(open.state === 'want' ? { state: 'now' as const } : {}) } } });
  const born = /^(.{1,30}?)(?:的)?\s*(\d{1,2})\s*月\s*(\d{1,2})\s*[日号]?\s*(?:的)?(?:过)?生日$/.exec(line) ?? /^(.{1,30}?)(?:的)?生日\s*(?:是|在)?\s*(\d{1,2})\s*[月\/.-]\s*(\d{1,2})\s*[日号]?$/.exec(line) ?? /^(.{1,30}?)[’']s birthday (?:is )?(?:on )?(\d{1,2})[\/.-](\d{1,2})$/i.exec(line);
  if (born && Number(born[2]) >= 1 && Number(born[2]) <= 12 && Number(born[3]) >= 1 && Number(born[3]) <= 31) {
    const name = clean(born[1]);
    const had = desk.people.find((p) => p.name === name);
    const day = `${born[2].padStart(2, '0')}-${born[3].padStart(2, '0')}`;
    out.push({ to: 'people', what: `${name} ${day}`, change: { do: 'keepPerson', ...(had ? { id: had.id, ...(had.note ? { note: had.note } : {}) } : {}), name, born: day, every: had?.every ?? 0 } });
  }
  const bornOn = born ? null : /^(.{1,30}?)[’']s birthday(?: is)?(?: on)?:? (.{3,20})$/i.exec(line);
  const bornDay = bornOn && /[a-z]{3}/i.test(bornOn[2]) ? dateIn(bornOn[2], today, 0) : null;
  if (bornOn && bornDay) {
    const had = desk.people.find((p) => p.name === bornOn[1]);
    out.push({ to: 'people', what: `${bornOn[1]} ${bornDay.slice(5)}`, change: { do: 'keepPerson', ...(had ? { id: had.id, ...(had.note ? { note: had.note } : {}) } : {}), name: bornOn[1], born: bornDay.slice(5), every: had?.every ?? 0 } });
  }
  const known = aboutPerson(line, desk);
  if (known) out.push(known);
  const ended = /^(?:读完了?|看完了?|finished(?: reading)?)\s*(.{1,80})$/i.exec(line);
  const ends = /^《?(.{1,80}?)》?(?:读|看)完了$/.exec(line);
  const over = (ended ?? ends) && desk.reading.find((b) => b.state !== 'done' && b.title.toLowerCase() === clean((ended ?? ends)![1]).toLowerCase());
  if (over) out.push({ to: 'reading', what: over.title, change: { do: 'editBook', id: over.id, patch: { state: 'done' } } });
  const book = over ? null : /^(想看|想读|在看|在读|读完了?|看完了?)\s*《(.{1,80})》$/.exec(line) ?? /^(want to read|reading|finished reading) ["“]?(.{1,80}?)["”]?$/i.exec(line);
  if (book) { const state = /想|want/i.test(book[1]) ? 'want' : /完|finished/i.test(book[1]) ? 'done' : 'now'; const had = desk.reading.find((b) => b.title.toLowerCase() === book[2].toLowerCase()); out.push({ to: 'reading', what: book[2], change: had ? { do: 'editBook', id: had.id, patch: { state } } : { do: 'addBook', title: book[2], state } }); }
  const between = spanned(line, desk, today);
  return [...(between.length ? between : again(line, desk, today)), ...out].filter((m) => !(['buying', 'lent', 'things', 'chores'] as string[]).includes(m.to) || !m.what.split(/ → |，|、|, /).some((part) => UNKNOWN.test(part.trim())));
}

const EVERY = /每|工作日|周末|(?:周|星期|礼拜)[一二三四五六日天]\s*(?:到|至|[-~])|\b(?:every|each|weekdays?|weekends?|daily|(?:mon|tues|wednes|thurs|fri|satur|sun)days)\b/i;
/** The day as it stands in the line, taken out of what is written in the plan. */
const DAY_WORDS = /(?:\d{4}[-/.年]\s*)?\d{1,2}\s*(?:[-/.]|月)\s*\d{1,2}\s*[日号]?|\d{1,2}\s*号|\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4})?|\b\d{1,2}(?:st|nd|rd|th)? (?:of )?(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b/gi;
/** From one hour to another (plan-2.1.md K495): in the times of every week when it comes round, and in that day's plan when it is once. */
function spanned(line: string, desk: Desk, today: string): Meant[] {
  const span = spanIn(line);
  if (!span) return [];
  const hours = `${span.at}\u2013${span.to}`;
  if (EVERY.test(span.rest)) {
    const got = fixedLines(line).got.filter((f) => !desk.weekly.list.some((x) => x.at === f.at && x.text === f.text && x.days.join() === f.days.join()));
    return got.length && desk.weekly.list.length + got.length <= WEEKLY_MOST ? [{ to: 'weekly', what: `${got[0].text} ${hours}`, change: { do: 'setWeekly', list: [...desk.weekly.list, ...got] } }] : [];
  }
  const now = new Date(`${today}T00:00:00`);
  const said = daysSaid(span.rest, now);
  const day = said[0]?.day ?? writtenDay(span.rest, now) ?? today;
  const words = (said.length ? said.reduce((s, d) => s.replace(d.said, ' '), span.rest) : span.rest.replace(DAY_WORDS, ' ')).replace(/\s+/g, ' ');
  const text = [...bare(words)].slice(0, BLOCK_CHARS).join('');
  const had = desk.plan[day] ?? [];
  if (!text || day < today || /昨天|昨晚|前天|上(?:个)?(?:周|星期|月)|\b(?:yesterday|last (?:night|week|month|\w+day))\b/i.test(line) || had.length >= BLOCKS_MAX) return [];
  return [{ to: 'plan', what: `${text} ${day === today ? '' : `${day.slice(5)} `}${hours}`, change: { do: 'planDay', day, blocks: [...had, { at: span.at, to: span.to, text }].sort((a, b) => a.at.localeCompare(b.at)) } }];
}

const HAN_N: Record<string, number> = { 一: 1, 两: 2, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 半: 0.5 };
const num = (s: string | undefined) => (s ? HAN_N[s] ?? Number(s) : 1);
const [HAN_WEEK, EN_WEEK] = ['一二三四五六日', ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']];
export const LONG_ZH = '(?:(?:(?:\\d+(?:\\.\\d+)?|[一两二三四五六七八九十]{1,3})\\s*个?半?|半个?)\\s*(?:小时|钟头)半?(?:零?\\s*(?:\\d{1,2}|[一二三四五六七八九十]{1,3})\\s*分钟?)?|(?:\\d{1,4}|[一两二三四五六七八九十]{1,3})\\s*分钟|[一两二三]刻钟)';
export const LONG_EN = '(?:half an hour|(?:a )?quarter of an hour|(?:\\d+(?:\\.\\d+)?|an?|one|two|three) ?(?:hours?|hrs?|h)\\b(?:(?: and)? (?:a half|\\d{1,2} ?(?:minutes?|mins?|m)\\b))?|\\d{1,4} ?(?:minutes?|mins?|m)\\b)';
/** How many minutes "一个半小时", "三刻钟", "1.5 hours" or "an hour and a half" is (plan-2.1.md K530). */
export function minutesIn(said: string): number {
  const n = (s: string) => (/\d/.test(s) ? Number(s) : hanSum(s));
  if (/[小钟分]/.test(said)) {
    const quarter = /^([一两二三])刻钟$/.exec(said);
    if (quarter) return n(quarter[1]) * 15;
    const h = /^(半)?(?:([\d.]+|[一两二三四五六七八九十]+))?\s*个?(半)?\s*(?:小时|钟头)(半)?/.exec(said);
    const m = /([\d]+|[一两二三四五六七八九十]+)\s*分钟?$/.exec(said);
    return (h ? (h[2] ? n(h[2]) * 60 : 0) + (h[1] || h[3] || h[4] ? 30 : 0) : 0) + (m ? n(m[1]) : 0);
  }
  if (/^half an hour$/i.test(said)) return 30;
  if (/quarter of an hour$/i.test(said)) return 15;
  const h = /^([\d.]+|an?|one|two|three) ?h/i.exec(said);
  const m = /(\d{1,4}) ?m\w*$/i.exec(said);
  return (h ? (/\d/.test(h[1]) ? Number(h[1]) : { two: 2, three: 3 }[h[1].toLowerCase()] ?? 1) * 60 : 0) + (/half$/i.test(said) ? 30 : 0) + (m ? Number(m[1]) : 0);
}
/** What comes round again, and a clock for a while (plan-2.1.md K412). */
function again(line: string, desk: Desk, today: string): Meant[] {
  if (/多少|什么时候|几点|[?？]$|^(?:how|what|when|where|why|is|do|does)\b/i.test(line)) return [];
  const after = new RegExp(`^(?:提醒我)?(?:再?过)?\\s*(${LONG_ZH})(?:(?:以后|之后|后)(?:再|就)?(?:叫我|提醒我|记得)?|的?(?:倒计时|计时))[\\s,，]*(.{0,30})$`).exec(line) ?? new RegExp(`^再?过\\s*(${LONG_ZH})\\s*(?:叫我|提醒我|记得)?\\s*(.{0,30})$`).exec(line)
    ?? new RegExp(`^(?:(?:remind me )?(?:in|after) |timer (?:for )?|set a timer for )(${LONG_EN})(?:,? (?:for |to |remind me to )?(.{1,40}))?$`, 'i').exec(line) ?? new RegExp(`^(${LONG_EN}) (?:later|from now),? (?:remind me to )?(.{1,40})$`, 'i').exec(line);
  // "turn off the oven in 20 minutes" the other way round.
  const late = after ? null : new RegExp(`^(?:remind me to )?(.{2,40}?) in (${LONG_EN})$`, 'i').exec(line) ?? new RegExp(`^(?:提醒我)(.{1,20}?)[,，\\s]*(${LONG_ZH})(?:以后|之后|后)$`).exec(line);
  const t = after ? [after[0], after[1], after[2]] : late && !/\b(?:finish|done|read|walk|ran|run|made|it|did|cook|learn)\b/i.test(late[1]) ? [late[0], late[2], late[1]] : null;
  const plain = t ? null : /^(?:倒计时|计时|定时)\s*(\d{1,4}|[一两二三四五六半])\s*个?(分钟|小时)$/.exec(line) ?? /^(\d{1,4})[ -]?(min|minute|h|hour)s? timer$/i.exec(line);
  if (plain) {
    const minutes = num(plain[1]) * (/小时|^h/i.test(plain[2]) ? 60 : 1);
    if (minutes > 0 && minutes <= 1440) return [{ to: 'timers', what: `${minutes}′`, change: { do: 'startTimer', name: '', minutes } }];
  }
  if (t) {
    const minutes = Math.round(minutesIn(t[1]));
    const name = [...clean(t[2] ?? '')].slice(0, 20).join('');
    if (minutes > 0 && minutes <= 1440) return [{ to: 'timers', what: `${minutes}′ ${name}`.trim(), change: { do: 'startTimer', name, minutes } }];
  }
  const ORD = '(\\d{1,2})(?:st|nd|rd|th)?';
  const front = line.replace(/^([^每].{0,30}?)\s*每(?:个)?月\s*(\d{1,2})\s*[日号]\s*(.{0,20})$/, (_, a: string, d: string, z: string) => `每月${d}号 ${a} ${z.replace(/^(?:要)?(?:交|付|还|缴)(?!通)\s*/, '')}`.trim())
    .replace(new RegExp(`^(.{1,60}?),? (?:(?:on )?(?:the )?${ORD} (?:of )?(?:every|each) month|(?:every|each) month on (?:the )?${ORD}|monthly on (?:the )?${ORD})$`, 'i'), (_, t: string, x?: string, y?: string, z?: string) => `every month on the ${x ?? y ?? z} ${t}`);
  const b = /^每(?:个)?月\s*(\d{1,2})\s*[日号]\s*(.{1,40})$/.exec(front) ?? /^(?:on )?(?:the )?(?:every month on the )?(\d{1,2})(?:st|nd|rd|th)?(?: of (?:every|each) month)?[:,]? (.{1,60})$/i.exec(/^(?:every month on|(?:on )?the \d{1,2}(?:st|nd|rd|th)? of (?:every|each) month)/i.test(front) ? front : '');
  if (b && Number(b[1]) >= 1 && Number(b[1]) <= 31) {
    const sum = new RegExp(`(?:[￥¥$€£]\\s*)?${NUM}\\s*(?:元|块钱?|圆|dollars?|yuan)?$`, 'i').exec(b[2]);
    const text = clean((sum ? b[2].slice(0, sum.index) : b[2]).replace(/^(?:要)?(?:交|付|还|缴)(?!通)|^pay (?:the |my )?/i, ''));
    const on = Number(b[1]);
    const [y, m] = today.split('-').map(Number);
    const at = (months: number) => { const last = new Date(Date.UTC(y, m + months, 0)).getUTCDate(); return new Date(Date.UTC(y, m - 1 + months, Math.min(on, last))).toISOString().slice(0, 10); };
    if (text) return [{ to: 'bills', what: `${text}${sum ? ` ${sum[1]}` : ''}`, change: { do: 'keepDue', due: { text, day: at(0) >= today ? at(0) : at(1), every: 'month', on, before: 3, ...(sum ? { sum: cents(sum[1]) } : {}) } } }];
  }
  const days = daysOver(line);
  if (days) {
    const hour = timeIn(days.said.replace(/\s+/g, ' ').replace(/(\bat \d{1,2}) (?:every )?(night|evening|morning)\b/i, '$2 $1').trim());
    // "bed at 11 every night" is 23:00, and "stretch every morning at 6" is not 18:00.
    const shift = !hour || /\b[ap]m\b/i.test(line) ? 0 : /\bevery (?:night|evening)\b/i.test(line) && hour >= '05:00' && hour < '12:00' ? 12 : /\b(?:every|each|in the) mornings?\b/i.test(line) && hour >= '13:00' ? -12 : 0;
    const at = hour === '12:00' && /\b(?:every|each) night\b/i.test(line) ? '23:59' : hour && shift ? `${String(Number(hour.slice(0, 2)) + shift).padStart(2, '0')}${hour.slice(2)}` : hour;
    const name = clean(days.rest.replace(HOUR, ' ').replace(/^\s*(?:都?要|to |please )|\s+(?:at|on|in the)\s*$/i, '').replace(/\s+/g, ' '));
    if (name && [...name].length <= 40 && !desk.habits.some((h) => h.name === name)) return [{ to: 'habits', what: `${name}${at ? ` ${at}` : ''}`, change: { do: 'addHabit', name, on: days.on, ...(at ? { at } : {}) } }];
  }
  // A day of every year, by either calendar.
  const moon = /每年|生日|忌日|纪念/.test(line) ? lunarIn(line) : null;
  const yearly = moon ? null : /^(.{0,30}?)\s*每年(?:的)?\s*(\d{1,2}\s*[月/.-]\s*\d{1,2}\s*[日号]?)\s*(.{0,30})$/.exec(line) ?? /^(.{1,40}?),? every (?:year on )?((?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2})(?:st|nd|rd|th)?()$/i.exec(line);
  const yearDay = moon ? nextLunar({ ...moon, leap: false }, today) : yearly ? dateIn(yearly[2], today, 0) : null;
  const ofYear = moon ? clean(line.replace(moon.said, ' ').replace(/每年(?:的)?/, ' ').replace(/\s*是\s*$/, '').replace(/\s+/g, ' ')) : yearly ? clean(`${yearly[1]}${yearly[3]}`) : '';
  // Paid once a year: a bill, with what it comes to (plan-2.1.md K512).
  const dear = /^(?:要)?(?:交|付|还|缴)(?!通)|(?:保费|保险|年费|税|学费|会员)|^(?:pay|renew) |\b(?:insurance|membership|subscription|tax|rego|fee)\b/i;
  const costs = new RegExp(`(?:[￥¥$€£]\\s*)?${NUM}\\s*(?:元|块钱?)?$`).exec(ofYear);
  if (yearDay && !moon && ofYear && dear.test(ofYear)) {
    const text = clean((costs ? ofYear.slice(0, costs.index) : ofYear).replace(/^(?:要)?(?:交|付|还|缴)(?!通)|^pay (?:the |my )?/i, ''));
    if (text) return [{ to: 'billYear', what: `${text}${costs ? ` ${costs[1]}` : ''} ${yearDay.slice(5)}`, change: { do: 'keepDue', due: { text, day: yearDay, every: 'year', before: 7, ...(costs ? { sum: cents(costs[1]) } : {}) } } }];
  }
  if (yearDay && ofYear && !desk.counts.some((x) => x.name === ofYear)) return [{ to: 'counts', what: `${ofYear} ${moon ? moon.said : yearDay.slice(5)}`, change: { do: 'addCount', name: ofYear, day: yearDay, yearly: true, ...(moon ? { lunar: true } : {}) } }];
  // "Netflix 15.99 every month", with no day: a bill from today on.
  const each = /^(.{1,40}?)\s*[￥¥$€£]?(\d{1,6}(?:\.\d{1,2})?)\s*(?:元|块钱?)?[\s,，]*(?:每(?:个)?月|(?:every|each|a|per) month|monthly)$/i.exec(line) ?? /^每(?:个)?月\s*(\D{1,30}?)\s*[￥¥]?(\d{1,6}(?:\.\d{1,2})?)\s*(?:元|块钱?)?$/.exec(line);
  if (each && !/存|攒|工资|薪|收入|^[跑读看写走游做]|\b(?:save|saving|salary|wages?|earn|get|run|read|walk|swim|write|do)\b/i.test(each[1])) {
    const text = clean(each[1].replace(/^(?:要)?(?:交|付|还|缴)(?!通)|^pay (?:the |my )?/i, ''));
    if (text && Number(each[2]) > 0) return [{ to: 'bills', what: `${text} ${each[2]} ${today.slice(5)}`, change: { do: 'keepDue', due: { text, day: today, every: 'month', on: Number(today.slice(8)), before: 3, sum: cents(each[2]) } } }];
  }
  const often = timesOver(line);
  if (often) {
    const name = clean(often.name.replace(/一次/, '').replace(/\s+/g, ' '));
    if (name && !desk.chores.some((x) => x.name === name)) return [{ to: 'chores', what: `${name}${strings.ui.answers.and}${fill(strings.ui.chores.every, { n: String(often.every) })}`, change: { do: 'addChore', name, every: often.every } }];
  }
  return [];
}

const HOUR = /(?:早上|上午|中午|下午|傍晚|晚上|夜里)?\s*(?:\d{1,2}:\d{2}|\d{1,2}\s*点(?:半|\d{1,2}分?)?|[一二两三四五六七八九十]{1,2}点半?)|(?:早上|上午|中午|下午|傍晚|晚上|夜里)|(?:\bat )?\b\d{1,2}(?::\d{2})? ?(?:am|pm)\b|\bat \d{1,2}(?::\d{2})?\b/gi;
const DAY_EN = '(?:mon|tues|wednes|thurs|fri|satur|sun)day';
const EVERY_WEEK = /每(?:个)?(?:周|星期|礼拜)\s*([一二三四五六日天](?:\s*[、,和及与]?\s*(?:周|星期|礼拜)?[一二三四五六日天])*)(?:\s*(?:到|至|-)\s*(?:周|星期|礼拜)?([一二三四五六日天]))?/;
const EVERY_EN = new RegExp(`\\b(?:(?:every|each) (${DAY_EN}(?:(?:, ?| and | & |, and )${DAY_EN})*)|on (${DAY_EN}s(?:(?:, ?| and | & |, and )${DAY_EN}s)*))\\b`, 'i');
/** Which days of the week something comes round on (plan-2.1.md K499), what is left of the line, and the line with its hour as one says it. */
function daysOver(line: string): { on: number[]; rest: string; said: string } | null {
  const hit = (m: RegExpExecArray, on: number[], part = ''): { on: number[]; rest: string; said: string } => { const [a, b] = [line.slice(0, m.index), line.slice(m.index + m[0].length)]; return { on, rest: `${a} ${b}`, said: `${a} ${part}${b}` }; };
  const dayOf = (c: string) => HAN_WEEK.indexOf(c === '天' ? '日' : c);
  const zh = EVERY_WEEK.exec(line);
  if (zh) {
    const on = [...zh[1]].map(dayOf).filter((d) => d >= 0);
    if (zh[2]) for (let d = on.at(-1)!; d !== dayOf(zh[2]);) on.push(d = (d + 1) % 7);
    return hit(zh, [...new Set(on)].sort());
  }
  // "every Mon Wed Fri" in full.
  const short = /\b(?:every|each) (?:(?:mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)(?:day)?\b(?:,? (?:and |& )?|\/)?)+/i.exec(line);
  if (short && !EVERY_EN.test(line)) return daysOver(line.replace(short[0], `${short[0].trim().slice(0, 6).trim()} ${[...short[0].slice(5).matchAll(/\b(mon|tue|wed|thu|fri|sat|sun)/gi)].map((d) => EN_WEEK.find((w) => w.startsWith(d[1].toLowerCase()))!).join(' and ')} `).trim());
  const en = EVERY_EN.exec(line);
  if (en) return hit(en, [...new Set((en[1] ?? en[2]).toLowerCase().match(new RegExp(DAY_EN, 'g'))!.map((d) => EN_WEEK.indexOf(d)))].sort());
  const work = /每(?:个)?工作日|^工作日|\b(?:every weekday|(?:on )?weekdays)\b/i.exec(line);
  if (work) return hit(work, [0, 1, 2, 3, 4]);
  const end = /每(?:个)?(?:周末|星期末)|\b(?:every weekend|(?:on )?weekends)\b/i.exec(line);
  if (end) return hit(end, [5, 6]);
  const all = /每天|每日|(?<![今明后昨前一])天天(?!气)|每(?:天)?(晚|早)上?|\b(?:every day|daily$|every (morning|night|evening))\b/i.exec(line);
  return all ? hit(all, [0, 1, 2, 3, 4, 5, 6], all[1] ? `${all[1]}上` : /night|evening/i.test(all[2] ?? '') ? 'evening ' : '') : null;
}
const N_OF = '(\\d{1,3}|[两二三四五六七八九十])';
/** Every so many days (plan-2.1.md K499): "每两周换床单", "三天浇一次花", "every other week". */
function timesOver(typed: string): { every: number; name: string } | null {
  const long = (of: string) => (/天|日|^d/i.test(of) ? 1 : /周|星期|^w/i.test(of) ? 7 : /季|^q/i.test(of) ? 91 : /半年/.test(of) ? 182 : /年|^y/i.test(of) ? 365 : 30);
  const n = (s: string | undefined) => (s === '十' ? 10 : s && '七八九'.includes(s) ? '七八九'.indexOf(s) + 7 : num(s));
  const ok = (every: number, name: string) => (every > 1 && every <= 730 && name.trim() && [...name.trim()].length <= 40 ? { every: Math.round(every), name } : null);
  const line = typed.replace(/(?<=\bevery )(two|three|four|six|ten)(?= (?:day|week|month|year)s\b)/i, (w) => String({ two: 2, three: 3, four: 4, six: 6, ten: 10 }[w.toLowerCase()]));
  const fortnight = /每?隔(?:一)?(?:周|个?星期)(?![一二三四五六日天])|\b(?:every fortnight|fortnightly)\b/i.exec(line);
  if (fortnight) return ok(14, `${line.slice(0, fortnight.index)} ${line.slice(fortnight.index + fortnight[0].length)}`);
  const other = /(?:每)?隔(?:一)?天|\bevery other (day|week|month)\b/i.exec(line);
  if (other) return ok(other[1] ? 2 * long(other[1]) : 2, `${line.slice(0, other.index)} ${line.slice(other.index + other[0].length)}`);
  const m = new RegExp(`每(?:隔)?\\s*${N_OF}?\\s*个?(天|周|星期|月|季度?|半年|年)(?![一二三四五六日天末\\d])(?:要?做?一次)?|\\bevery (?:(\\d{1,3}) )?(days?|weeks?|months?|quarters?|years?)\\b`, 'i').exec(line);
  if (m) return ok(n(m[1] ?? m[3]) * long(m[2] ?? m[4]), `${line.slice(0, m.index)} ${line.slice(m.index + m[0].length)}`);
  const once = new RegExp(`^${N_OF}\\s*个?(天|周|星期|月|年)(\\S{1,6}?)[一1]次(.{0,20})$`).exec(line);
  return once ? ok(n(once[1]) * long(once[2]), once[3] + once[4]) : null;
}

/** The day and the hour a note speaks of, "tomorrow 3pm" or "周五交": an hour by itself is today's. `words`: how one says today, tomorrow and the day after. */
export function whenSaid(line: string, now: Date, words: readonly (readonly string[])[]): { due?: string; at?: string } {
  // When a shop shuts is worth knowing, and nothing to be reminded of.
  if (/(?:关门|打烊|开门|营业)\s*$|\b(?:closes|opens|shuts|is open)\b/i.test(line)) return {};
  // "7/1 at 14:20" may be in January or in July: without a day the hour would be today's.
  if (!/[\u4e00-\u9fff]/.test(line) && slashDay(line, now) === 'either') return {};
  let at = timeIn(line);
  const said = words.flatMap((w, i) => (w.some((x) => line.toLowerCase().includes(x)) ? [i] : []));
  const after = (n: number) => { const d = new Date(now); d.setDate(d.getDate() + n); return localDay(d); };
  const moon = lunarIn(line);
  const day = (moon ? nextLunar({ ...moon, leap: false }, after(0)) : undefined) ?? daysSaid(line, now, true)[0]?.day ?? (said.length ? after(said.at(-1)!) : undefined) ?? writtenDay(line, now) ?? (/快乐|\bhappy\b/i.test(line) ? undefined : feastNamed(line, localDay(now)) ?? undefined) ?? (at ? after(0) : undefined);
  let due = day && at && smallHours(line, at) ? addDays(day, 1) : day;
  // An hour gone by today is the next one there is (plan-2.1.md K503): tonight for "8点" said in the afternoon, else tomorrow; "周五 9 点" on a Friday evening is next Friday's.
  const today = after(0);
  if (due === today && at && momentOf(due, at) <= now.getTime() && !writtenDay(line, now) && !/今|刚|早上.*了|\b(?:today|tonight|this (?:morning|afternoon|evening))\b/i.test(line)) {
    const later = at < '12:00' ? `${Number(at.slice(0, 2)) + 12}${at.slice(2)}` : null;
    const weekday = /(?:周|星期|礼拜)[一二三四五六日天]|\b(?:mon|tue|wed|thu|fri|sat|sun)/i.test(line);
    if (!weekday && later && /(?<![早上午晨晚夜]\s*)(?:\d|[七八九十])\s*点/.test(line) && !/起床|早饭|早餐|上班|上学|升旗/.test(line) && momentOf(due, later) > now.getTime()) at = later;
    else due = addDays(due, weekday ? 7 : 1);
  }
  return { ...(due ? { due } : {}), ...(at ? { at } : {}) };
}
