import { daysSaid } from './saiddays';

/** Tonight's homework, out of the message a school sends (D5). Under `desk.homework`. Pure. */
export type Homework = {
  /** h<time> */ id: string; /** Whose, where there is more than one child. */ who?: string; subject?: string; text: string;
  /** The day it is for. */ due: string; /** To be put in the bag, not done. */ bring?: true; done?: string;
};
export const [HOMEWORK_MOST, HOMEWORK_CHARS, SUBJECT_CHARS, HOMEWORK_DAYS] = [300, 160, 12, 60];
const words = (v: unknown, n: number) => (typeof v === 'string' ? [...v.replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '');
const dayOk = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(`${v}T00:00:00Z`));
export function readHomework(v: unknown): Omit<Homework, 'id'> | null {
  const h = (v && typeof v === 'object' ? v : {}) as Partial<Homework>;
  const [who, subject, text] = [words(h.who, 12), words(h.subject, SUBJECT_CHARS), words(h.text, HOMEWORK_CHARS)];
  return text && dayOk(h.due) ? { ...(who ? { who } : {}), ...(subject ? { subject } : {}), text, due: h.due, ...(h.bring === true ? { bring: true as const } : {}), ...(dayOk(h.done) ? { done: h.done } : {}) } : null;
}
export const readHomeworks = (v: unknown): Homework[] => (Array.isArray(v) ? v : []).flatMap((x): Homework[] => { const h = readHomework(x); return h && /^h\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...h }] : []; }).slice(-HOMEWORK_MOST);
/** What was for long ago goes, done or not. */
export const tidied = (all: readonly Homework[], today: string): Homework[] => all.filter((h) => Date.parse(today) - Date.parse(h.due) <= HOMEWORK_DAYS * 86_400_000);

export const SUBJECTS = '语文|数学|英语|科学|道德与法治|道法|思想品德|历史|地理|生物|物理|化学|政治|美术|音乐|体育|劳动|信息技术|信息|书法|阅读|英文|数奥|english|maths?|mathematics|science|history|geography|biology|physics|chemistry|art|music|p\\.?e\\.?|reading|spelling|chinese|french|spanish|ict|computing|literacy|numeracy';
const SUBJECT = new RegExp(`^[【\\[(（]?\\s*(${SUBJECTS})\\s*(?:作业|homework)?\\s*(?:[】\\])）]\\s*[:：]?|[:：]|(?=\\s*(?:\\d{1,2}[.、)）]|[①-⑩]))|(?:\\s+-\\s+)|$)\\s*`, 'i');
/** "1." and "①" begin a new one; "P12-13" and "1.5" do not. */
const NEXT = /(?:^|[\s;；。，,])(?:\d{1,2}\s*[.、)）](?!\d)|[①-⑩]|[-•·*](?=\s))\s*/;
const CHAT = /^(?:各位)?(?:家长|同学)(?:们|朋友)*(?:大家)?(?:晚上|下午|早上)?好?[!！,，。:：]?$|^(?:今[日天]|\d{1,2}月\d{1,2}日|星期.|周.)?\s*(?:的)?(?:回家|家庭)?作业(?:如下)?[:：]?$|收到(?:请)?回复|^(?:请)?(?:家长)?(?:签字|督促|配合)|^谢谢|辛苦(?:家长|了)|^(?:dear|hi|hello)\b.*|^(?:tonight'?s?|today'?s?)?\s*homework\s*:?$|^(?:thank you|thanks|kind regards)/i;
const BRING = /^(?:(?:明天|明日|周.|星期.|请|记得|别忘了?|需要?|要)\s*)*(?:带|穿|准备好?)(?!读|领|着)|^(?:please\s+|remember to\s+|don'?t forget to\s+)*(?:bring|wear|pack)\b/i;
const nextDay = (day: string) => new Date(Date.parse(`${day}T00:00:00Z`) + 86_400_000).toISOString().slice(0, 10);
/** A school's message, a thing at a time: the subject it stands under, the day it is for when it says one, and what only has to be in the bag. */
export function homeworkIn(pasted: string, today: string, who = ''): Omit<Homework, 'id'>[] {
  const now = new Date(`${today}T12:00:00`);
  const out: Omit<Homework, 'id'>[] = [];
  let subject = '';
  for (const raw of pasted.replace(/[\uFF10-\uFF19\uFF08\uFF09\u3000]/g, (c) => c.normalize('NFKC')).split(/\r?\n/)) {
    let line = raw.trim();
    // Who sent it and when, as a chat copies it.
    if (!line || CHAT.test(line) || /^\S{1,20}\s+(?:\d{4}[-/]\d{1,2}[-/]\d{1,2}\s+)?\d{1,2}:\d{2}(?::\d{2})?$/.test(line)) continue;
    const m = SUBJECT.exec(line);
    if (m) { subject = m[1]; line = line.slice(m[0].length); }
    for (const part of line.split(NEXT)) {
      const text = part.trim().replace(/[;；。，,]+$/, '');
      if (!text || CHAT.test(text)) continue;
      const day = daysSaid(text, now).map((d) => d.day).find((d) => d > today);
      const one = readHomework({ who, subject, text, due: day ?? nextDay(today), bring: BRING.test(text) || undefined });
      if (one) out.push(one);
    }
  }
  return out.slice(0, 40);
}
/** The same message pasted twice brings nothing twice. */
export const newOnes = (all: readonly Homework[], more: readonly Omit<Homework, 'id'>[]): Omit<Homework, 'id'>[] => more.filter((m) => !all.some((h) => h.text === m.text && h.subject === m.subject && h.who === m.who && h.due === m.due));
export const toDo = (all: readonly Homework[]): Homework[] => all.filter((h) => !h.done);
/** What goes in the bag on the same days of every week. Under `desk.schoolBag`. */
export type BagItem = { /** w<time> */ id: string; who?: string; text: string; /** 0 for Sunday. */ days: number[] };
export const BAG_MOST = 40;
export function readBagItem(v: unknown): Omit<BagItem, 'id'> | null {
  const b = (v && typeof v === 'object' ? v : {}) as Partial<BagItem>;
  const [who, text, days] = [words(b.who, 12), words(b.text, 60), [...new Set(Array.isArray(b.days) ? b.days : [])].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort()];
  return text && days.length ? { ...(who ? { who } : {}), text, days } : null;
}
export const readBag = (v: unknown): BagItem[] => (Array.isArray(v) ? v : []).flatMap((x): BagItem[] => { const b = readBagItem(x); return b && /^w\d{1,18}$/.test(String(x.id)) ? [{ id: x.id, ...b }] : []; }).slice(0, BAG_MOST);
const DAY = '(?:(?:周|星期|礼拜)[一二三四五六日天]|(?:mon|tues?|wed(?:nes)?|thu(?:rs)?|fri|sat(?:ur)?|sun)(?:days?)?(?![a-z]))';
const DAYS = new RegExp(`^(?:每个?|every\\s+|on\\s+)?(每?天|day|weekdays?|${DAY}(?:\\s*(?:、|,|，|和|及|与|and|&|到|至|to|-|–)?\\s*${DAY})*)\\s*(?:都|要|需要)?(?:带上?|穿|bring|wear|pack)?\\s*[:：,，]?\\s*(.+)$`, 'i');
const dayNo = (s: string): number => { const zh = '日一二三四五六天'.indexOf(s.at(-1)!); return zh >= 0 ? zh % 7 : ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].indexOf(s.slice(0, 3).toLowerCase()); };
/** "周三 跳绳、运动服", "Mondays and Thursdays library book": on which days, and what. */
export function bagIn(line: string): { days: number[]; text: string } | null {
  const m = DAYS.exec(line.normalize('NFKC').trim());
  if (!m || new RegExp(`^${DAY}$`, 'i').test(line.trim())) return null;
  const named = [...m[1].matchAll(new RegExp(DAY, 'gi'))];
  const days = named.flatMap((d, i) => {
    const [to, from] = [dayNo(d[0]), i ? dayNo(named[i - 1][0]) : -1];
    const through = i && /到|至|to|-|–/.test(m[1].slice(named[i - 1].index + named[i - 1][0].length, d.index));
    return through ? Array.from({ length: (to - from + 7) % 7 }, (_, k) => (from + 1 + k) % 7) : [to];
  });
  return readBagItem({ text: m[2], days: named.length ? days : [1, 2, 3, 4, 5] }) as { days: number[]; text: string } | null;
}
/** "明天带跳绳" and "please bring a rope" are about the thing itself. */
export const thingOf = (text: string): string => text.replace(BRING, '').replace(/^上/, '').replace(/\s+(?:tomorrow|on \w+day)[.!]?$/i, '').trim() || text;
/** What of it is for this day and does not stand on the list already, in the words of the school or in these. */
export const bagFor = (bag: readonly BagItem[], all: readonly Homework[], due: string): Omit<Homework, 'id'>[] =>
  newOnes(all, bag.filter((b) => b.days.includes(new Date(`${due}T00:00:00Z`).getUTCDay()) && !all.some((h) => h.bring && h.due === due && h.who === b.who && thingOf(h.text).toLowerCase() === b.text.toLowerCase())).map((b) => ({ ...(b.who ? { who: b.who } : {}), text: b.text, due, bring: true as const })));
/** By the day it is for: what is to be done, a subject after the other, and then what goes in the bag. */
export function byDue(all: readonly Homework[], today: string): { due: string; work: Homework[]; bring: Homework[] }[] {
  const near = all.filter((h) => h.due >= today || !h.done);
  const order = (list: Homework[]) => { const first = [...new Set(list.map((h) => h.subject ?? ''))]; return [...list].sort((a, b) => first.indexOf(a.subject ?? '') - first.indexOf(b.subject ?? '')); };
  return [...new Set(near.map((h) => h.due))].sort().map((due) => { const of = near.filter((h) => h.due === due); return { due, work: order(of.filter((h) => !h.bring)), bring: of.filter((h) => h.bring) }; });
}
