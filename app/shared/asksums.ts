import type { Answer } from './answers';
import { dateIn, inDigits } from './datesin';
import { daysSaid } from './saiddays';
import { timeThere } from './zones';

/** Questions that need nothing but the calendar, the clock and a sum (plan-2.1.md K509). Pure. */
const DAY_MS = 86_400_000;
const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
const round = (n: number) => String(Number(n.toFixed(4)));

/** Places asked after most, by the names people use. */
const CITIES: [RegExp, string][] = [
  [/北京|上海|中国|\b(?:beijing|shanghai|china)\b/i, 'Asia/Shanghai'], [/香港|\bhong kong\b/i, 'Asia/Hong_Kong'], [/台北|\btaipei\b/i, 'Asia/Taipei'], [/东京|日本|\b(?:tokyo|japan)\b/i, 'Asia/Tokyo'], [/首尔|韩国|\b(?:seoul|korea)\b/i, 'Asia/Seoul'],
  [/新加坡|\bsingapore\b/i, 'Asia/Singapore'], [/吉隆坡|\bkuala lumpur\b/i, 'Asia/Kuala_Lumpur'], [/曼谷|\bbangkok\b/i, 'Asia/Bangkok'], [/雅加达|\bjakarta\b/i, 'Asia/Jakarta'], [/新德里|孟买|\b(?:delhi|mumbai|india)\b/i, 'Asia/Kolkata'], [/迪拜|\bdubai\b/i, 'Asia/Dubai'],
  [/悉尼|\bsydney\b/i, 'Australia/Sydney'], [/墨尔本|\bmelbourne\b/i, 'Australia/Melbourne'], [/布里斯班|\bbrisbane\b/i, 'Australia/Brisbane'], [/珀斯|\bperth\b/i, 'Australia/Perth'], [/阿德莱德|\badelaide\b/i, 'Australia/Adelaide'], [/奥克兰|\bauckland\b/i, 'Pacific/Auckland'],
  [/伦敦|英国|\b(?:london|uk)\b/i, 'Europe/London'], [/巴黎|\bparis\b/i, 'Europe/Paris'], [/柏林|德国|\b(?:berlin|germany)\b/i, 'Europe/Berlin'], [/罗马|米兰|\b(?:rome|milan)\b/i, 'Europe/Rome'], [/马德里|\bmadrid\b/i, 'Europe/Madrid'], [/阿姆斯特丹|\bamsterdam\b/i, 'Europe/Amsterdam'], [/莫斯科|\bmoscow\b/i, 'Europe/Moscow'], [/伊斯坦布尔|\bistanbul\b/i, 'Europe/Istanbul'],
  [/纽约|波士顿|华盛顿|\b(?:new york|boston|washington)\b/i, 'America/New_York'], [/多伦多|\btoronto\b/i, 'America/Toronto'], [/芝加哥|\bchicago\b/i, 'America/Chicago'], [/洛杉矶|旧金山|西雅图|\b(?:los angeles|san francisco|seattle|la)\b/i, 'America/Los_Angeles'], [/温哥华|\bvancouver\b/i, 'America/Vancouver'],
  [/圣保罗|\bs[aã]o paulo\b/i, 'America/Sao_Paulo'], [/开罗|\bcairo\b/i, 'Africa/Cairo'],
];
/** Every day written or said in the line, in order. */
function daysIn(line: string, now: Date, today: string): string[] {
  const said = [...inDigits(line).matchAll(/\d{4}\s*[年./-]\s*\d{1,2}\s*[月./-]\s*\d{1,2}\s*[日号]?|\d{1,2}\s*月\s*\d{1,2}\s*[日号]?|\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4})?|\b\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b(?: \d{4})?/gi)].flatMap((m) => { const d = dateIn(m[0], today, 366); return d ? [d] : []; });
  return said.length ? said : daysSaid(line, now).map((d) => d.day);
}

export function askSums(line: string, now: Date, today: string): Answer | null {
  const N = String.raw`(\d+(?:\.\d+)?)`;
  const tip = new RegExp(`^(?:tip )?${N}% (?:tip )?on [$€£¥]?${N}$`, 'i').exec(line);
  if (tip) { const n = Number(tip[1]) * Number(tip[2]) / 100; return { of: 'tip', with: { n: round(n), all: round(Number(tip[2]) + n) }, copy: round(n) }; }
  const share = new RegExp(`^(?:split )?[$€£¥]?${N}\\s*(?:元|块钱?)?\\s*(?:[/÷]|by|between|among|平?分给|除以)\\s*(\\d{1,3})\\s*(?:个?人|people|persons?|of us)?$`, 'i').exec(line) ?? new RegExp(`^${N}\\s*(?:元|块钱?)?\\s*([两二三四五六七八九十]|\\d{1,3})\\s*个?人(?:平)?(?:分|摊|均摊|AA)$`, 'i').exec(line);
  if (share && /人|people|person|split|us$/i.test(line)) {
    const of = /^\d/.test(share[2]) ? Number(share[2]) : share[2] === '两' ? 2 : '一二三四五六七八九十'.indexOf(share[2]) + 1;
    if (of > 0) { const n = String(Math.round((Number(share[1]) / of) * 100) / 100); return { of: 'each', with: { n, of: String(of) }, copy: n }; }
  }
  const tall = /^(\d)\s*(?:'|\u2019|\u2032|ft|foot|feet|英尺)\s*(\d{1,2}(?:\.\d)?)?\s*(?:"|\u201D|\u2033|''|in(?:ch(?:es)?)?|英寸)?(?:\s*(?:(?:是|等于)?多少厘米|(?:in|to|into|is how many) cm))?$/i.exec(line);
  if (tall && tall[2]) { const cm = round(Math.round((Number(tall[1]) * 30.48 + Number(tall[2]) * 2.54) * 10) / 10); return { of: 'tall', with: { from: `${tall[1]}\u2032${tall[2]}\u2033`, n: cm }, copy: cm }; }
  const long = new RegExp(`^${N}\\s*(?:个)?(秒钟?|分钟|小时|天|周|星期|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)\\s*(?:是|等于|有|合|in|to|into|=)\\s*(?:多少|几)?\\s*(?:个)?(秒钟?|分钟|小时|天|周|星期|seconds?|secs?|minutes?|mins?|hours?|hrs?|days?|weeks?)$`, 'i').exec(line);
  if (long) {
    const secs = (u: string) => (/^(?:秒|s)/i.test(u) ? 1 : /^(?:分|m)/i.test(u) ? 60 : /^(?:小|h)/i.test(u) ? 3600 : /^(?:天|d)/i.test(u) ? 86_400 : 604_800);
    const n = round(Number(long[1]) * secs(long[2]) / secs(long[3]));
    return { of: 'sum', with: { sum: `${long[1]} ${long[2]}`, n: `${n} ${long[3]}` }, copy: n };
  }
  if (/几点|时间|\btime\b|\bnow in\b/i.test(line)) {
    const city = CITIES.map(([name, zone]) => ({ said: name.exec(line)?.[0], zone })).find((c) => c.said);
    if (city) { const t = timeThere(city.zone, now); return { of: 'time', with: { name: city.said!, time: t.time }, copy: t.time }; }
  }
  // "3月1日前45天", "45 days before March 1", "today + 90".
  const off = /(?:前|之前|以前)\s*(\d{1,4})\s*天$/.exec(line);
  const on = /(?:后|之后|以后|过|加|\+)\s*(\d{1,4})\s*(?:天|days?)?$/i.exec(line);
  // "3 weeks from today", "30 days after Jan 5": counted from the day behind the words, or from today.
  const en = /^(?:what (?:day|date) (?:is|will it be) )?(\d{1,4}|a|one|two|three|four|five|six) (day|week)s? (after|from|before) (.+)$/i.exec(line);
  if (en) {
    const n = /^\d/.test(en[1]) ? Number(en[1]) : Math.max(1, ['a', 'one', 'two', 'three', 'four', 'five', 'six'].indexOf(en[1].toLowerCase()));
    const said = /^(?:now|today)$/i.test(en[4]) ? today : daysIn(en[4], now, today)[0];
    const from = said && said < today && !/\d{4}/.test(line) ? `${Number(said.slice(0, 4)) + 1}${said.slice(4)}` : said;
    if (from) { const day = new Date(at(from) + n * (/^w/i.test(en[2]) ? 7 : 1) * (/before/i.test(en[3]) ? -1 : 1) * DAY_MS).toISOString().slice(0, 10); return { of: 'day', with: { day }, copy: day }; }
  }
  if (off || on) {
    const [first] = daysIn(line.slice(0, (on ?? off)!.index), now, today);
    // With no year written, the one still to come.
    const from = first && first < today && !/\d{4}/.test(line) ? `${Number(first.slice(0, 4)) + 1}${first.slice(4)}` : first;
    if (from) { const day = new Date(at(from) + Number((on ?? off)![1]) * (on ? 1 : -1) * DAY_MS).toISOString().slice(0, 10); return { of: 'day', with: { day }, copy: day }; }
  }
  if (/多大|几岁|多少岁|\b(?:age|how old)\b/i.test(line)) {
    const [born] = daysIn(line, now, today);
    if (born && born < today && born.slice(0, 4) !== today.slice(0, 4)) {
      const years = Number(today.slice(0, 4)) - Number(born.slice(0, 4)) - (today.slice(5) < born.slice(5) ? 1 : 0);
      return { of: 'age', with: { n: String(years), days: String(Math.round((at(today) - at(born)) / DAY_MS)) }, copy: String(years) };
    }
  }
  if (/几天|多少天|多久|\bhow many days\b|\bdays (?:between|from)\b/i.test(line)) {
    const all = daysIn(line, now, today);
    if (all.length === 2) {
      let [a, b] = all;
      // The second comes after the first: with no year written, it is that year's or the next.
      if (b < a && !/\d{4}/.test(line)) b = `${Number(a.slice(0, 4)) + (b.slice(5) < a.slice(5) ? 1 : 0)}-${b.slice(5)}`;
      if (b < a) [a, b] = [b, a];
      const n = Math.round((at(b) - at(a)) / DAY_MS);
      return { of: 'between', with: { day: a, to: b, n: String(n) }, copy: String(n) };
    }
  }
  return null;
}
