import { dateIn } from './datesin';
import { localDay } from './localday';
import { slashDay } from './slashday';

/** Days as people say them, "next Wednesday" or "\u6708\u5E95", and which day of the calendar that is (plan-2.1.md K333). Pure. */
export type SaidDay = { /** As it stands in the words, and where it ends. */ said: string; end: number; day: string };
const HAN: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
/** A small number in figures or in characters: 12, 三, 十五, 二十三. */
function count(s: string): number {
  if (/^\d+$/.test(s)) return Number(s);
  const [tens, ones] = s.includes('十') ? s.split('十') : ['', s];
  return (s.includes('十') ? (tens ? HAN[tens] : 1) * 10 : 0) + (ones ? HAN[ones] ?? 0 : 0);
}
/** A day of the calendar written out, "1月3日", "三月八号", "Jan 3" or "5号": the next one there is when the year or the month is left out (plan-2.1.md K455). */
export function writtenDay(text: string, now: Date): string | null {
  // "15th of January", and "1/15考试", which is no part of a whole.
  const line = text.normalize('NFKC').replace(/\b(\d{1,2})(?:st|nd|rd|th)? of (?=(?:jan|feb|mar|apr|may|june?|july?|aug|sep|oct|nov|dec))/gi, '$1 ')
    .replace(/^\s*(1[0-2]|[1-9])\/(1[3-9]|2\d|3[01])(?=\s*[\u4e00-\u9fff])/, '$1月$2日');
  const today = localDay(now);
  // English puts either the month or the day first.
  const stroke = /[\u4e00-\u9fff]/.test(line) ? null : slashDay(line, now);
  if (stroke) return stroke === 'either' ? null : stroke;
  const whole = dateIn(line.replace(new RegExp(`(?<![\\d个])${N}\\s*月\\s*${N}(?=\\s*[日号])`), (_, m: string, d: string) => `${count(m)}月${count(d)}`), today, 0);
  if (whole) return whole;
  // "due 15/1": where one of the two can only be the day.
  const due = /\b(?:due|by|on|before) (\d{1,2})\/(\d{1,2})(?![\d/])/i.exec(line);
  const [p, q] = due ? [Number(due[1]), Number(due[2])] : [0, 0];
  if (due && p > 12 !== q > 12) return dateIn(p > 12 ? `${q}月${p}日` : `${p}月${q}日`, today, 0);
  const day = /(?<![\d月第a-z-])(?<!(?:每(?:个)?月|\d\s*[排座楼栋层幢]|电池)\s*)(\d{1,2})\s*号(?![楼线店院门口馆库房机电桌柜床座车码])/i.exec(line)
    // "8日14时", but no "3日游"; "31st 8pm", but no "60th birthday".
    ?? /(?<![\d月第])(\d{1,2})\s*日(?=\s*(?:$|[\d(（,，]|上午|下午|早|晚|中午|前))/.exec(line) ?? /\b(\d{1,2})(?:st|nd|rd|th)\s+(?:at\s+)?(?=\d{1,2}(?:[:.]\d{2})?\s*[ap]\.?m\b)/i.exec(line) ?? /(?<!every month )\b(?:on|by|before) the (\d{1,2})(?:st|nd|rd|th)\b(?! of (?:every|each))/i.exec(line);
  for (let i = 0; day && i < 12; i++) {
    const at = new Date(now.getFullYear(), now.getMonth() + i, Number(day[1]));
    if (at.getDate() === Number(day[1]) && localDay(at) >= today) return localDay(at);
  }
  return null;
}
/** The day written as one that is over: "12月20日" is the last one there was, today's included, and "20号" the last 20th (plan-2.1.md K526). */
export function pastDay(text: string, today: string): string | null {
  const said = text.normalize('NFKC');
  const back = (n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
  if (/今天|\btoday\b/i.test(said)) return today;
  if (/昨天|\byesterday\b/i.test(said)) return back(1);
  const day = /^\s*(\d{1,2})\s*[号日]/.exec(said);
  if (day) {
    for (let n = 0; n < 62; n++) if (Number(back(n).slice(8)) === Number(day[1])) return back(n);
    return null;
  }
  const year = /\d{4}/.exec(said)?.[0];
  const rest = year ? said.replace(year, '') : said;
  const en = /[a-z]{3}/i.exec(rest)?.[0].toLowerCase();
  const at = rest.match(/\d{1,2}/g)?.map(Number) ?? [];
  const [m, d] = en ? [['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(en) + 1, at[0]] : at;
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31)) return null;
  const in_ = (y: number) => { const x = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`; return d <= new Date(Date.UTC(y, m, 0)).getUTCDate() ? x : null; };
  const y = Number(today.slice(0, 4));
  const one = year ? in_(Number(year)) : in_(y);
  return one && one > today ? (year ? null : in_(y - 1)) : one;
}
const N = '(\\d{1,3}|[一二两三四五六七八九十]{1,3})';
const WEEK = '日一二三四五六';
const EN_DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const MONTHS = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const ONE_DAY = /^(?:周|星期|礼拜)[一二三四五六日天]$|^(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*$/i;
/** A date written out right before a weekday, or right after one: "1月5日（周二）", "Tue 5 Jan". */
const DATE_BEFORE = new RegExp('(?:\\d{1,2}\\s*月\\s*\\d{1,2}\\s*[日号]?|(?<!\\d)\\d{1,2}\\s*[日号]|\\d{4}[-/.年]\\d{1,2}[-/.月]\\d{1,2}日?|(?<![\\d.])\\d{1,2}[/.]\\d{1,2}'
  + '|\\b\\d{1,2}(?:st|nd|rd|th)?(?: of)? ' + MONTHS + '(?:,? \\d{4})?|\\b' + MONTHS + ' \\d{1,2}(?:st|nd|rd|th)?(?:,? \\d{4})?)[\\s,，(（]*$', 'i');
const DATE_AFTER = new RegExp('^[\\s,，)）]*(?:the )?(?:\\d{1,2}\\s*月\\s*\\d{1,2}|\\d{1,2}\\s*[日号](?![楼线店院门口馆库房机桌柜床座车码])|\\d{4}[-/.年]\\d{1,2}|\\d{1,2}/\\d{1,2}(?!\\d)'
  + '|\\d{1,2}(?:st|nd|rd|th)?(?: of)? ' + MONTHS + '\\b|' + MONTHS + ' \\d{1,2}\\b)', 'i');
const NTH_ON = new RegExp('\\b(sun|mon|tue|wed|thu|fri|sat)[a-z]*,? (?:the )?(\\d{1,2})(?:st|nd|rd|th)\\b(?!(?: of)? ' + MONTHS + ')', 'gi');

/** `loose`: a week, a month or a weekend said whole counts as its first day, as a note wants; never where the day is written back into the words. */
export function daysSaid(text: string, now: Date, loose = false): SaidDay[] {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const after = (n: number) => { const d = new Date(today); d.setDate(d.getDate() + n); return d; };
  const month = (n: number, day: number) => { const last = new Date(today.getFullYear(), today.getMonth() + n + 1, 0).getDate(); return day >= 1 && day <= last ? new Date(today.getFullYear(), today.getMonth() + n, day) : null; };
  const months = (n: number) => month(n, Math.min(today.getDate(), new Date(today.getFullYear(), today.getMonth() + n + 1, 0).getDate()));
  // A week begins on Monday.
  const inWeek = (weeks: number, weekday: number) => after(((weekday + 6) % 7) - ((today.getDay() + 6) % 7) + weeks * 7);
  const coming = (weekday: number) => after((weekday - today.getDay() + 7) % 7);
  const found: (SaidDay & { at: number })[] = [];
  const look = (re: RegExp, day: (m: RegExpMatchArray) => Date | null) => {
    for (const m of text.matchAll(re)) {
      const [at, end] = [m.index, m.index + m[0].length];
      if (found.some((f) => at < f.end && f.at < end)) continue;
      const d = day(m);
      if (d) found.push({ said: m[0], at, end, day: localDay(d) });
    }
  };
  // "Friday 13th": the next one of that number that is a Friday, within the year.
  look(NTH_ON, (m) => {
    const next = Array.from({ length: 13 }, (_, i) => month(i, Number(m[2]))).filter((d): d is Date => d !== null && d >= today);
    return next.find((d) => d.getDay() === EN_DAYS.findIndex((x) => x.startsWith(m[1].toLowerCase()))) ?? next[0] ?? null;
  });
  look(/大后天|后天|明天|明早|明晚|今天|今晚/g, (m) => after({ 大: 3, 后: 2, 明: 1, 今: 0 }[m[0][0]]!));
  look(/(?<![每至到上])(下下|下|这|本)?个?(?:周|星期|礼拜)([一二三四五六日天末])(?![至到])/g, (m) => {
    const weekday = m[2] === '末' ? 6 : m[2] === '天' ? 0 : WEEK.indexOf(m[2]);
    return m[1] ? inWeek(m[1] === '下下' ? 2 : m[1] === '下' ? 1 : 0, weekday) : coming(weekday);
  });
  look(new RegExp(`${N}(天|周|个?星期|个月)(?:以后|之后|后)(?!天)`, 'g'), (m) => { const n = count(m[1]); return !n ? null : m[2] === '天' ? after(n) : m[2] === '个月' ? months(n) : after(n * 7); });
  look(new RegExp(`(下个?月|这个月|本月)\\s*${N}\\s*[号日]`, 'g'), (m) => month(m[1][0] === '下' ? 1 : 0, count(m[2])));
  look(/(下个?月|这个月|本月)?月?底(?=[^下层部座色片子]|$)/g, (m) => (m[0].includes('月') ? new Date(today.getFullYear(), today.getMonth() + (m[1]?.[0] === '下' ? 2 : 1), 0) : null));
  look(/(?:今年)?年底|\b(?:the )?end of (?:the|this) year\b/gi, () => new Date(today.getFullYear(), 11, 31));
  look(/\b(?:the )?end of (?:(the|this|next) )?month\b|\bmonth[- ]end\b/gi, (m) => new Date(today.getFullYear(), today.getMonth() + (/next/i.test(m[1] ?? '') ? 2 : 1), 0));
  look(/\bnext month,? (?:on )?(?:the )?(\d{1,2})(?:st|nd|rd|th)\b|\b(?:the )?(\d{1,2})(?:st|nd|rd|th)? of next month\b/gi, (m) => month(1, Number(m[1] ?? m[2])));
  // "Friday week" and "a week on Friday" are the Friday after the one coming.
  const weekOn = '(sunday|monday|tuesday|wednesday|thursday|friday|saturday)';
  look(new RegExp(`\\b${weekOn} week\\b|\\b(?:a )?week (?:on|from) ${weekOn}\\b`, 'gi'), (m) => { const d = coming(EN_DAYS.indexOf((m[1] ?? m[2]).toLowerCase())); d.setDate(d.getDate() + 7); return d; });
  look(/\b(?:in a fortnight|a fortnight (?:from (?:now|today)|today))\b/gi, () => after(14));
  look(/半个月(?:以后|之后|后)/g, () => after(15));
  look(new RegExp(`(?<!每)${N}\\s*天(?:之|以)?内|过${N}天(?!了)`, 'g'), (m) => { const n = count(m[1] ?? m[2]); return n ? after(n) : null; });
  look(/\b(?:with)?in (?:the next )?(\d{1,3}) (hours|days)\b/gi, (m) => (/h/i.test(m[2]) ? (Number(m[1]) % 24 ? null : after(Number(m[1]) / 24)) : after(Number(m[1]))));
  // As it is written in a hurry, and the weeks and months said whole (plan-2.1.md K502).
  look(/\b(?:tmrw?|tmw|tomoz)\b/gi, () => after(1));
  look(/(?<!\b(?:every|each|last)\s)(?<![-\u2013&]\s*)\b(?:(next|this)\s+)?(?:(Mon|Tues?|Wed|Thu(?:rs?)?|Fri)\b(?!\s*[-\u2013&,]\s*(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun))|(Sat|Sun|mon|tues?|wed|thu(?:rs?)?|fri|sat|sun)\b(?=\s*(?:$|[,.;]|(?:at |by )?\d|morning|afternoon|evening|night)))/g, (m) => { const w = EN_DAYS.findIndex((d) => d.startsWith((m[2] ?? m[3]).toLowerCase().slice(0, 3))); return m[1] ? inWeek(m[1] === 'next' ? 1 : 0, w) : coming(w); });
  if (loose) {
    // "下周一到周三" begins on that Monday; without the week it may be every week.
    look(/(下下|下|这|本)个?(?:周|星期|礼拜)([一二三四五六日天])(?=[至到])/g, (m) => inWeek(m[1] === '下下' ? 2 : m[1] === '下' ? 1 : 0, m[2] === '天' ? 0 : WEEK.indexOf(m[2])));
    look(/\b(this|next)\s+weekend\b/gi, (m) => inWeek(/next/i.test(m[1]) ? 1 : 0, 6));
    look(/^weekend\b(?! (?:bag|trip))|\b(?:at|on|over|by|before) the weekend\b/gi, () => coming(6));
    look(/(下下|下)个?(?:周|星期|礼拜)(?![一二三四五六日天末期])|\bnext week\b/gi, (m) => inWeek(m[1] === '下下' ? 2 : 1, 1));
    look(/(下个?月|这个月|本月)?月?(初|上旬|中旬|中(?=交|前|之前|$)|下旬)(?!步|始|恋|级|中|稿|心|次|一|二|三|衷|见)/g, (m) => {
      if (!m[0].includes('月')) return null;
      const day = /初|上旬/.test(m[2]) ? 1 : m[2] === '中旬' ? 11 : m[2] === '下旬' ? 21 : 15;
      const at = month(m[1]?.[0] === '下' ? 1 : 0, day);
      return at && at < today && !m[1] ? month(1, day) : at;
    });
    look(/\b(?:early )?next month\b/gi, () => month(1, 1));
  }
  look(/\b(?:in )?(an?|one|two|three|four|five|six|\d{1,3}) (day|week|month)s?(?: from (?:now|today)| today|(?<=\bin (?:an?|one|two|three|four|five|six) (?:day|week|month)s?))\b/gi, (m) => { const n = /^\d/.test(m[1]) ? Number(m[1]) : Math.max(1, ['a', 'one', 'two', 'three', 'four', 'five', 'six'].indexOf(m[1].toLowerCase())); return /month/i.test(m[2]) ? months(n) : after(n * (/week/i.test(m[2]) ? 7 : 1)); });
  look(/\b(?:(?:the )?day after tomorrow|tomorrow|today|tonight|this (?:evening|afternoon|morning))\b/gi, (m) => after(/after/i.test(m[0]) ? 2 : /^tom/i.test(m[0]) ? 1 : 0));
  look(/(?<!\b(?:every|each|last)\s)\b(?:(next|this)\s+)?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/gi, (m) => { const w = EN_DAYS.indexOf(m[2].toLowerCase()); return m[1] ? inWeek(/next/i.test(m[1]) ? 1 : 0, w) : coming(w); });
  look(/\bin (\d{1,3}) (day|week|month)s?\b/gi, (m) => (/month/i.test(m[2]) ? months(Number(m[1])) : after(Number(m[1]) * (/week/i.test(m[2]) ? 7 : 1))));
  // "1月5日（周二）": the weekday goes with the date beside it, and is not the one coming.
  return found.filter((f) => !(ONE_DAY.test(f.said.trim()) && (DATE_BEFORE.test(text.slice(0, f.at)) || DATE_AFTER.test(text.slice(f.end)))))
    .sort((a, b) => a.at - b.at).map(({ said, end, day }) => ({ said, end, day }));
}
