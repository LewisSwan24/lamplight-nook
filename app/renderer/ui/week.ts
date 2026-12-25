import { chronicle } from '../../shared/chronicle';
import { fill, locale, strings } from '../../shared/i18n';
import { formatUsd } from '../../shared/money';
import type { LamplightApi } from '../../shared/types';
import { mondayOf, WEEK_CHARS, weekly, weeksFrom, type Week } from '../../shared/week';
import { el } from './dom';
import { focusBars, minutesWords } from './focus';
import { closeButton, replaceOpen } from './panels';
import { workIconEl } from './shelf';
import { alsoLines, alsoList, spanTabs } from './sums3';

const W = strings.ui.week;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const span = (w: Week) => fill(W.span, { from: dayName(w.from), to: dayName(w.to) });
const townWords = (w: Week) => w.town.map((t) => fill(W.townPart, { part: strings.ui.chronicle.parts[t.part], n: String(t.n) })).join(W.join);

/** The week as Markdown, to paste into a report or keep beside one. */
export function weekText(w: Week, also: readonly string[] = []): string {
  const part = (title: string, lines: string[]) => (lines.length ? [`## ${title}`, '', ...lines, ''] : []);
  return [
    `# ${W.title} ${span(w)}`, '',
    ...(w.words ? [w.words, ''] : []),
    ...part(W.made, w.made.map((m) => `- ${m.title}`)),
    ...part(W.changed, w.changed.map((c) => `- ${c.title}${W.colon}${c.ask.replace(/\s+/g, ' ')}`)),
    ...part(W.ticked, w.ticked.map((t) => `- [x] ${t.replace(/\s+/g, ' ')}`)),
    ...part(W.focus, w.minutes ? [fill(W.focusAll, { time: minutesWords(w.minutes) })] : []),
    ...part(strings.ui.alsoThen.title, also.map((l) => `- ${l}`)),
    ...part(W.town, w.town.length ? [townWords(w)] : []),
  ].join('\n');
}

/** One week on a page (plan-2.1.md K20), back through the weeks, a few words of one's own, and out as Markdown. */
export async function showWeek(api: LamplightApi, today: string, monday = mondayOf(today)) {
  const [shop, { commissions }, desk] = await Promise.all([api.shopState(), api.getMemory(), api.desk()]);
  const w = weekly(monday, { works: shop.works, commissions, desk, record: chronicle({ shop, postcards: [] }) });
  const now = mondayOf(today);
  const said = el('div.hint', { role: 'status' });
  const words = el('textarea.week-words', { rows: 3, maxlength: WEEK_CHARS, placeholder: W.wordsHint, 'aria-label': W.words }) as HTMLTextAreaElement;
  words.value = w.words;
  // Kept as they are written, a moment after the last key.
  let timer: ReturnType<typeof setTimeout> | undefined;
  const keep = () => { clearTimeout(timer); w.words = words.value.trim(); return api.changeDesk({ do: 'writeWeek', week: monday, words: w.words }); };
  words.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => void keep(), 600); });
  words.addEventListener('change', () => void keep());
  const go = async (by: number) => { await keep(); await showWeek(api, today, weeksFrom(monday, by)); };
  const section = (title: string, ...body: (Node | null)[]) => el('section', {}, el('h4', {}, title), ...body);
  const list = (rows: (string | Node)[][]) => el('ul.week-list', {}, ...rows.map((r) => el('li', {}, ...r)));
  const also = alsoLines(desk, w.from, w.to, true);
  const empty = !also.length && !w.made.length && !w.changed.length && !w.minutes && !w.ticked.length && !w.town.length;
  replaceOpen(el('div.card.paper.week-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, strings.ui.alsoThen.card), spanTabs(api, today, 'week', w.to),
    el('div.peek-turn', {},
      el('button.peek-step', { type: 'button', 'aria-label': W.before, onclick: () => void go(-1) }, '\u2190'),
      el('b', {}, monday === now ? fill(W.thisWeek, { span: span(w) }) : span(w)),
      el('button.peek-step', { type: 'button', 'aria-label': W.after, disabled: monday >= now, onclick: () => void go(1) }, '\u2192')),
    el('div.card-scroll', {},
      empty ? el('p.hint', {}, W.empty) : null,
      w.made.length ? section(fill(W.madeN, { n: String(w.made.length) }), list(w.made.map((m) => [workIconEl(m.icon), m.title])),
        w.costUsd ? el('p.hint', {}, fill(W.cost, { usd: formatUsd(w.costUsd) })) : null) : null,
      w.changed.length ? section(W.changed, list(w.changed.map((c) => [el('b', {}, c.title), ` ${c.ask}`]))) : null,
      w.minutes ? section(W.focus, focusBars(w.focus, today), el('p.hint', {}, fill(W.focusAll, { time: minutesWords(w.minutes) }))) : null,
      w.ticked.length ? section(W.ticked, list(w.ticked.map((t) => [t]))) : null,
      alsoList(also),
      w.town.length ? section(W.town, el('p', {}, townWords(w))) : null,
      section(W.words, words)),
    said,
    el('div.actions', {},
      el('button', { type: 'button', onclick: async () => { await keep(); await api.copyText(weekText(w, also)); said.textContent = W.copied; } }, W.copy),
      el('button.default', { type: 'button', onclick: async () => { await keep(); if (await api.saveText(weekText(w, also), fill(W.file, { day: w.from }))) said.textContent = W.saved; } }, W.save))));
}
