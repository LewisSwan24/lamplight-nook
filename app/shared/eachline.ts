import type { Desk, DeskChange } from './desk';
import { inDigits } from './datesin';
import { BLOCK_CHARS, later, longOf, type Block } from './dayplan';
import { fill, locale, strings } from './i18n';
import { meant, paidWords } from './oneline';
import { pastDay, writtenDay } from './saiddays';
import { paidIn } from './split';
import { bare, spanIn } from './weekly';
import { timeIn } from './when';

/** A list pasted into a card that keeps one thing at a time (plan-2.1.md K525): what each line would be there. Pure. */
export type ListedIn = 'reading' | 'counts' | 'chores' | 'things' | 'dues' | 'habits' | 'purse' | 'gauge' | 'plan' | 'split';
export type EachLine = { /** As it will stand. */ what: string; change: DeskChange };
const cells = (line: string) => line.split(/\t|\s{2,}|\s*[,，;；|]\s*|\s+[-\u2013\u2014]\s+|\s*[:：]\s*/).map((c) => c.trim()).filter(Boolean);
const HEAD = /^(?:书名|作者|名字|名称|东西|放在哪儿?|位置|日期|事情|家务|多久一次|title|author|name|item|place|where|date|what|event|how often)$/i;
const DAY = /(?:\d{4}\s*[-/.年]\s*)?\d{1,2}\s*(?:[-/.]|月)\s*\d{1,2}(?!\d)\s*[日号]?|\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4})?|\b\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b(?: \d{4})?/i;
const short = (s: string) => s.replace(/\s+/g, ' ').trim();

export function eachLine(to: ListedIn, typed: string, desk: Desk, today: string, id?: string): EachLine | null {
  const line = short(typed.normalize('NFKC'));
  const parts = cells(typed.normalize('NFKC'));
  if (!line || (parts.length > 1 && parts.every((p) => HEAD.test(p)))) return null;
  const said = (kinds: readonly string[]) => { const m = meant(line, desk, today).find((x) => kinds.includes(x.to)); return m ? { what: m.what, change: m.change } : null; };
  switch (to) {
    case 'split': {
      const p = paidIn(line, desk.split.who);
      return p ? { what: paidWords(p, desk.split.who), change: { do: 'split', paid: [...desk.split.paid, p] } } : null;
    }
    case 'plan': {
      // "9:00 起床", "9:30-10:00 早饭", "下午3点半 开会" for the day `id`; one with no end goes on for an hour, or until the next begins.
      const day = id ?? today;
      const span = spanIn(line);
      const m = span ? null : /^(?:凌晨|早上|早晨|上午|中午|下午|傍晚|晚上|今晚)?\s*(?:\d{1,2}[:：]\d{2}|\d{1,2}\s*点(?:半|一刻|三刻|钟|\d{1,2}分?)?|\d{1,2}(?=\s*(?:am|pm)))\s*(?:am\b|pm\b)?|\bat \d{1,2}(?:[:：]\d{2})?\s*(?:am|pm)?\s*$/i.exec(line);
      const at = span?.at ?? (m ? timeIn(m[0]) : null);
      const text = [...short(span ? bare(span.rest) : m ? `${line.slice(0, m.index)} ${line.slice(m.index + m[0].length)}` : '').replace(/^[-\u2013\u2014:：,，]\s*/, '')].slice(0, BLOCK_CHARS).join('');
      if (!at || !text) return null;
      const b: Block = { at, to: span?.to ?? later(at, 60), text };
      const had = desk.plan[day] ?? [];
      if (had.some((x) => x.at === b.at && x.text === b.text)) return null;
      const cut = had.map((x) => (x.at < at && x.to > at && longOf(x) === 60 && !x.done ? { ...x, to: at } : x));
      return { what: `${b.at}\u2013${b.to} ${text}`, change: { do: 'planDay', day, blocks: [...cut, b].sort((x, y) => x.at.localeCompare(y.at)) } };
    }
    case 'purse': {
      const own = said(['purse']);
      if (own) return own;
      // Longer ago than one would say it in a line of its own, but plain enough in a list.
      const m = /^(?:\d{4}\s*[-/.年]\s*)?\d{1,2}\s*[-/.月]\s*\d{1,2}\s*[日号]?[\s,，:：]+(?=\D)/.exec(line);
      const day = m && pastDay(m[0], today);
      const as = day ? meant(line.slice(m![0].length), desk, today).find((x) => x.to === 'purse') : undefined;
      return as?.change.do === 'keepLine' ? { what: `${as.what} (${day})`, change: { do: 'keepLine', line: { ...as.change.line, day: day! } } } : null;
    }
    case 'gauge': {
      // "12-20 65.2", "3月5日 120/80 早上": the day, the number or the two, and a word about it.
      const g = desk.gauges.find((x) => x.id === id);
      const all = inDigits(line);
      const m = /^(\d{4}\s*[-/.年]\s*\d{1,2}\s*[-/.月]\s*\d{1,2}\s*日?|\d{1,2}\s*[-/月]\s*\d{1,2}\s*日?(?=\s|[,，:：])|今天|昨天|today|yesterday|[a-z]{3,9}\.? \d{1,2}(?:,? \d{4})?)[\s,，:：]+/i.exec(all);
      const day = m ? pastDay(m[1], today) : null;
      const n = m && /^(-?\d+(?:\.\d+)?)(?:\s*[/,，\s]\s*(\d+(?:\.\d+)?))?\s*(.*)$/.exec(all.slice(m[0].length));
      if (!g || !day || !n || (g.two && !n[2])) return null;
      const note = (g.two ? n[3] : `${n[2] ?? ''} ${n[3]}`).replace(g.unit, '').replace(/^[\s,，]+|[\s,，]+$/g, '');
      return { what: `${day}: ${n[1]}${g.two ? `/${n[2]}` : ''} ${g.unit}${note ? `, ${note}` : ''}`, change: { do: 'markGauge', id: g.id, mark: { day, v: Number(n[1]), ...(g.two ? { w: Number(n[2]) } : {}), ...(note ? { note } : {}) } } };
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
      // "洗窗帘 90" and "换滤芯, 6 months"; once a week where nothing is said.
      const m = /^(.+?)[\s,，:：]+(\d{1,3})\s*(天|周|个月|月|days?|weeks?|months?)?$/i.exec(line);
      const often = m ? null : /^(.+?)[\s,，:：]+(每天|每周|每月|每季度?|每半年|每年|daily|weekly|monthly|quarterly|yearly)(?:一次)?$/i.exec(line);
      const every = often ? (/天|dai/i.test(often[2]) ? 1 : /周|week/i.test(often[2]) ? 7 : /季|quart/i.test(often[2]) ? 91 : /半年/.test(often[2]) ? 182 : /年|year/i.test(often[2]) ? 365 : 30) : m ? Number(m[2]) * (/周|week/i.test(m[3] ?? '') ? 7 : /月|month/i.test(m[3] ?? '') ? 30 : 1) : 7;
      const name = short(often?.[1] ?? m?.[1] ?? line);
      if (!name || every < 1 || every > 730 || desk.chores.some((c) => c.name === name)) return null;
      return { what: `${name}${strings.ui.answers.and}${fill(strings.ui.chores.every, { n: String(every) })}`, change: { do: 'addChore', name, every } };
    }
    case 'things': {
      const own = said(['things', 'lent']);
      if (own) return own;
      const [name, place] = parts.length > 1 ? parts : line.split(/\s(.+)/);
      if (!name || !place) return null;
      const had = desk.things.find((t) => t.name.toLowerCase() === name.toLowerCase());
      return { what: `${name} \u2192 ${place}`, change: { do: 'keepThing', thing: { ...(had ? { id: had.id, ...(had.to ? { to: had.to, since: had.since } : {}) } : {}), name: had?.name ?? name, place } } };
    }
    case 'dues': {
      const own = said(['bills', 'billYear', 'billOnce']) ?? ((m) => (m ? { what: m.what, change: m.change } : null))(meant(`交${line}`, desk, today).find((x) => x.to === 'billOnce'));
      if (own) return own;
      // "护照 2030-05-01", "Warranty, May 1 2027": something that runs out.
      const m = DAY.exec(inDigits(line));
      const day = m && writtenDay(m[0], new Date(`${today}T00:00:00`));
      const all = inDigits(line);
      const text = m ? short(`${all.slice(0, m.index)} ${all.slice(m.index + m[0].length)}`.replace(/到期|过期|有效期|截止|\b(?:expires?|until|valid|due|ends?)\b|[,，:：]/gi, ' ')) : '';
      return day && text && !/\d{2,}/.test(text) ? { what: `${text} ${day}`, change: { do: 'keepDue', due: { text, day, before: 30 } } } : null;
    }
    case 'habits': {
      const own = said(['habits']);
      if (own) return own;
      const m = /^(.+?)[\s,，]+(\d{1,2})[:：](\d{2})$/.exec(line);
      const name = short(m ? m[1] : line);
      if (!name || [...name].length > 40 || desk.habits.some((h) => h.name === name)) return null;
      const at = m && Number(m[2]) < 24 ? `${m[2].padStart(2, '0')}:${m[3]}` : undefined;
      return { what: `${name}${at ? ` ${at}` : ''}`, change: { do: 'addHabit', name, on: [0, 1, 2, 3, 4, 5, 6], ...(at ? { at } : {}) } };
    }
  }
}
