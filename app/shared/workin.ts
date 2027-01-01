import { LONG_EN, LONG_ZH, minutesIn } from './oneline';
import { pastDay } from './saiddays';
import { spanIn } from './weekly';
import { readWork, type Work } from './worktime';

const WHEN = /^(今天|昨天|前天|\d{4}[-/年.]\d{1,2}[-/月.]\d{1,2}日?|\d{1,2}月\d{1,2}[日号]?|\d{1,2}[-/]\d{1,2}(?![\d:])|\d{1,2}[日号]|(?:周|星期)[一二三四五六日天]|today|yesterday|(?:mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?\b|(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.? \d{1,2}\b)[\s,，:：]*/i;
const EN = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const back = (today: string, n: number) => new Date(Date.parse(`${today}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);
function dayWritten(said: string, today: string): string | null {
  if (said === '前天') return back(today, 2);
  const week = /^(?:周|星期)(.)$/.exec(said);
  const on = week ? '一二三四五六日'.indexOf(week[1] === '天' ? '日' : week[1]) : EN.indexOf(said.slice(0, 3).toLowerCase());
  if (week || (on >= 0 && !/\d/.test(said))) return back(today, ((new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7 - on + 7) % 7);
  return pastDay(said, today);
}
/** "昨天 王总 改海报 2.5小时", "Mon Ann logo 9:30-11:45": the day, who it was for, what, and how long. The first word is who. */
export function workIn(line: string, today: string): Omit<Work, 'id'> | null {
  let text = line.normalize('NFKC').trim();
  const when = WHEN.exec(text);
  const day = when ? dayWritten(when[1], today) : today;
  if (when) text = text.slice(when[0].length);
  const long = new RegExp(LONG_ZH).exec(text) ?? new RegExp(`\\b${LONG_EN}`, 'i').exec(text);
  const span = long ? null : spanIn(text);
  const minutes = long ? minutesIn(long[0]) : span ? [span.to, span.at].map((t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3))).reduce((a, b) => a - b) : 0;
  const rest = (long ? `${text.slice(0, long.index)} ${text.slice(long.index + long[0].length)}` : span?.rest ?? '').replace(/^[\s,，:：]+|[\s,，:：]+$/g, '').replace(/\s+/g, ' ');
  const [who, ...what] = rest.split(/[\s,，:：]+/);
  return day ? readWork({ who, what: what.join(' '), day, minutes }) : null;
}
