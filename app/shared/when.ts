/**
 * A time of day out of a note's words (plan-2.1.md K52): "15:30", "3pm", "下午三点半". Hours one to six said bare are
 * taken for the afternoon. Pure; null when there is none.
 */
const HAN: Record<string, number> = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12 };
const LATE = /下午|傍晚|晚上|今晚|明晚|夜里/;
/** What is had in the evening, so that "晚饭7点" and "dinner at 7" are not at breakfast time (plan-2.1.md K456). */
const EVENING = /晚饭|晚餐|夜宵|\b(?:dinner|supper|evening|tonight|night)\b/;
const MORNING = /早|上午|\b(?:morning|breakfast)\b/;
const NIGHT = /晚上|今晚|明晚|夜里/;
/** Past midnight, as in "今晚两点": the small hours of the day after (plan-2.1.md K455). */
export const smallHours = (words: string, at: string) => at < '05:00' && NIGHT.test(words.normalize('NFKC'));
/** An hour on the clock's face with what was said before it: twelve at night ends the day, and two at night comes before dawn. */
const hourOf = (h: number, m: number, said: string) => (NIGHT.test(said) && h === 12 ? (m ? [0, m] : [23, 59]) : NIGHT.test(said) && h < 5 ? [h, m] : /凌晨/.test(said) && h === 12 ? [0, m] : LATE.test(said) && h < 12 ? [h + 12, m] : [h, m]) as [number, number];
const TENS = /^(?:([二三四五])?十)?([一二三四五六七八九])?$/;
/** "四十", "零五", "一刻". */
function minutesOf(s: string): number {
  if (/^\d+$/.test(s)) return Number(s);
  if (s.endsWith('刻')) return HAN[s[0]] * 15;
  const m = TENS.exec(s.replace('零', ''));
  return m ? (s.includes('十') ? (m[1] ? HAN[m[1]] : 1) * 10 : 0) + (m[2] ? HAN[m[2]] : 0) : 0;
}
const two = (n: number) => String(n).padStart(2, '0');
const time = (h: number, m: number) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? `${two(h)}:${two(m)}` : null);
export const timeOk = (v: unknown): v is string => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const EN_HOURS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve'];
const hourSaid = (s: string) => (/^\d/.test(s) ? Number(s) : EN_HOURS.indexOf(s) + 1);
const HOUR_EN = `(\\d{1,2}|${EN_HOURS.join('|')})`;
const HAN_HOUR = '(\\d{1,2}|十[一二]?|[一二两三四五六七八九])';
/** The many ways of writing an hour brought to a few (plan-2.1.md K502): "3:30 p.m.", "PM 3:20", "3.30pm", "half past three", "差五分八点", "晚八点". */
const spelt = (words: string): string => words.normalize('NFKC').toLowerCase().replace(/差一刻钟?/g, '差15分')
  // "2-4pm" begins at two in the afternoon, and "11-1pm" before noon.
  .replace(/(?<![\d:.\/-])(\d{1,2})(:\d{2})?\s*(?:-|–|—|~|to)\s*(\d{1,2})(:\d{2})?\s*([ap])\.?m\b/g, (_, a: string, am: string | undefined, b: string, bm: string | undefined, half: string) => `${a}${am ?? (bm ? ':00' : '')}${half === 'p' && Number(a) % 12 > Number(b) % 12 ? 'a' : half}m to ${b}${bm ?? ''}${half}m`)
  .replace(/(?<=\d\s?)([ap])\.\s?m\b\.?/g, '$1m')
  // "3-5点" begins at three; "14时30分"; "Sat 9-10", with no month after it.
  .replace(/(?<![\d:.\/-])(\d{1,2})\s*(?:-|–|—|~|到|至)\s*(\d{1,2})\s*点/g, '$1点到$2点')
  .replace(/(?<=[日号午晨早晚上夜\s(（]|^)(\d{1,2})时(?=$|[\s\d,，。、)）前开到至整]|[\u4e00-\u9fff]{2})(?!时?[间候代段长常刻期光])/g, '$1点')
  .replace(/\b((?:mon|tue|wed|thu|fri|sat|sun)[a-z]*\.?,? )(\d{1,2})\s*(?:-|–|to)\s*(\d{1,2})\b(?![\d:.\/-]|(?:st|nd|rd|th)|\s*[ap]\.?m|\s+(?:of |jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec))/g, '$1$2点到$3点')
  .replace(/(?<!\bi |\d ?)\b([ap]m)\s+(\d{1,2}(?::\d{2})?)(?![\d:])(?!\s*[ap]m)/g, '$2 $1')
  .replace(/(?<![\d.])(\d{1,2})[.h](\d{2})\s*(?=[ap]m\b)/g, '$1:$2 ').replace(/(?<![\d.])(\d{1,2})h([0-5]\d)\b/g, '$1:$2')
  .replace(new RegExp(`\\b(half|quarter) past ${HOUR_EN}\\b`, 'g'), (_, part: string, h: string) => `${hourSaid(h)}点${part === 'half' ? 30 : 15}分`)
  .replace(new RegExp(`\\b(?:a )?quarter to ${HOUR_EN}\\b`, 'g'), (_, h: string) => `${(hourSaid(h) + 10) % 12 + 1}点45分`)
  .replace(new RegExp(`\\b${HOUR_EN} ?o['\u2019]?clock\\b`, 'g'), (_, h: string) => `${hourSaid(h)}点0分`)
  .replace(new RegExp(`差\\s*(\\d{1,2}|[一二三四五六七八九十]{1,2})\\s*分钟?\\s*(?:到)?${HAN_HOUR}\\s*点|${HAN_HOUR}\\s*点差\\s*(\\d{1,2}|[一二三四五六七八九十]{1,2})\\s*分`, 'g'), (_, m1: string, h1: string, h2: string, m2: string) => { const h = h1 ?? h2; return `${((/^\d/.test(h) ? Number(h) : HAN[h]) + 10) % 12 + 1}点${60 - minutesOf(m1 ?? m2)}分`; })
  .replace(/点钟/g, '点0分').replace(/(早|晚)(?=\s*(?:\d{1,2}|[一二两三四五六七八九十]{1,2})\s*点)/g, '$1上').replace(/半夜|深夜|午夜/g, '夜里');

export function timeIn(words: string): string | null {
  const text = spelt(words);
  const clock = /(?<!\d)(\d{1,2}):(\d{2})(?!\d)\s*(am|pm)?/.exec(text);
  if (clock) {
    const h = Number(clock[1]);
    if (clock[3]) return time((h % 12) + (clock[3] === 'pm' ? 12 : 0), Number(clock[2]));
    // Nobody means the small hours by a bare "3:30", and dinner at 7:30 is in the evening.
    const early = MORNING.test(text) || NIGHT.test(text) || /凌晨/.test(text);
    if (!early && !/^0/.test(clock[1]) && h < 12 && ((h >= 1 && h <= 4) || EVENING.test(text))) return time(h + 12, Number(clock[2]));
    return time(...hourOf(h, Number(clock[2]), text.slice(0, clock.index)));
  }
  const english = /(?<![\d.])(\d{1,2})\s*(am|pm)\b/.exec(text);
  if (english) return time((Number(english[1]) % 12) + (english[2] === 'pm' ? 12 : 0), 0);
  if (/\bnoon\b|正午/.test(text)) return '12:00';
  if (/\bmidnight\b/.test(text)) return '23:59';
  const at = /^at (\d{1,2})(?= [a-z])/.exec(text) ?? /\b(?:at|before) (\d{1,2})(?=$|[,.!;]|\s+(?:at night|on|with|for|in|to|sharp|today|tonight|tomorrow|this|next|(?:mon|tues|wednes|thurs|fri|satur|sun)day)\b)/.exec(text) ?? /\b(?:morning|afternoon|evening|tonight|night) at (\d{1,2})(?![\d:.])/.exec(text);
  if (at) {
    const h = Number(at[1]);
    if (MORNING.test(text) || (h <= 4 && /\bnight\b/.test(text))) return time(h, 0);
    if (h === 12 && /\b(?:night|tonight)\b/.test(text)) return '23:59';
    return time(h < 12 && ((h >= 1 && h <= 6) || EVENING.test(text)) ? h + 12 : h, 0);
  }
  const han = /(?<!第\s*)(?<!第\s*\d)(凌晨|早上|上午|中午|下午|傍晚|晚上|今晚|明晚|明早|夜里)?\s*(\d{1,2}|十[一二]?|[一二两三四五六七八九])\s*点(?:(半)|([一三]刻|(?:\d{1,2}|零?[一二三四五六七八九十]{1,3})分|(?:[0-5]\d|零[一二三四五六七八九]|[二三四五]?十[一二三四五六七八九]?)(?![\d个人块元点分件份页]))分?)?/.exec(text);
  if (!han) return null;
  const digits = /^\d/.test(han[2]);
  // "有一点事" is no hour: a bare number in characters needs a part of the day or a half beside it.
  if (!digits && !han[1] && !han[3] && !han[4]) return null;
  const h = digits ? Number(han[2]) : HAN[han[2]];
  const m = han[3] ? 30 : han[4] ? minutesOf(han[4].replace('分', '')) : 0;
  if (han[1] && han[1] !== '中午') return time(...hourOf(h, m, han[1]));
  return time((han[1] ? h < 11 : h < 12 && ((h >= 1 && h <= 6) || EVENING.test(text))) ? h + 12 : h, m);
}

/** The moment a day and a time stand for, on this computer's clock. */
export const momentOf = (day: string, at: string) => new Date(`${day}T${at}:00`).getTime();
