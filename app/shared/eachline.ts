import { bookingIn, readBooking } from './bookings';
import type { Desk, DeskChange } from './desk';
import { stockIn } from './stock';
import { inDigits } from './datesin';
import { BLOCK_CHARS, later, longOf, type Block } from './dayplan';
import { fill, locale, strings } from './i18n';
import { meant, paidWords } from './oneline';
import { pastDay, writtenDay } from './saiddays';
import { paidIn } from './split';
import { bare, beforeDays, daysNamed, spanIn } from './weekly';
import { timeIn } from './when';
import { partSaid, takenAt } from './gaugeparts';

/** A list pasted into a card that keeps one thing at a time (plan-2.1.md K525): what each line would be there. Pure. */
export type ListedIn = 'reading' | 'counts' | 'chores' | 'things' | 'dues' | 'habits' | 'purse' | 'gauge' | 'plan' | 'split' | 'bookings' | 'stock';
export type EachLine = { /** As it will stand. */ what: string; change: DeskChange };
const cells = (line: string) => line.split(/\t|\s{2,}|\s*[,，;；|]\s*|\s+[-\u2013\u2014]\s+|\s*[:：]\s*/).map((c) => c.trim()).filter(Boolean);
const HEAD = /^(?:书名|作者|名字|名称|东西|放在哪儿?|位置|日期|事情|家务|多久一次|title|author|name|item|place|where|date|what|event|how often)$/i;
const DAY = /(?:\d{4}\s*[-/.年]\s*)?\d{1,2}\s*(?:[-/.]|月)\s*\d{1,2}(?!\d)\s*[日号]?|\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4})?|\b\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b(?: \d{4})?/i;
const short = (s: string) => s.replace(/\s+/g, ' ').trim();

const EN_MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
const EN_DAY = '(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\\.?';
const AFTER_DATE = /(\d\s*[日号]|\d[-/.]\d{1,2})\s*[(（]?\s*(?:周|星期|礼拜)[一二三四五六日天]\s*[)）]?/;
const BEFORE_DATE = new RegExp('^(?:(?:周|星期|礼拜)[一二三四五六日天][\\s,，]*(?=\\d{1,2}\\s*[月/.])|' + EN_DAY + ',?\\s+(?=\\d{1,2}(?:st|nd|rd|th)?\\s+' + EN_MONTH + '|' + EN_MONTH + '\\s+\\d|\\d{1,2}/\\d))', 'i');
/** "1月5日（周二）", "Tue 5 Jan": the weekday only says the date over again, and is no part of what is written after it. */
const dated = (line: string) => line.replace(AFTER_DATE, '$1 ').replace(BEFORE_DATE, '');
const PAID_ON = new RegExp('^(?:(?:\\d{4}\\s*[-/.年]\\s*)?\\d{1,2}\\s*[-/.月]\\s*\\d{1,2}\\s*[日号]?[\\s,，:：]+(?=\\D)|\\d{1,2}(?:st|nd|rd|th)?\\s+' + EN_MONTH + '[\\s,:]+(?=\\D)|' + EN_MONTH + '\\s+\\d{1,2}(?:st|nd|rd|th)?[\\s,:]+(?=\\D))', 'i');

export function eachLine(to: ListedIn, pasted: string, desk: Desk, today: string, id?: string): EachLine | null {
  // A list out of a note app begins each line with its own mark.
  const typed = pasted.replace(/^\s*(?:[-*\u2022\u00B7\u25A1\u2610]|\[ ?\])\s+/, '');
  const line = short(dated(typed.normalize('NFKC')));
  const parts = cells(typed.normalize('NFKC'));
  if (!line || (parts.length > 1 && parts.every((p) => HEAD.test(p)))) return null;
  const said = (kinds: readonly string[]) => { const m = meant(line, desk, today).find((x) => !x.ask && kinds.includes(x.to)); return m ? { what: m.what, change: m.change } : null; };
  switch (to) {
    case 'bookings': {
      const b = readBooking(bookingIn(typed, new Date(`${today}T00:00:00`)));
      return b && { what: [b.day, b.at, b.who, b.what].filter(Boolean).join(' '), change: { do: 'keepBooking', booking: b } };
    }
    case 'stock': {
      const s = stockIn(typed);
      return s && { what: `${s.name} ${s.n} ${s.unit}`.trim(), change: { do: 'keepStock', stock: s } };
    }
    case 'split': {
      const p = paidIn(line, desk.split.who);
      return p ? { what: paidWords(p, desk.split.who), change: { do: 'split', paid: [...desk.split.paid, p] } } : null;
    }
    case 'plan': {
      // "9:00 起床", "9:30-10:00 早饭", "下午3点半 开会" for the day `id`; one with no end goes on for an hour, or until the next begins.
      const day = id ?? today;
      const span = spanIn(line);
      const m = span ? null : /^(?:凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|今晚)?\s*(?:\d{1,2}[:：]\d{2}|\d{1,2}\s*点(?:半|一刻|三刻|钟|\d{1,2}分?)?|\d{1,2}(?=\s*(?:am|pm)))\s*(?:am\b|pm\b)?|\bat (?:\d{1,2}(?:[:：]\d{2})?\s*(?:am|pm)?|noon)\s*$/i.exec(line);
      const at = span?.at ?? (m ? timeIn(m[0]) : null);
      const rest = short(span ? bare(span.rest) : m ? `${line.slice(0, m.index)} ${line.slice(m.index + m[0].length)}` : '').replace(/^[-\u2013\u2014:：,，]\s*/, '');
      // "看电影 2小时", "gym 90 min": how long it goes on.
      const goes = span ? null : /^(.+?)[\s,，(（]+(\d{1,3}(?:\.5)?)\s*(个?小时|分钟|hours?|hrs?|h|minutes?|mins?)[)）]?$/i.exec(rest);
      const long = goes ? Math.round(Number(goes[2]) * (/^(?:分|m)/i.test(goes[3]) ? 1 : 60)) : 60;
      const text = [...(goes?.[1] ?? rest)].slice(0, BLOCK_CHARS).join('');
      if (!at || !text) return null;
      const b: Block = { at, to: span?.to ?? later(at, long), text };
      const had = desk.plan[day] ?? [];
      if (had.some((x) => x.at === b.at && x.text === b.text)) return null;
      const cut = had.map((x) => (x.at < at && x.to > at && longOf(x) === 60 && !x.done ? { ...x, to: at } : x));
      return { what: `${b.at}\u2013${b.to} ${text}`, change: { do: 'planDay', day, blocks: [...cut, b].sort((x, y) => x.at.localeCompare(y.at)) } };
    }
    case 'purse': {
      // A wallet's own list has a minus before what was paid.
      const spent = meant(line.replace(/\s[-\u2212](?=\d+(?:\.\d+)?$)/, ' '), desk, today).find((x) => x.to === 'purse');
      const own = spent && !PAID_ON.test(line) ? { what: spent.what, change: spent.change } : null;
      if (own) return own;
      // Longer ago than one would say it in a line of its own, but plain enough in a list.
      const m = PAID_ON.exec(line);
      const day = m && pastDay(m[0], today);
      const as = day ? meant(line.slice(m![0].length), desk, today).find((x) => x.to === 'purse') : undefined;
      if (!as && spent) return { what: spent.what, change: spent.change };
      return as?.change.do === 'keepLine' ? { what: `${as.what} (${day})`, change: { do: 'keepLine', line: { ...as.change.line, day: day! } } } : null;
    }
    case 'gauge': {
      // "12-20 65.2", "3月5日 120/80 早上": the day, the number or the two, and a word about it.
      const g = desk.gauges.find((x) => x.id === id);
      const all = inDigits(line);
      const m = /^(\d{4}\s*[-/.年]\s*\d{1,2}\s*[-/.月]\s*\d{1,2}\s*日?|\d{1,2}\s*[-/月]\s*\d{1,2}\s*日?(?=\s|[,，:：])|今天|昨天|today|yesterday|[a-z]{3,9}\.? \d{1,2}(?:,? \d{4})?)[\s,，:：]+/i.exec(all);
      const day = m ? pastDay(m[1], today) : null;
      // Which of the two it was only where the line says so (D44).
      const tail = m ? all.slice(m[0].length) : '';
      const taken = g?.two ? takenAt(tail, today) : null;
      const n = m && /^(-?\d+(?:\.\d+)?)(?:\s*[/,，\s]\s*(\d+(?:\.\d+)?))?\s*(.*)$/.exec(taken?.rest ?? tail);
      if (!g || !day || !n || (g.two && !n[2])) return null;
      const note = (g.two ? n[3] : `${n[2] ?? ''} ${n[3]}`).replace(g.unit, '').replace(/^[\s,，]+|[\s,，]+$/g, '');
      return { what: `${day}${taken ? ` ${partSaid(taken.part)}` : ''}: ${n[1]}${g.two ? `/${n[2]}` : ''} ${g.unit}${note ? `, ${note}` : ''}`, change: { do: 'markGauge', id: g.id, mark: { day, v: Number(n[1]), ...(g.two ? { w: Number(n[2]) } : {}), ...(taken ? { part: taken.part } : {}), ...(note ? { note } : {}) } } };
    }
    case 'reading': {
      const quoted = /^《(.+?)》\s*(.*)$/.exec(line);
      const by = quoted ? null : /^(.{2,}?) by (.{2,60})$/i.exec(line);
      const [title, author] = quoted ? [quoted[1], quoted[2].replace(/^[,，:：\-\u2013\u2014\s]+|^作者\s*/, '')] : by ? [by[1], by[2]] : /^[\x20-\x7e]+,/.test(line) && !/\t/.test(typed) && !/, [A-Z][\w.'-]*(?: [A-Z][\w.'-]*)+$/.test(line) ? [line, ''] : [parts[0], parts.length > 1 && !/^\d/.test(parts[1]) ? parts[1] : ''];
      if (!title || desk.reading.some((b) => b.title.toLowerCase() === title.toLowerCase())) return null;
      return { what: `${title}${author ? `, ${author}` : ''}`, change: { do: 'addBook', title, ...(author ? { by: author } : {}), state: 'want' } };
    }
    case 'counts': {
      const m = DAY.exec(inDigits(line));
      const now = new Date(`${today}T00:00:00`);
      const day = m && writtenDay(m[0], now);
      if (!m || !day) return null;
      const all = inDigits(line);
      const yearly = /每年|生日|纪念日|\b(?:birthday|anniversary|every year|yearly)\b/i.test(all);
      const name = short(`${all.slice(0, m.index)} ${all.slice(m.index + m[0].length)}`.replace(/每年|\bevery year\b|\byearly\b/gi, ' ').replace(/[(（]\s*[)）]/g, ' ')).replace(/^(?:是|在|[-\u2013\u2014:：,，]|on\b)\s*|\s*(?:是|在|[-\u2013\u2014:：,，]|\bis|\bon)$/gi, '').trim();
      if (!name || desk.counts.some((c) => c.name === name)) return null;
      return { what: `${name}, ${new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`))}`, change: { do: 'addCount', name, day, ...(yearly ? { yearly: true } : {}) } };
    }
    case 'chores': {
      const own = said(['chores']);
      if (own) return own;
      // "每月1号 交物业费", "每周三 拖地", "周一 倒垃圾".
      const lead = /^(?:每个?(月|周|星期|季度?|年)(?:\s*\d{1,2}\s*[号日]|[一二三四五六日天])?|(周|星期)[一二三四五六日天])[\s,，:：]+(\S.*)$/.exec(line);
      if (lead && !/\d/.test(lead[3])) {
        const every = { 月: 30, 周: 7, 星: 7, 季: 91, 年: 365 }[(lead[1] ?? lead[2])[0]]!;
        const name = short(lead[3]);
        return desk.chores.some((c) => c.name === name) ? null : { what: `${name}${strings.ui.answers.and}${fill(strings.ui.chores.every, { n: String(every) })}`, change: { do: 'addChore', name, every } };
      }
      // "洗窗帘 90" and "换滤芯, 6 months"; once a week where nothing is said.
      const m = /^(.+?)[\s,，:：]+(\d{1,3})\s*(天|周|个月|月|年|days?|weeks?|months?|years?)?$/i.exec(line.replace(/([一两二三四五六七八九十])(?=\s*(?:天|周|个月|年)$)/, (h) => ` ${h === '两' ? 2 : '一二三四五六七八九十'.indexOf(h) + 1}`).replace(/^(.+?)[\s,，:：]*(?:every|each)\s+(?=\d)/i, '$1 '));
      const often = m ? null : /^(.+?)[\s,，:：]+(每天|每周|每月|每季度?|每半年|每年|daily|weekly|monthly|quarterly|yearly)(?:一次)?$/i.exec(line);
      const every = often ? (/天|dai/i.test(often[2]) ? 1 : /周|week/i.test(often[2]) ? 7 : /季|quart/i.test(often[2]) ? 91 : /半年/.test(often[2]) ? 182 : /年|year/i.test(often[2]) ? 365 : 30) : m ? Number(m[2]) * (/周|week/i.test(m[3] ?? '') ? 7 : /月|month/i.test(m[3] ?? '') ? 30 : /年|year/i.test(m[3] ?? '') ? 365 : 1) : 7;
      const name = short(often?.[1] ?? m?.[1] ?? line);
      if (!name || every < 1 || every > 730 || desk.chores.some((c) => c.name === name)) return null;
      return { what: `${name}${strings.ui.answers.and}${fill(strings.ui.chores.every, { n: String(every) })}`, change: { do: 'addChore', name, every } };
    }
    case 'things': {
      const own = said(['things', 'lent']);
      if (own) return own;
      const [name, there] = parts.length > 1 ? parts : line.split(/\s(.+)/);
      const place = there?.replace(/^(?:放|放在|在)\s*(?=\S)/, '');
      if (!name || !place) return null;
      const had = desk.things.find((t) => t.name.toLowerCase() === name.toLowerCase());
      return { what: `${name} \u2192 ${place}`, change: { do: 'keepThing', thing: { ...(had ? { id: had.id, ...(had.to ? { to: had.to, since: had.since } : {}) } : {}), name: had?.name ?? name, place } } };
    }
    case 'dues': {
      // "1月8日 14:00 家长会": an hour is no sum of money; it stays behind the words.
      const clock = /(?:上午|下午|晚上|早上|中午)?\s*\b\d{1,2}:\d{2}(?!\d)(?:\s*[ap]m\b)?/i.exec(line);
      const own = clock ? null : said(['bills', 'billYear', 'billOnce']) ?? ((m) => (m ? { what: m.what, change: m.change } : null))(meant(`交${line}`, desk, today).find((x) => x.to === 'billOnce'));
      if (own) return own;
      // "护照 2030-05-01", "Warranty, May 1 2027": something that runs out.
      const all = inDigits(clock ? line.replace(clock[0], ' ') : line);
      const m = DAY.exec(all);
      const day = m && writtenDay(m[0], new Date(`${today}T00:00:00`));
      const text = m ? short(`${all.slice(0, m.index)} ${all.slice(m.index + m[0].length)}`.replace(/到期|过期|有效期|截止|\b(?:expires?|until|valid|due|ends?)\b|[,，:：]/gi, ' ')).replace(/^(?:[之以]?前(?=\s)|[-\u2013\u2014])\s*/, '') : '';
      const whole = clock ? `${text} ${clock[0].trim()}` : text;
      return day && text && !/\d{2,}/.test(text) ? { what: `${whole} ${day}`, change: { do: 'keepDue', due: { text: whole, day, before: 30 } } } : null;
    }
    case 'habits': {
      const own = said(['habits']);
      if (own) return own;
      const m = /^(.+?)[\s,，]+(\d{1,2})[:：](\d{2})$/.exec(line);
      // "读书 周一三五", "Read Mon Wed Fri": on those days only.
      const told = short(m ? m[1] : line);
      const kept = beforeDays(told);
      const name = kept ?? told;
      if (!name || [...name].length > 40 || desk.habits.some((h) => h.name === name)) return null;
      const at = m && Number(m[2]) < 24 ? `${m[2].padStart(2, '0')}:${m[3]}` : undefined;
      return { what: `${name}${at ? ` ${at}` : ''}`, change: { do: 'addHabit', name, on: kept ? daysNamed(told) : [0, 1, 2, 3, 4, 5, 6], ...(at ? { at } : {}) } };
    }
  }
}
