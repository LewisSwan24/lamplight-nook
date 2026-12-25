import { alsoThen } from '../../shared/alsothen';
import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { mondayOf } from '../../shared/week';
import { el } from './dom';
import { showDid } from './did';
import { showMonthSum } from './monthsum';
import { money } from './purse';
import { showWeek } from './week';
import { showYear } from './year';
import { showYearSum } from './yearsum';

const A = strings.ui.alsoThen;
const num = (n: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 1 }).format(n);
const list = (l: readonly string[]) => l.join(strings.app.listSeparator);

/** The small daily things between two days, a line each (plan-2.1.md K395). `week`: with what the longer summaries say in their own way. */
export function alsoLines(desk: Desk, from: string, to: string, week = false): string[] {
  const a = alsoThen(desk, from, to);
  return [
    ...a.gauges.map((g) => fill(g.n > 1 && g.from !== g.to ? A.gauge : A.gaugeOne, { name: g.name, n: String(g.n), mean: num(g.mean), from: num(g.from), to: num(g.to), unit: g.unit })),
    a.aims.length ? fill(A.aims, { list: list(a.aims.map((x) => `${x.name} ${num(x.n / 100)}${x.unit ? ` ${x.unit}` : ''}`)) }) : '',
    week && a.habits.length ? fill(A.habits, { list: list(a.habits.map((h) => fill(A.habit, { name: h.name, n: String(h.n) }))) }) : '',
    a.water ? fill(A.water, { days: String(a.water.days), full: String(a.water.full) }) : '',
    a.chores ? fill(A.chores, { n: String(a.chores) }) : '',
    week && a.books.length ? fill(A.books, { list: list(a.books) }) : '',
    a.films ? fill(A.films, { n: String(a.films) }) : '',
    week && a.out ? fill(A.out, { sum: money(a.out) }) : '', week && a.in ? fill(A.in, { sum: money(a.in) }) : '',
    week && a.moods.some(Boolean) ? fill(A.moods, { list: list(a.moods.flatMap((n, i) => (n ? [fill(A.habit, { name: strings.ui.month.moods[i], n: String(n) })] : [])).reverse()) }) : '',
  ].filter(Boolean);
}
export const alsoList = (lines: readonly string[]) => (lines.length ? el('section', {}, el('h4', {}, A.title), el('ul.week-list', {}, ...lines.map((l) => el('li', {}, l)))) : null);

const SPANS = ['week', 'month', 'year', 'squares', 'did'] as const;
export type Span = (typeof SPANS)[number];
let last: Span = 'week';
/** One card for all of them: a week, a month or a year, kept at the time one is looking at, the year in squares, and what was ticked off. */
export function spanTabs(api: LamplightApi, today: string, at: Span, day: string): HTMLElement {
  last = at;
  const to = (s: Span) => void openSpan(api, today, s, day > today ? today : day);
  return el('div.kind-chips', { role: 'group', 'aria-label': A.spans }, ...SPANS.map((s) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(s === at), onclick: () => to(s) }, A.span[s])));
}
export const openSpan = (api: LamplightApi, today: string, span: Span = last, day = today) => (span === 'squares' ? showYear(api, today) : span === 'did' ? showDid(api, today) : span === 'week' ? showWeek(api, today, mondayOf(day)) : span === 'month' ? showMonthSum(api, today, day.slice(0, 7)) : showYearSum(api, today, day.slice(0, 4)));
