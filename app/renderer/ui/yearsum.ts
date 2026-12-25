import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { emptyYear, yearSum, type YearSum } from '../../shared/yearsum';
import { safe } from './dayprint';
import { el } from './dom';
import { minutesWords } from './focus';
import { closeButton, replaceOpen } from './panels';
import { alsoLines, alsoList, spanTabs } from './sums3';

const Y = strings.ui.yearSum;
const dayName = (d: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${d}T00:00:00Z`));
const monthShort = (i: number) => new Intl.DateTimeFormat(locale(), { month: 'narrow', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, i, 1)));
const kindName = (id: string) => (strings.ui.templates as Record<string, string>)[id] ?? id;

/** What there is to say about the year, a line each. */
function linesOf(y: YearSum): string[] {
  return [
    y.first ? fill(Y.first, { day: dayName(y.first.date), title: y.first.title }) : '',
    y.last ? fill(Y.last, { day: dayName(y.last.date), title: y.last.title }) : '',
    y.kinds.length ? fill(Y.kinds, { list: y.kinds.map((k) => fill(Y.kind, { name: kindName(k.id), n: String(k.n) })).join(Y.join) }) : '',
    y.most ? fill(Y.most, { title: y.most.title, n: String(y.most.n) }) : '',
    y.people ? fill(Y.people, { n: String(y.people) }) : '',
    y.minutes ? fill(Y.focus, { time: minutesWords(y.minutes) }) : '',
    y.ticked ? fill(Y.ticked, { n: String(y.ticked) }) : '',
    y.written ? fill(Y.written, { n: String(y.written) }) : '',
    y.books.length ? fill(Y.books, { n: String(y.books.length), list: y.books.slice(0, 5).map((b) => fill(Y.book, { title: b })).join('') }) : '',
  ].filter(Boolean);
}

/** The works a month, as bars with their numbers over them. */
function bars(y: YearSum): string {
  const most = Math.max(1, ...y.months.map((m) => m.made.length));
  return `<svg viewBox="0 0 480 120" role="img" aria-label="${safe(Y.bars)}: ${y.months.map((m) => m.made.length).join(', ')}">${y.months.map((m, i) => {
    const h = Math.round((m.made.length / most) * 78);
    return `<rect x="${i * 40 + 8}" y="${98 - h}" width="24" height="${h}" fill="#c06a35"/>${m.made.length ? `<text x="${i * 40 + 20}" y="${93 - h}" text-anchor="middle" font-size="11" fill="#4a3a2c">${m.made.length}</text>` : ''}<text x="${i * 40 + 20}" y="113" text-anchor="middle" font-size="11" fill="#6b5a48">${safe(monthShort(i))}</text>`;
  }).join('')}<rect x="0" y="98" width="480" height="1" fill="#b9a68c"/></svg>`;
}

function sheet(y: YearSum, also: readonly string[]): string {
  return `<!doctype html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(fill(Y.head, { year: y.year }))}</title><style>
@page { size: A4; margin: 18mm; }
body { margin: 0; color: #2e2219; font: 12pt/1.7 'Microsoft YaHei', 'Segoe UI', sans-serif; }
h1 { font-size: 24pt; margin: 0 0 4px; } h2 { font-size: 13pt; margin: 20px 0 6px; color: #8d4a26; }
.big { font-size: 15pt; margin: 0 0 14px; } svg { width: 100%; } ul { padding-left: 1.2em; margin: 0; } li { overflow-wrap: anywhere; }
</style><h1>${safe(fill(Y.head, { year: y.year }))}</h1><p class="big">${safe(fill(Y.sum, { made: String(y.made), changed: String(y.changed) }))}</p>${bars(y)}
<ul>${[...linesOf(y), ...also].map((l) => `<li>${safe(l)}</li>`).join('')}</ul>${y.starred.length ? `<h2>${safe(Y.starred)}</h2><ul>${y.starred.map((w) => `<li>${safe(w.title)}</li>`).join('')}</ul>` : ''}</html>`;
}

/** A year on one page (plan-2.1.md K292): works month by month, the first and the last, what was asked for most, and the days as they were. */
export async function showYearSum(api: LamplightApi, today: string, year = today.slice(0, 4)) {
  const [shop, { commissions }, desk] = await Promise.all([api.shopState(), api.getMemory(), api.desk()]);
  const y = yearSum(year, today, { works: shop.works, commissions, desk });
  const also = alsoLines(desk, `${year}-01-01`, `${year}-12-31`);
  const nothing = emptyYear(y) && !also.length;
  const go = (by: number) => void showYearSum(api, today, String(Number(year) + by));
  const chart = el('div.year-bars');
  chart.innerHTML = bars(y);
  const days = y.moods.reduce((n, x) => n + x, 0);
  replaceOpen(el('div.card.paper.month-sum', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.alsoThen.card), spanTabs(api, today, 'year', year === today.slice(0, 4) ? today : `${year}-06-15`),
    el('div.peek-turn', {}, el('button.peek-step', { type: 'button', 'aria-label': Y.before, onclick: () => go(-1) }, '\u2190'), el('b', {}, fill(year === today.slice(0, 4) ? Y.soFar : Y.head, { year })),
      el('button.peek-step', { type: 'button', 'aria-label': Y.after, disabled: year >= today.slice(0, 4), onclick: () => go(1) }, '\u2192')),
    el('div.card-scroll', {}, ...(nothing ? [el('p.hint', {}, Y.empty)] : [
      el('p', {}, el('b', {}, fill(Y.sum, { made: String(y.made), changed: String(y.changed) }))), y.made ? chart : null,
      el('ul.week-list', {}, ...linesOf(y).map((l) => el('li', {}, l))), alsoList(also),
      days ? el('div.month-sum-moods', { role: 'img', 'aria-label': y.moods.map((n, i) => `${strings.ui.month.moods[i]} ${n}`).join(', ') }, ...y.moods.flatMap((n, i) => (n ? [el(`span.m${i + 1}`, { style: `flex:${n}`, title: `${strings.ui.month.moods[i]} ${n}` })] : []))) : null,
      ...(y.starred.length ? [el('h4', {}, Y.starred), el('ul.week-list', {}, ...y.starred.map((w) => el('li', {}, w.title)))] : [])])),
    el('div.actions', {}, nothing ? null : el('button', { type: 'button', onclick: () => void api.printPage(sheet(y, also), fill(Y.head, { year })) }, Y.print))));
}
