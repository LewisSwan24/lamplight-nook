import { PERSON_CHARS, PERSON_NOTE, type Person } from './people';
import { inDigits } from './datesin';
import { unnumbered } from './namelists';

/** The names and birthdays in a phone's address book file, and the other way (plan-2.1.md K336). Only those two and a note are looked at. Pure. */
export type Card = { name: string; /** MM-DD */ born?: string; note?: string };
const HEADS = /^(?:姓名|名字|称呼|生日|电话|手机|备注|地址|关系|name|first name|last name|birthday|born|phone|mobile|email|notes?|address)$/i;
const DAY_IN = /(?:\d{4}\s*[-/.年]\s*)?\d{1,2}\s*(?:[-/.]|月)\s*\d{1,2}(?!\d)\s*[日号]?|\b(?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\.? \d{1,2}(?:st|nd|rd|th)?\b(?:,? \d{4})?|\b\d{1,2}(?:st|nd|rd|th)? (?:jan|feb|mar|apr|may|june?|july?|aug|sept?|oct|nov|dec)[a-z]*\b(?: \d{4})?/i;
/** "1990-03-05", "3月5日", "5 Nov 1990": the month and the day, the year left out. */
function monthDay(said: string): string | undefined {
  const en = /[a-z]{3}/i.exec(said)?.[0].toLowerCase();
  const at = (en ? said.replace(/\d{4}/, '') : said.replace(/^\d{4}/, '')).match(/\d{1,2}/g)?.map(Number) ?? [];
  const [m, d] = en ? [['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].indexOf(en) + 1, at[0]] : at[0] > 12 ? [at[1], at[0]] : at;
  return m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000, m, 0)).getUTCDate() ? `${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}` : undefined;
}
/** People as they stand in a list or a table, one to a line (plan-2.1.md K524): the name first, a birthday wherever it is, and the rest as a note. */
export function listedPeople(text: string): Card[] {
  const out = new Map<string, Card>();
  const rows = text.normalize('NFKC').split(/\r?\n/);
  // An address book saved as a table has the two halves of a name in columns of their own.
  const heads = rows.find((r) => r.trim())?.split(/\t|,|;/).map((c) => c.trim().replace(/^"|"$/g, '')) ?? [];
  const [given, family] = [heads.findIndex((h) => /^(?:first|given) name$|^名$/i.test(h)), heads.findIndex((h) => /^(?:last|family) name$|^surname$|^姓$/i.test(h))];
  const whole = (row: string): string => {
    if (given < 0 || family < 0) return row;
    const cells = row.split(/\t|,|;/).map((c) => c.trim());
    const [a, b] = [cells[given] ?? '', cells[family] ?? ''];
    const name = /[\u4e00-\u9fff]/.test(a + b) ? b + a : [a, b].filter(Boolean).join(' ');
    return [name, ...cells.filter((_, i) => i !== given && i !== family)].join('\t');
  };
  for (const typed of rows.filter((r, i) => given < 0 || family < 0 || i > rows.findIndex((x) => x.trim())).map(whole)) {
    const line = inDigits(/^\s*\d{1,2}[月./-]\s*\d/.test(typed) ? typed : unnumbered(typed)).trim();
    if (!line) continue;
    const cells = line.split(/\t|,|，|;|；/).map((c) => c.trim());
    if (cells.filter(Boolean).every((c) => HEADS.test(c))) continue;
    const m = DAY_IN.exec(line);
    // A telephone number has no month in it.
    const born = m && !/\d$/.test(line.slice(0, m.index)) ? monthDay(m[0]) : undefined;
    // The number of a telephone begins the next cell: "小王 13800000000 1月5日", "Ann Lee 020 7946 0000".
    const apart = (s: string) => s.replace(/^(\D{1,24}?)\s+(?=\+?\d(?:[ -]?\d){6})/, '$1\t');
    const spaced = apart(line.replace(/^([\u4e00-\u9fff]{2,4})\s+(?=\S)/, '$1\t'));
    const rest = (born ? apart(`${line.slice(0, m!.index)}\t${line.slice(m!.index + m![0].length)}`) : spaced).replace(/(?:的)?(?:生日|出生(?:日期)?)\s*(?:是|:)?|['’]s birthday(?: is| on|:)?|\bbirthday(?: is|:)?|\bborn(?: on)?\b/gi, '\t');
    const [first, ...more] = rest.split(cells.length > 1 || born ? /\t|,|，|;|；|\s+[-–—:]\s*|[:：]|\s*[()（）]\s*/ : /\t|\s{2,}|\s*[:：]\s*/).map((c) => c.trim().replace(/^[-–—:]+|[-–—:]+$/g, '').trim()).filter(Boolean);
    if (!first || /\d{3}/.test(first) || [...first].length > PERSON_CHARS) continue;
    const note = [...more.join('；')].slice(0, PERSON_NOTE).join('');
    if (!out.has(first)) out.set(first, { name: first, ...(born ? { born } : {}), ...(note ? { note } : {}) });
  }
  return [...out.values()].slice(0, 200);
}
const cut = (s: string, max: number) => [...s.replace(/\s+/g, ' ').trim()].slice(0, max).join('');
/** What an old phone writes as =E5=B0=8F, put back into words. */
function quoted(s: string): string {
  const bytes = Array.from(s.matchAll(/=([0-9A-Fa-f]{2})|([^=])/g), (m) => (m[1] ? [parseInt(m[1], 16)] : Array.from(new TextEncoder().encode(m[2])))).flat();
  return new TextDecoder().decode(new Uint8Array(bytes));
}
const plain = (s: string) => s.replace(/\\n/gi, ' ').replace(/\\([,;:\\])/g, '$1');

export function cardsIn(file: string): Card[] {
  // A long line goes on in the next: with a space before it, or, in the old way of writing, after an equals sign.
  const lines = file.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').replace(/(QUOTED-PRINTABLE[^\n]*)((?:=\n[^\n]*)+)/gi, (_, a: string, b: string) => a + b.replace(/=\n/g, '')).split('\n');
  const cards: Card[] = [];
  let now: { name?: string; parts?: string; born?: string; note?: string } | null = null;
  for (const line of lines) {
    const at = line.indexOf(':');
    if (at < 0) continue;
    const [head, value] = [line.slice(0, at).toUpperCase(), /QUOTED-PRINTABLE/i.test(line.slice(0, at)) ? quoted(line.slice(at + 1)) : line.slice(at + 1)];
    const field = head.split(';')[0].split('.').at(-1)!;
    if (field === 'BEGIN' && /VCARD/i.test(value)) now = {};
    if (!now) continue;
    if (field === 'FN') now.name = plain(value);
    else if (field === 'N') {
      // Family name first in the file; written together for a name in characters, the other way round for the rest.
      const [family = '', given = ''] = value.split(/(?<!\\);/).map((s) => plain(s).trim());
      now.parts = /\p{Script=Han}/u.test(family + given) ? family + given : `${given} ${family}`;
    } else if (field === 'BDAY') {
      const m = /(?:\d{4}|--)-?(\d{2})-?(\d{2})(?!\d)/.exec(value);
      if (m && Number(m[1]) >= 1 && Number(m[1]) <= 12 && Number(m[2]) >= 1 && Number(m[2]) <= new Date(Date.UTC(2000, Number(m[1]), 0)).getUTCDate()) now.born = `${m[1]}-${m[2]}`;
    } else if (field === 'NOTE') now.note = plain(value);
    else if (field === 'END') {
      const name = cut(now.name?.trim() || now.parts || '', PERSON_CHARS);
      const note = cut(now.note ?? '', PERSON_NOTE);
      if (name) cards.push({ name, ...(now.born ? { born: now.born } : {}), ...(note ? { note } : {}) });
      now = null;
    }
  }
  // Those with a birthday first: they are what the shop can do something with.
  return cards.filter((c, i) => cards.findIndex((x) => x.name === c.name && x.born === c.born) === i).sort((a, b) => Number(!!b.born) - Number(!!a.born));
}

const safe = (s: string) => s.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
/** The people as a file a phone can take in. A birthday goes without its year, which was never asked for. */
export const cardsOut = (people: readonly Person[]): string =>
  people.map((p) => ['BEGIN:VCARD', 'VERSION:4.0', `FN:${safe(p.name)}`, ...(p.born ? [`BDAY:--${p.born.replace('-', '')}`] : []), ...(p.note ? [`NOTE:${safe(p.note)}`] : []), 'END:VCARD'].join('\r\n')).join('\r\n') + '\r\n';
