import { askDesk, feastNamed } from './asks';
import { nextOf } from './counts';
import { askBooks } from './asksbooks';
import { askLists } from './asklists';
import { askSums } from './asksums';
import { convert, UNITS, type Kind } from './convert';
import type { Desk } from './desk';
import { money } from './echo';
import { fill, locale, strings } from './i18n';
import { birthdayIn } from './people';
import { isIn, kindOf } from './purse';
import { lentFor } from './things';
import { reckon, saidSum } from './reckon';
import { daysSaid, writtenDay } from './saiddays';
import { timeThere } from './zones';

/**
 * What a typed question comes to, told at once (plan-2.1.md K412): a sum, a measure in other units, how long until a day and what day of the
 * week it is, the time where somebody is. Worked out here, asked of nobody. Pure.
 */
/** What a phone that may see the notes and the plan is told (plan-2.1.md K498): nothing of money, nor where things are. */
export const FOR_PHONES: readonly Answer['of'][] = ['sum', 'unit', 'until', 'since', 'day', 'time', 'now', 'set', 'setNow', 'lunar', 'last', 'lastNow', 'gauge', 'page', 'water', 'eat', 'tip', 'each', 'tall', 'age', 'between', 'agenda', 'agendaMore', 'free', 'clock', 'toBuy', 'noBuy', 'books', 'streak', 'notYet', 'cook', 'needs', 'dish', 'homework', 'noHomework', 'homeworkNone', 'toBring', 'noBring'];
/** The page an answer was found on, by the finder's ids (plan-2.1.md K521): a click opens it. What was only worked out has none, and is copied. */
export const PAGE_OF: Partial<Record<Answer['of'], string>> = {
  place: 'things', lent: 'things', lentNow: 'things', lentOut: 'things', noLent: 'things', owed: 'split', even: 'split', cook: 'recipes', needs: 'recipes', dish: 'recipes', toBuy: 'buying', noBuy: 'buying', toPay: 'dues', noPay: 'dues', bill: 'dues',
  spent: 'purse', spentOn: 'purse', came: 'purse', spentOnWhat: 'purse', spentNone: 'purse', spentMonth: 'purse', spentNoMonth: 'purse', gauge: 'gauges', aim: 'aims', aimDone: 'aims', page: 'reading', books: 'reading',
  water: 'daylog', eat: 'meals', agenda: 'dayPlan', agendaMore: 'dayPlan', free: 'dayPlan', spoke: 'people', spokeNow: 'people', streak: 'habits', notYet: 'habits', moodWas: 'daylog',
  pillTaken: 'pills', pillNot: 'pills', pillNext: 'pills', pillTakenNext: 'pills', pillsTaken: 'pills', pillsNot: 'pills', pillsLeft: 'pills', pillUnknown: 'pills', orderedAll: 'bookings', pillLeft: 'pills', stockLeft: 'stock', visitNext: 'visits', owes: 'receipts', owesAll: 'receipts', ordered: 'bookings', homework: 'homework', noHomework: 'homework', homeworkNone: 'homework', toBring: 'homework', noBring: 'homework',
};
/** Whether something is asked: "5 公里" by itself may well be a note, "5 公里是多少" is a question. */
export const isAsked = (line: string): boolean => /[?？]|多少|几|哪|什么|啥|有空|有安排|什么时候|多久|等于|今天农历|\d\s*[+*×÷]\s*\d|谁|呢$|吗$|了没有?$|清单|\b(?:what|when|where|how|who|whose|am I|did I|streak|list)\b/i.test(line) || saidSum(line) !== null;
/** An answer in words, its day written out. */
export const answerSaid = (a: Answer): string => fill(strings.ui.answers[a.of], { ...a.with, ...(a.with.to && /^\d{4}-\d\d-\d\d$/.test(a.with.to) ? { to: new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${a.with.to}T00:00:00Z`)) } : {}), ...(a.with.day ? { day: new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', timeZone: 'UTC' }).format(new Date(`${a.with.day}T00:00:00Z`)) } : {}) });
export const unitSaid = (kind: Kind, id: string): string => (strings.ui.convert.units[kind] as Record<string, string>)[id];
export type Answer = { of: 'sum' | 'unit' | 'until' | 'since' | 'day' | 'time' | 'place' | 'lent' | 'spent' | 'spentOn' | 'now' | 'lentNow' | 'set' | 'setNow' | 'lunar' | 'last' | 'lastNow' | 'gauge' | 'aim' | 'aimDone' | 'page' | 'water' | 'bill' | 'came' | 'spoke' | 'spokeNow' | 'eat' | 'tip' | 'each' | 'tall' | 'age' | 'between' | 'agenda' | 'agendaMore' | 'free' | 'about' | 'clock' | 'toBuy' | 'noBuy' | 'owed' | 'even' | 'cook' | 'needs' | 'dish' | 'lentOut' | 'noLent' | 'spentOnWhat' | 'spentNone' | 'spentMonth' | 'spentNoMonth' | 'toPay' | 'noPay' | 'moodWas' | 'books' | 'streak' | 'notYet' | 'pillTaken' | 'pillNot' | 'pillNext' | 'pillLeft' | 'stockLeft' | 'visitNext' | 'owes' | 'owesAll' | 'ordered' | 'homework' | 'noHomework' | 'toBring' | 'noBring' | 'pillTakenNext' | 'pillsTaken' | 'pillsNot' | 'pillsLeft' | 'pillUnknown' | 'orderedAll' | 'homeworkNone'; /** What stands in the words, by name. */ with: Record<string, string>; /** What a click copies. */ copy: string };
const NAMES: { [K in Kind]: Record<string, string[]> } = {
  length: { m: ['米', 'metre', 'meter'], km: ['公里', '千米', 'kilometre', 'kilometer'], cm: ['厘米', '公分', 'centimetre', 'centimeter'], mm: ['毫米', 'millimetre', 'millimeter'], li: ['里', '华里'], chi: ['尺'], cun: ['寸'], inch: ['英寸', 'inches', 'inch'], foot: ['英尺', 'feet', 'foot', 'ft'], yard: ['码', 'yard', 'yd'], mile: ['英里', 'mile'] },
  weight: { g: ['克', 'gram'], kg: ['公斤', '千克', 'kilogram', 'kilo'], t: ['吨', 'tonne'], jin: ['斤'], liang: ['两'], oz: ['盎司', 'ounce'], lb: ['磅', 'pound', 'lbs'] },
  area: { m2: ['平方米', '平米', '平方', 'square metre', 'square meter', 'sqm'], km2: ['平方公里', 'square kilometre', 'square kilometer'], ha: ['公顷', 'hectare'], mu: ['亩'], ft2: ['平方英尺', 'square feet', 'square foot', 'sq ft', 'sqft'], acre: ['英亩', 'acre'] },
  volume: { ml: ['毫升', 'millilitre', 'milliliter'], l: ['升', 'litre', 'liter'], m3: ['立方米', 'cubic metre', 'cubic meter'], tsp: ['茶匙', 'teaspoon'], tbsp: ['汤匙', 'tablespoon'], cup: ['量杯', 'cup'], gallon: ['加仑', 'gallon'] },
  speed: { kmh: ['公里/小时', '公里每小时', 'km/h', 'kph'], ms: ['米/秒', '米每秒', 'm/s'], mph: ['英里/小时', '英里每小时', 'mph'], knot: ['节', 'knot'] },
  data: { mb: ['mb'], kb: ['kb'], gb: ['gb'], tb: ['tb'] },
  heat: { c: ['摄氏度', '度', '℃', '°c', 'celsius'], f: ['华氏度', '华氏', '℉', '°f', 'fahrenheit'], k: ['开尔文', 'kelvin'] },
};
/** What a thing is mostly wanted in. */
const WANTED: Record<Kind, string[]> = { length: ['km', 'm', 'foot', 'cm', 'inch', 'mile', 'chi'], weight: ['kg', 'jin', 'g', 'lb', 'oz'], area: ['m2', 'mu', 'ft2', 'acre', 'ha', 'km2'], volume: ['ml', 'l', 'cup', 'gallon'], speed: ['kmh', 'mph', 'ms', 'knot'], data: ['mb', 'gb', 'kb', 'tb'], heat: ['c', 'f'] };
const ALL = (Object.keys(NAMES) as Kind[]).flatMap((kind) => Object.entries(NAMES[kind]).flatMap(([id, names]) => [...names, ...(/^[a-z]{1,3}\d?$/.test(id) && !['li', 'cun', 'chi', 'mu', 'c', 'f', 'k'].includes(id) ? [id] : [])].map((name) => ({ kind, id, name })))).sort((a, b) => b.name.length - a.name.length);
const unitIn = (s: string, kind?: Kind) => { const w = s.trim().toLowerCase(); return w ? ALL.find((u) => (!kind || u.kind === kind) && (u.name === w || (/[a-z]$/.test(u.name) && `${u.name}s` === w))) : undefined; };
const round = (n: number) => String(Number(n.toPrecision(Math.abs(n) >= 1000 ? 7 : 5)));

/** What the shop has been told itself (plan-2.1.md K463): where a thing is, how long until a birthday, what was spent. */
function toldBefore(line: string, desk: Desk, today: string): Answer | null {
  const low = line.toLowerCase();
  const where = /^(.{1,30}?)(?:被我|我)?(?:放|收|搁)?(?:在|到)?(?:了)?(?:哪儿?里?|什么地方|呢|谁(?:那儿?里?|手里|手上)?)了?$/.exec(line.replace(/^我的?/, '')) ?? /^where(?: is|'s| are| did i put) (?:the |my )?(.{1,30})$/i.exec(line);
  const thing = desk.things.find((t) => [low, where?.[1].toLowerCase()].includes(t.name.toLowerCase()));
  if (thing) return thing.to ? { of: lentFor(thing, today) > 0 ? 'lent' : 'lentNow', with: { name: thing.name, who: thing.to, n: String(lentFor(thing, today)) }, copy: thing.to } : { of: 'place', with: { name: thing.name, place: thing.place }, copy: thing.place };
  if (/生日|birthday/i.test(line) && !/\d/.test(line)) {
    const p = desk.people.filter((x) => x.born && low.includes(x.name.toLowerCase())).sort((a, b) => b.name.length - a.name.length)[0];
    const left = p ? birthdayIn(p, today) : null;
    if (left !== null) { const day = new Date(Date.parse(today) + left * 86_400_000).toISOString().slice(0, 10); return { of: left ? 'until' : 'now', with: { day, n: String(left) }, copy: day }; }
  }
  // "昨天午饭多少钱", "how much was lunch yesterday": what was spent on one kind, on a day or in a month that is named.
  const cost = /(?:昨天|今天|上个?周|这周|上个?月|这个?月).*多少钱|\bhow much (?:was|were|did)\b.*\b(?:today|yesterday|(?:this|last) (?:week|month))\b|\bhow much (?:on|for) .*\b(?:today|yesterday|(?:this|last) (?:week|month))\b|\bspending (?:today|yesterday|(?:this|last) (?:week|month))\b/i.test(line) && !/剩|还有|\bleft\b/i.test(line) && kindOf(line) !== 'other';
  const cameIn = /(?:收入|赚了?|挣了?|进账)(?:了)?(?:多少|几)|多少收入|\bhow much\b.*\b(?:earn(?:ed)?|come in|came in|made?)\b/i.test(line);
  if (cameIn || cost || /花了?多少|用了?多少钱|开销|花销|\bhow much\b.*\bspen[dt]\b|\bspent (?:today|yesterday|this|last)\b/i.test(line)) {
    const [y, m] = today.split('-').map(Number);
    // This week and the last one, and a month by its name (plan-2.1.md K497).
    const monday = new Date(Date.parse(today) - ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7) * 86_400_000);
    const dayFrom = (n: number) => new Date(monday.getTime() + n * 86_400_000).toISOString().slice(0, 10);
    const week = /上个?(?:周|星期|礼拜)|\blast week\b/i.test(line) ? [dayFrom(-7), dayFrom(0)] : /(?:这个?|本)(?:周|星期|礼拜)|\bthis week\b/i.test(line) ? [dayFrom(0), dayFrom(7)] : null;
    const inMonth = week ? undefined : /(?<!\d)(1[0-2]|[1-9])\s*月/.exec(line)?.[1] ?? (EN_MONTHS.findIndex((x) => new RegExp(`\\bin ${x}`, 'i').test(line)) + 1 || undefined);
    const named = inMonth ? `${Number(inMonth) > m ? y - 1 : y}-${String(inMonth).padStart(2, '0')}` : null;
    const [when, from] = named ? ['named', named] as const : week ? [week[0] === dayFrom(0) ? 'week' : 'lastWeek', ''] as const : /今天|\btoday\b/i.test(line) ? ['today', today] as const : /昨天|\byesterday\b/i.test(line) ? ['yesterday', new Date(Date.parse(today) - 86_400_000).toISOString().slice(0, 10)] as const
      : /上个?月|\blast month\b/i.test(line) ? ['lastMonth', new Date(Date.UTC(y, m - 2, 1)).toISOString().slice(0, 7)] as const : /今年|\bthis year\b/i.test(line) ? ['year', String(y)] as const : ['month', today.slice(0, 7)] as const;
    const kind = cameIn ? 'other' : kindOf(line);
    const n = money(desk.purse.filter((l) => (week ? l.day >= week[0] && l.day < week[1] : l.day.startsWith(from)) && isIn(l.kind) === cameIn && (kind === 'other' || l.kind === kind)).reduce((sum, l) => sum + l.sum, 0));
    const W = when === 'named' ? new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${from}-01T00:00:00Z`)) : strings.ui.answers.when[when];
    if (cameIn) return { of: 'came', with: { when: W, n }, copy: n };
    return kind === 'other' ? { of: 'spent', with: { when: W, n }, copy: n } : { of: 'spentOn', with: { when: W, kind: strings.ui.purse.kinds[kind], n }, copy: n };
  }
  return null;
}
/** "15% of 80", "200 的 35%", "20% off 80", "80 打八五折". */
function shareOf(line: string): number | null {
  const N = String.raw`(\d+(?:\.\d+)?)`;
  const of = new RegExp(`^${N}% of ${N}$`, 'i').exec(line);
  if (of) return Number(of[1]) * Number(of[2]) / 100;
  const zh = new RegExp(`^${N}\\s*的\\s*${N}%$|^${N}%\\s*的\\s*${N}$`).exec(line);
  if (zh) return Number(zh[1] ?? zh[3]) * Number(zh[2] ?? zh[4]) / 100;
  const off = new RegExp(`^${N}% off ${N}$`, 'i').exec(line);
  if (off) return Number(off[2]) * (100 - Number(off[1])) / 100;
  const cut = new RegExp(`^${N}\\s*(?:元|块)?\\s*打\\s*(\\d(?:\\.\\d|\\d)?|[一二三四五六七八九]{1,2})\\s*折$`).exec(line);
  if (!cut) return null;
  const at = cut[2].replace(/[一二三四五六七八九]/g, (c) => String('一二三四五六七八九'.indexOf(c) + 1)).replace('.', '');
  return Number(cut[1]) * Number(at) / 10 ** at.length;
}
const EN_MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

export function answersTo(typed: string, desk: Desk, now: Date, today: string, unitName: (kind: Kind, id: string) => string): Answer[] {
  const line = typed.normalize('NFKC').replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ').trim().replace(/[?=]+$/, '').trim()
    // "convert 3 cups to ml" and "how many ml in 3 cups" ask what "3 cups to ml" does.
    .replace(/^(?:convert|what(?:'s| is)) (?=-?\d)/i, '').replace(/^how many ([a-z ]+?) (?:are |is )?(?:there )?in (an?|\d+(?:\.\d+)?) ([a-z ]+)$/i, (_, to: string, n: string, from: string) => `${/^a/i.test(n) ? 1 : n} ${from} to ${to}`).replace(/^([a-z]+) in (\d+(?:\.\d+)?) ([a-z]+)$/i, (all, to: string, n: string, from: string) => (unitIn(to) && unitIn(from) ? `${n} ${from} to ${to}` : all))
    .replace(/\bleft (?:in |of )?(?:this|the) year$/i, 'until the end of this year').replace(/^一(?=(?:英里|公里|千米|公斤|斤|磅|英尺|英寸|尺|寸|米|升|加仑|亩|公顷|杯|盎司|两)(?:是|等于|有|合)?多少)/, '1').replace(/^半(?=[斤两公米里升吨尺寸英磅亩加])/, '0.5');
  if (!line || line.length > 80) return [];
  const told = toldBefore(line, desk, today) ?? askBooks(line, desk, today, now) ?? askLists(line, desk, now, today);
  if (told) return [told];
  const asked = askDesk(line, desk, today);
  if (asked) return [asked];
  const theirs = /几点|时间|\btime\b/i.test(line) && desk.zones.some((z) => line.toLowerCase().includes(z.name.toLowerCase()));
  const plain = theirs ? null : askSums(line, now, today);
  if (plain) return [plain];
  const share = shareOf(line);
  if (share !== null) { const n = String(Number(share.toFixed(4))); return [{ of: 'sum', with: { sum: line, n }, copy: n }]; }
  if (/^[\d\s.,()+\-*/×÷xX%−^]+$/.test(line)) {
    const n = /[\d)%]\s*[+*/×÷xX−^-]\s*[\d(.-]|\d%/.test(line) ? reckon(line) : null;
    // A date or a time written with dashes or strokes is no sum.
    return n === null || /^\d{4}-\d{1,2}-\d{1,2}$/.test(line) ? [] : [{ of: 'sum', with: { sum: line, n: String(n) }, copy: String(n) }];
  }
  // Said in words: "一百二加三十", "300 打八折", "12 times 7" (plan-2.1.md K537).
  const inWords = saidSum(line);
  if (inWords !== null) return [{ of: 'sum', with: { sum: line.replace(/^(?:what(?:'s| is)|how much is|calculate|算(?:一)?下|请问)\s*/i, '').replace(/\s*(?:=|等于)?\s*(?:是)?(?:多少|几)?[?？]*$/, ''), n: String(inWords) }, copy: String(inWords) }];
  const m = /^(-?\d+(?:\.\d+)?)\s*([^\d\s][^\d]*?)(?:\s*(?:等于多少|是多少|合多少|有多少|多少(?=\S)|换算?成|换|等于|是|=|\bto\b|\bin\b|\binto\b|\bas\b)\s*([^\d]*))?$/i.exec(line);
  const degrees = /^(-?\d+(?:\.\d+)?)\s*°?([cf])\s*(?:to|in|=|是多少|等于多少)\s*°?([cf])$/i.exec(line);
  if (degrees && degrees[2].toLowerCase() !== degrees[3].toLowerCase()) {
    const [a, b] = [degrees[2].toLowerCase(), degrees[3].toLowerCase()];
    const n = round(convert('heat', Number(degrees[1]), a, b));
    return [{ of: 'unit', with: { from: `${degrees[1]} ${unitName('heat', a)}`, to: `${n} ${unitName('heat', b)}` }, copy: n }];
  }
  const from = m && unitIn(m[2]);
  if (m && from) {
    const n = Number(m[1]);
    const asked = m[3] ? unitIn(m[3].replace(/^多少/, ''), from.kind) : undefined;
    const to = asked ? [asked.id] : WANTED[from.kind].filter((id) => id !== from.id && id in UNITS[from.kind]).filter((id) => { const v = Math.abs(convert(from.kind, n, from.id, id)); return from.kind === 'heat' || (v >= 0.1 && v < 100_000); }).slice(0, 3);
    return to.length ? [{ of: 'unit', with: { from: `${m[1]} ${unitName(from.kind, from.id)}`, to: to.map((id) => `${round(convert(from.kind, n, from.id, id))} ${unitName(from.kind, id)}`).join(' \u00B7 ') }, copy: round(convert(from.kind, n, from.id, to[0])) }] : [];
  }
  const low = line.toLowerCase();
  if (/几点|时间|\btime\b/i.test(line)) {
    const z = desk.zones.find((x) => low.includes(x.name.toLowerCase()));
    if (z) { const t = timeThere(z.zone, now); return [{ of: 'time', with: { name: z.name, time: t.time }, copy: t.time }]; }
  }
  const asksHow = /几天|多少天|多久|\bhow (?:many|long)\b|\bdays (?:until|till|to|since)\b/i.test(line);
  const asksDay = /星期几|周几|礼拜几|几号|哪天|什么时候|\bwhen is\b|\bwhat day\b|\bwhich day\b/i.test(line);
  const after = /^(\d{1,4})\s*天(?:以?后|之后)$|^(?:in )?(\d{1,4}) days?(?: from now| later)?$/i.exec(line);
  const ago = /^(\d{1,4})\s*天(?:以|之)?前$|^(\d{1,4}) days ago$/i.exec(line);
  if (!asksHow && !asksDay && !after && !ago) return [];
  const holiday = feastNamed(line, today);
  const named = desk.counts.find((c) => low.includes(c.name.toLowerCase()));
  const back = /(\d{4})[年.\/-](\d{1,2})[月.\/-](\d{1,2})/.exec(line);
  const day = ago ? new Date(Date.parse(`${today}T00:00:00Z`) - Number(ago[1] ?? ago[2]) * 86_400_000).toISOString().slice(0, 10) : after ? new Date(Date.parse(`${today}T00:00:00Z`) + Number(after[1] ?? after[2]) * 86_400_000).toISOString().slice(0, 10)
    : back ? `${back[1]}-${back[2].padStart(2, '0')}-${back[3].padStart(2, '0')}` : daysSaid(line, now)[0]?.day ?? writtenDay(line, now) ?? (named ? nextOf(named, today) : null) ?? holiday;
  if (!day || Number.isNaN(Date.parse(day))) return [];
  const n = Math.round((Date.parse(day) - Date.parse(today)) / 86_400_000);
  return [{ of: asksDay || after || ago ? 'day' : n === 0 ? 'now' : n < 0 ? 'since' : 'until', with: { day, n: String(Math.abs(n)) }, copy: asksDay || after || ago ? day : String(Math.abs(n)) }];
}
