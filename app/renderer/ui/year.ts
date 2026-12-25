import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { YEAR_OF, yearOf, yearSums, type YearDay, type YearOf } from '../../shared/year';
import { el } from './dom';
import { minutesWords } from './focus';
import { showMonth } from './month';
import { closeButton, replaceOpen } from './panels';
import { spanTabs } from './sums3';

const Y = strings.ui.year;
const say = (day: string, how: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { ...how, timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** The year in squares (plan-2.1.md K79). One square takes the keyboard at a time; the arrows go from day to day, and Enter opens the day in its month. */
export async function showYear(api: LamplightApi, today: string, of: YearOf = 'works') {
  const [shop, { commissions }, desk] = await Promise.all([api.shopState(), api.getMemory(), api.desk()]);
  const days = yearOf(of, today, { works: shop.works, commissions, desk });
  const sums = yearSums(days);
  const amount = (n: number) => (of === 'focus' ? minutesWords(n) : of === 'mood' ? strings.ui.month.moods[n - 1] : fill(Y.n[of], { n: String(n) }));
  const about = (d: YearDay) => fill(Y.day, { day: say(d.day, { month: 'long', day: 'numeric', weekday: 'long' }), what: d.n ? amount(d.n) : Y.nothing });
  const said = el('p', { role: 'status' }, about(days[days.length - 1]));
  const cells = days.map((d, i) => el('button.year-day', { type: 'button', 'data-level': d.level, tabindex: i === days.length - 1 ? 0 : -1, 'aria-label': about(d), title: about(d),
    onclick: () => void showMonth(api, today, d.day.slice(0, 7), d.day), onfocus: () => { said.textContent = about(d); }, onpointerenter: () => { said.textContent = about(d); } }));
  const grid = el('div.year-grid', { role: 'group', 'aria-label': Y.of[of] }, ...cells);
  grid.addEventListener('keydown', (ev) => {
    const e = ev as KeyboardEvent;
    const by = { ArrowUp: -1, ArrowDown: 1, ArrowLeft: -7, ArrowRight: 7 }[e.key as 'ArrowUp'];
    const at = cells.indexOf(document.activeElement as HTMLButtonElement);
    if (!by || at < 0) return;
    e.preventDefault();
    const next = cells[at + by];
    if (!next) return;
    cells[at].tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  });
  // A month's name over the first week that begins in it.
  const months = days.filter((_, i) => i % 7 === 0).map((d, i, all) => (i && d.day.slice(0, 7) !== all[i - 1].day.slice(0, 7) ? say(d.day, { month: 'short' }) : ''));
  replaceOpen(el('div.card.paper.year-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.alsoThen.card), spanTabs(api, today, 'squares', today),
    el('div.pick-row', { role: 'group', 'aria-label': Y.title }, ...YEAR_OF.map((o) => el('button', { type: 'button', 'aria-pressed': String(o === of), onclick: () => void showYear(api, today, o) }, Y.of[o]))),
    el('div.year-scroll', {}, el('div.year-months', { 'aria-hidden': 'true' }, ...months.map((m) => el('span', {}, m))), grid),
    el('div.year-key', { 'aria-hidden': 'true' }, of === 'mood' ? strings.ui.month.moods[0] : Y.less, ...[0, 1, 2, 3, 4].map((l) => el('i.year-day', { 'data-level': l })), of === 'mood' ? strings.ui.month.moods[3] : Y.more), said,
    of === 'mood' ? el('p.hint', {}, fill(Y.moodSums, { days: String(sums.days) })) : sums.days ? el('p.hint', {}, fill(Y.sums, { all: amount(sums.all), days: String(sums.days), run: String(sums.longest), best: say(sums.best.day, { month: 'long', day: 'numeric' }), most: amount(sums.best.n) })) : el('p.hint', {}, Y.empty)));
  // The latest weeks are the ones wanted first.
  const scroll = document.querySelector('.year-scroll');
  if (scroll) scroll.scrollLeft = scroll.scrollWidth;
}
