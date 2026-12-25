import { fill, locale, strings } from '../../shared/i18n';
import { monthName } from '../../shared/localday';
import { monthsFrom } from '../../shared/month';
import { emptyMonth, monthSum, type MonthSum } from '../../shared/monthsum';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { minutesWords } from './focus';
import { closeButton, replaceOpen } from './panels';
import { money } from './purse';
import { workIconEl } from './shelf';
import { alsoLines, alsoList, spanTabs } from './sums3';

const S = strings.ui.monthSum;
type Row = [string, string, string];
/** Each count beside the month before it; what neither month had is left out. */
function rows(m: MonthSum, was: MonthSum): Row[] {
  const n = (label: string, a: number, b: number, say: (n: number) => string = String): Row[] => (a || b ? [[label, say(a), say(b)]] : []);
  return [...n(S.made, m.made.length, was.made.length), ...n(S.changed, m.changed, was.changed), ...n(S.focus, m.minutes, was.minutes, (x) => (x ? minutesWords(x) : '0')), ...n(S.ticked, m.ticked, was.ticked),
    ...n(S.written, m.written, was.written), ...n(S.books, m.books.length, was.books.length), ...n(S.out, m.out, was.out, money), ...n(S.in, m.in, was.in, money)];
}
const habitLine = (h: MonthSum['habits'][number]) => fill(S.habit, { name: h.name, did: String(h.did), of: String(h.of) });

export function monthSumText(m: MonthSum, was: MonthSum, also: readonly string[] = []): string {
  const flat = (s: string) => s.replace(/\s+/g, ' ').replaceAll('|', '\\|');
  const part = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, '', ...lines.map((l) => `- ${flat(l)}`), ''] : []);
  return [`# ${monthName(m.month, locale())}`, '', `| | ${S.this} | ${S.last} |`, '|---|---|---|', ...rows(m, was).map((r) => `| ${r.map(flat).join(' | ')} |`), '',
    ...part(S.made, m.made.map((w) => w.title)), ...part(S.habits, m.habits.map(habitLine)), ...part(strings.ui.alsoThen.title, [...also]), ...part(S.books, m.books),
    ...part(S.moods, m.moods.flatMap((n, i) => (n ? [`${strings.ui.month.moods[i]} ${n}`] : [])).reverse())].join('\n');
}

/** A month on one page (plan-2.1.md K134): the counts beside the month before, the works, the habits, the days as they were. */
export async function showMonthSum(api: LamplightApi, today: string, month = today.slice(0, 7)) {
  const [shop, { commissions }, desk] = await Promise.all([api.shopState(), api.getMemory(), api.desk()]);
  const from = { works: shop.works, commissions, desk };
  const m = monthSum(month, today, from);
  const was = monthSum(monthsFrom(month, -1), today, from);
  const now = today.slice(0, 7);
  const also = alsoLines(desk, `${month}-01`, `${month}-31`);
  const nothing = emptyMonth(m) && !also.length;
  const go = (by: number) => void showMonthSum(api, today, monthsFrom(month, by));
  const section = (title: string, ...body: (Node | null)[]) => el('section', {}, el('h4', {}, title), ...body);
  const days = m.moods.reduce((n, x) => n + x, 0);
  replaceOpen(el('div.card.paper.month-sum', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.alsoThen.card), spanTabs(api, today, 'month', month === now ? today : `${month}-15`),
    el('div.peek-turn', {},
      el('button.peek-step', { type: 'button', 'aria-label': S.before, onclick: () => go(-1) }, '\u2190'),
      el('b', {}, month === now ? fill(S.soFar, { month: monthName(month, locale()) }) : monthName(month, locale())),
      el('button.peek-step', { type: 'button', 'aria-label': S.after, disabled: month >= now, onclick: () => go(1) }, '\u2192')),
    el('div.card-scroll', {},
      nothing ? el('p.hint', {}, S.empty) : emptyMonth(m) ? null : el('table.month-sum-table', {}, el('thead', {}, el('tr', {}, el('td'), el('th', { scope: 'col' }, S.this), el('th', { scope: 'col' }, S.last))),
        el('tbody', {}, ...rows(m, was).map(([label, a, b]) => el('tr', {}, el('th', { scope: 'row' }, label), el('td', {}, el('b', {}, a)), el('td', {}, b))))),
      m.habits.length ? section(S.habits, el('ul.purse-kinds', {}, ...m.habits.map((h) => el('li', {}, el('span', {}, h.name), el('div.focus-goal-line', { 'aria-hidden': 'true' }, el('i', { style: `width:${Math.round((h.did / h.of) * 100)}%` })), el('span', {}, `${h.did}/${h.of}`))))) : null,
      days ? section(S.moods, el('div.month-sum-moods', { role: 'img', 'aria-label': m.moods.map((n, i) => `${strings.ui.month.moods[i]} ${n}`).join(', ') }, ...m.moods.flatMap((n, i) => (n ? [el(`span.m${i + 1}`, { style: `flex:${n}`, title: strings.ui.month.moods[i] }, `${strings.ui.month.moods[i]} ${n}`)] : [])))) : null,
      alsoList(also),
      m.made.length ? section(S.made, el('ul.week-list', {}, ...m.made.map((w) => el('li', {}, workIconEl(w.icon), w.title)))) : null,
      m.books.length ? section(S.books, el('ul.week-list', {}, ...m.books.map((b) => el('li', {}, b)))) : null),
    el('div.actions', {}, nothing ? null : el('button', { type: 'button', onclick: () => void api.saveText(monthSumText(m, was, also), `${S.title} ${month}`, 'md') }, S.save))));
}
