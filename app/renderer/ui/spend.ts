import { fill, locale, strings } from '../../shared/i18n';
import { formatUsd } from '../../shared/money';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { workIconEl } from './shelf';

const S = strings.ui.spendPage;
const MONTHS = 12;
const TOP = 6;
const FORECAST_FROM = 5;
const monthOf = (m: string, style: 'short' | 'long') => new Intl.DateTimeFormat(locale(), { month: style, ...(style === 'long' ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(new Date(`${m}-01T00:00:00Z`));

/** The last twelve months up to `now` (YYYY-MM), whether or not anything was spent in them. */
export function lastMonths(now: string): string[] {
  const [y, m] = now.split('-').map(Number);
  return Array.from({ length: MONTHS }, (_, i) => new Date(Date.UTC(y, m - MONTHS + i, 1)).toISOString().slice(0, 7));
}
/** What each kind came to, the most first: how many of it, in all, and one on the average. */
export function byKind(works: Work[]) {
  const by = new Map<Work['icon'], { icon: Work['icon']; n: number; usd: number }>();
  for (const w of works) if (w.costUsd) {
    const k = by.get(w.icon) ?? { icon: w.icon, n: 0, usd: 0 };
    by.set(w.icon, { icon: w.icon, n: k.n + 1, usd: k.usd + w.costUsd });
  }
  return [...by.values()].sort((a, b) => b.usd - a.usd);
}

/** Where the money went (plan-2.1.md K53): month by month, by the kind of work, and the dearest ones. Estimates, as everywhere. */
export async function showSpending(api: LamplightApi, today: string, picked = today.slice(0, 7)) {
  const [months, shop, budget, set] = await Promise.all([api.spendMonths(), api.shopState(), api.monthBudget(), api.setAhead()]);
  const usdOf = new Map(months.map((m) => [m.month, m]));
  const last = lastMonths(today.slice(0, 7));
  const most = Math.max(0.01, ...last.map((m) => usdOf.get(m)?.usd ?? 0));
  const total = months.reduce((n, m) => n + m.usd, 0);
  const now = usdOf.get(picked);
  // Where this month is heading if it goes on as it has (plan-2.1.md K232); the first days say too little to go by.
  const [y, m, day] = today.split('-').map(Number);
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const ahead = picked === today.slice(0, 7) && day >= FORECAST_FROM && day < days && now?.usd ? (now.usd / day) * days : 0;
  const reach = ahead && budget.capUsd && ahead > budget.capUsd ? Math.max(day, Math.ceil(budget.capUsd / (now!.usd / day))) : 0;
  const here = shop.works.filter((w) => w.date.startsWith(picked));
  const kinds = byKind(here);
  const top = kinds.slice(0, TOP);
  const rest = kinds.slice(TOP).reduce((n, k) => n + k.usd, 0);
  const dearest = here.filter((w) => w.costUsd).sort((a, b) => b.costUsd! - a.costUsd!).slice(0, 5);
  const bar = (usd: number, of: number) => el('span.spend-line', {}, el('i', { style: `width:${Math.max(2, Math.round((usd / of) * 100))}%` }));
  replaceOpen(el('div.card.paper.spend-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, S.title),
    el('div.card-scroll', {},
      months.length ? el('p', {}, fill(S.total, { usd: formatUsd(total), n: String(months.reduce((n, m) => n + m.commissions, 0)) })) : el('p.hint', {}, S.nothing),
      el('div.spend-months-bars', { role: 'group', 'aria-label': S.byMonth }, ...last.map((m) => {
        const usd = usdOf.get(m)?.usd ?? 0;
        return el('button.spend-month', { type: 'button', 'aria-pressed': String(m === picked), title: `${monthOf(m, 'long')} ${formatUsd(usd)}`, 'aria-label': `${monthOf(m, 'long')} ${formatUsd(usd)}`, onclick: () => void showSpending(api, today, m) },
          el('i', { style: `height:${usd ? Math.max(3, Math.round((usd / most) * 78)) : 0}px` }), el('span', {}, monthOf(m, 'short')));
      })),
      el('h4', {}, fill(S.month, { month: monthOf(picked, 'long'), usd: formatUsd(now?.usd ?? 0) })),
      ahead ? el(`p.hint${reach ? '.warn' : ''}`, {}, fill(S.ahead, { usd: formatUsd(ahead) }), ' ', budget.capUsd ? fill(reach ? S.overCap : S.underCap, { cap: formatUsd(budget.capUsd), day: String(reach) }) : '') : null,
      picked === today.slice(0, 7) && set.n ? el('p.hint', {}, fill(set.usd ? S.setAhead : S.setAheadN, { n: String(set.n), usd: formatUsd(set.usd) })) : null,
      now?.estimated ? el('p.hint', {}, fill(S.estimated, { usd: formatUsd(now.estimated) })) : null,
      top.length ? el('ul.spend-kinds', {}, ...top.map((k) => el('li', {}, workIconEl(k.icon), el('span', {}, strings.ui.shelf.kinds[k.icon]), bar(k.usd, top[0].usd),
        el('span.spend-usd', {}, formatUsd(k.usd)), el('span.hint', {}, fill(S.each, { n: String(k.n), usd: formatUsd(k.usd / k.n) })))),
      rest ? el('li.hint', {}, fill(S.others, { usd: formatUsd(rest) })) : null) : el('p.hint', {}, S.quiet),
      dearest.length ? el('h4', {}, S.dearest) : null,
      dearest.length ? el('ol.spend-dearest', {}, ...dearest.map((w) => el('li', {}, el('button.link', { type: 'button', onclick: () => void api.openWork(w.id) }, w.title), ' ', el('span.hint', {}, `${formatUsd(w.costUsd!)}${w.rounds ? ` \u00B7 ${fill(strings.ui.shelf.rounds, { n: String(w.rounds) })}` : ''}`)))) : null,
      el('p.hint', {}, S.note))));
}
