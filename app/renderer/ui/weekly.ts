import { BLOCK_CHARS } from '../../shared/dayplan';
import type { Desk } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { localDay } from '../../shared/localday';
import type { LamplightApi } from '../../shared/types';
import { fixedLines, readFixedTimes, WEEKLY_MOST, type Fixed } from '../../shared/weekly';
import { sfx } from '../audio/sound';
import { safe } from './dayprint';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const W = strings.ui.weekly;
const dayName = (i: number, how: 'short' | 'long' = 'short') => new Intl.DateTimeFormat(locale(), { weekday: how, timeZone: 'UTC' }).format(new Date(Date.UTC(2024, 0, 1 + i)));

function page(list: readonly Fixed[]): string {
  const days = [0, 1, 2, 3, 4, 5, 6].filter((d) => d < 5 || list.some((f) => f.days.includes(d)));
  const times = [...new Set(list.map((f) => `${f.at}\u2013${f.to}`))].sort();
  return `<!DOCTYPE html><html lang="${locale()}"><meta charset="utf-8"><title>${safe(W.title)}</title><style>@page { size: A4 landscape; margin: 12mm; } body { margin: 0; color: #2e2219; font: 11pt/1.4 "Microsoft YaHei", "Segoe UI", sans-serif; } h1 { margin: 0 0 5mm; font-size: 18pt; } table { width: 100%; border-collapse: collapse; table-layout: fixed; } th, td { padding: 2.5mm; border: .25mm solid #a9957c; vertical-align: top; overflow-wrap: anywhere; } td:first-child, th:first-child { width: 26mm; white-space: nowrap; } tr { break-inside: avoid; }</style><h1>${safe(W.title)}</h1><table><tr><th></th>${days.map((d) => `<th>${safe(dayName(d, 'long'))}</th>`).join('')}</tr>${times.map((t) => `<tr><td>${t}</td>${days.map((d) => `<td>${list.filter((f) => `${f.at}\u2013${f.to}` === t && f.days.includes(d)).map((f) => safe(f.text)).join('<br>')}</td>`).join('')}</tr>`).join('')}</table></html>`;
}

/** What comes at the same time every week (plan-2.1.md K363): written once, and every day finds its own in the plan. */
export async function showWeekly(api: LamplightApi, synced: (desk: Desk) => void) {
  let list = (await api.desk()).weekly.list;
  let editing: Fixed | null = null;
  const said = el('p.hint', { role: 'status' }, W.about);
  const all = el('div.weekly-days');
  const keep = async (next: Fixed[]) => {
    const desk = await api.changeDesk({ do: 'setWeekly', list: next });
    if (!desk) { said.textContent = fill(W.full, { n: String(WEEKLY_MOST) }); return false; }
    synced(desk);
    list = desk.weekly.list;
    draw();
    return true;
  };
  const draw = () => {
    print.disabled = !list.length;
    all.replaceChildren(...(list.length ? [0, 1, 2, 3, 4, 5, 6].flatMap((d) => {
      const mine = list.filter((f) => f.days.includes(d)).sort((a, b) => a.at.localeCompare(b.at));
      return mine.length ? [el('section', {}, el('h4', {}, dayName(d, 'long')), el('ul.week-list', {}, ...mine.map((f) => el('li', {}, el('span.plan-time', {}, `${f.at}\u2013${f.to} `), f.text, ...[f.from && f.from > localDay(new Date()) ? fill(W.fromDay, { day: f.from }) : '', f.until ? fill(W.untilDay, { day: f.until }) : '', f.off ? fill(W.offDays, { n: String(f.off.length) }) : ''].filter(Boolean).map((t) => el('span.hint', { title: t === fill(W.offDays, { n: String(f.off?.length) }) ? f.off!.join(' ') : '' }, ` ${t}`)), ' ',
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.dayPlan.editOne, { text: f.text }), onclick: () => edit(f) }, strings.ui.dayPlan.edit), ' ',
        // Taken away from this day only; the others keep it.
        el('button.link', { type: 'button', 'aria-label': fill(strings.ui.dayPlan.dropOne, { text: `${dayName(d)} ${f.text}` }), onclick: () => void keep(list.flatMap((x) => (x !== f ? [x] : x.days.length > 1 ? [{ ...x, days: x.days.filter((y) => y !== d) }] : []))) }, strings.ui.dayPlan.drop)))))] : [];
    }) : [el('p.hint', {}, W.none)]));
  };
  const ticks = [0, 1, 2, 3, 4, 5, 6].map((d) => el('input', { type: 'checkbox', 'aria-label': dayName(d, 'long') }) as HTMLInputElement);
  const from = el('input', { type: 'time', required: true, value: '09:00', 'aria-label': strings.ui.dayPlan.from }) as HTMLInputElement;
  const to = el('input', { type: 'time', required: true, value: '10:00', 'aria-label': strings.ui.dayPlan.to }) as HTMLInputElement;
  const text = el('input', { type: 'text', maxlength: BLOCK_CHARS, required: true, placeholder: strings.ui.dayPlan.what, 'aria-label': strings.ui.dayPlan.what }) as HTMLInputElement;
  const ring = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const until = el('input', { type: 'date', 'aria-label': W.until }) as HTMLInputElement;
  const add = el('button.default', { type: 'submit' }, strings.ui.dayPlan.add);
  const edit = (f: Fixed) => { editing = f; ticks.forEach((t, d) => { t.checked = f.days.includes(d); }); from.value = f.at; to.value = f.to; text.value = f.text; ring.checked = !!f.ring; until.value = f.until ?? ''; add.textContent = strings.ui.dayPlan.keep; text.focus(); };
  const form = el('form.plan-form', {}, el('div.weekly-ticks', { role: 'group', 'aria-label': W.days }, ...ticks.map((t, d) => el('label.toggle', {}, t, dayName(d)))), from, el('span', {}, '\u2013'), to, text, el('label', {}, W.until, ' ', until), el('label.toggle', {}, ring, strings.ui.dayPlan.ring), add);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const [f] = readFixedTimes([{ days: ticks.flatMap((t, d) => (t.checked ? [d] : [])), at: from.value, to: to.value, text: text.value, ...(ring.checked ? { ring: true } : {}), until: until.value, from: editing?.from, off: editing?.off }]);
    if (!f) return void (said.textContent = ticks.some((t) => t.checked) ? strings.ui.dayPlan.backwards : W.dayFirst);
    if (!await keep([...list.filter((x) => x !== editing), f])) return;
    editing = null;
    text.value = '';
    add.textContent = strings.ui.dayPlan.add;
    said.textContent = W.kept;
    text.focus();
  });
  const many = el('textarea', { rows: 4, placeholder: W.manyHint, 'aria-label': W.many }) as HTMLTextAreaElement;
  const print = el('button', { type: 'button', onclick: async () => { if (await api.printPage(page(list), W.title)) { said.textContent = strings.ui.picture.saved; sfx('success'); } } }, strings.ui.labels.save) as HTMLButtonElement;
  draw();
  replaceOpen(el('div.card.paper.plan-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, W.title), said, el('div.card-scroll', {}, all, form,
    el('details', {}, el('summary', {}, W.many), many, el('button', { type: 'button', onclick: async () => {
      const { got, left } = fixedLines(many.value);
      if (!got.length) return void (said.textContent = W.noneIn);
      const same = (a: Fixed, b: Fixed) => a.at === b.at && a.to === b.to && a.text === b.text && a.days.join() === b.days.join();
      const more = got.filter((g, i) => !list.some((x) => same(x, g)) && got.findIndex((x) => same(x, g)) === i);
      if (list.length + more.length > WEEKLY_MOST) return void (said.textContent = fill(W.full, { n: String(WEEKLY_MOST) }));
      if (more.length && !await keep([...list, ...more])) return;
      // What was not understood stays in the box, to be put another way.
      many.value = left.join('\n');
      said.textContent = fill(W.added, { n: String(more.length) }) + (left.length ? fill(W.unread, { n: String(left.length) }) : '');
    } }, W.take))), el('div.actions', {}, print)));
}
