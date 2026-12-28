import { localDay } from './localday';

const WEEKDAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const WEEKDAY = '(sun|mon|tue|wed|thu|fri|sat)[a-z]*';
const BEFORE = new RegExp('\\b' + WEEKDAY + '\\.?,?\\s*$', 'i');
const AFTER = new RegExp('^[\\s,(]*' + WEEKDAY + '\\b', 'i');
/** Things that are counted in halves and quarters, at the head of a line. */
const PARTS = /^\s*(?:cups?|tsp|tbsp|tea\w*|table\w*|of|inch|in|lbs?|oz|pounds?|miles?|hours?|price|off|done|the|an?)\b/i;

/** Kept in one place, so that a test can stand in another country. */
export const strokes: { first?: 'month' | 'day' } = {};
/** Which of the two comes first where this computer is; undefined where that does not say it for English. */
export function strokeOrder(where = Intl.DateTimeFormat().resolvedOptions().locale): 'month' | 'day' | undefined {
  return /^en-(?:US|PH)\b/i.test(where) ? 'month' : /^(?:en-(?:GB|AU|NZ|IE|IN|ZA|SG|HK)|fr|de|es|it|pt|nl)\b/i.test(where) ? 'day' : undefined;
}

/**
 * "7/1" and "08/01/2027" in an English line, where it is plainly a day: with a year, a weekday or an hour beside it, or
 * after "due" and "by". The weekday settles which of the two is the month, then the country's own way (`first`), then
 * neither: 'either', and no day is made up.
 */
export function slashDay(line: string, now: Date, first = strokes.first): string | null | 'either' {
  const m = /(?<![\d/.:])(\d{1,2})\/(\d{1,2})(?:\/(20\d{2}|\d{2}))?(?![\d/])/.exec(line);
  if (!m) return null;
  const [before, after] = [line.slice(0, m.index), line.slice(m.index + m[0].length)];
  const weekday = (BEFORE.exec(before) ?? AFTER.exec(after))?.[1].toLowerCase();
  const plain = m[3] || weekday || /\b(?:due|by|on|before|from|until|till)\s+$/i.test(before) || /^,?\s+(?:at\s+|@\s*)?(?:\d{1,2}[:.]\d{2}|\d{1,2}\s*[ap]\.?m\b|noon\b)/i.test(after)
    || (!before.trim() && /^\s+[a-z]/i.test(after) && !PARTS.test(after));
  if (!plain) return null;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const read = (month: number, day: number): Date | null => {
    const on = (year: number) => { const d = new Date(year, month - 1, day); return month >= 1 && d.getMonth() === month - 1 && d.getDate() === day ? d : null; };
    if (m[3]) return on(Number(m[3].length === 2 ? `20${m[3]}` : m[3]));
    const d = on(today.getFullYear());
    return d && d < today ? on(today.getFullYear() + 1) : d;
  };
  const [p, q] = [Number(m[1]), Number(m[2])];
  const [monthFirst, dayFirst] = [read(p, q), read(q, p)];
  if (!monthFirst || !dayFirst) { const only = monthFirst ?? dayFirst; return only && localDay(only); }
  const goes = [monthFirst, dayFirst].filter((d) => WEEKDAYS[d.getDay()] === weekday);
  if (goes.length === 1) return localDay(goes[0]);
  if (first) return localDay(first === 'month' ? monthFirst : dayFirst);
  return p === q ? localDay(monthFirst) : 'either';
}
strokes.first = strokeOrder();
