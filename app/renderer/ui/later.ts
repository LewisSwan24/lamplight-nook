import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import { LATER_CHARS, monthsOn, type Later } from '../../shared/later';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const L = strings.ui.later;
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));
const AFTER = [1, 3, 6, 12] as const;

/** Letters to oneself (plan-2.1.md K132): the ones that have come at the top, the sealed ones by their day, and a new one at the foot. */
export async function showLater(api: LamplightApi, today: string) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.later-list');
  const change = async (c: DeskChange) => {
    const desk = await api.changeDesk(c);
    said.textContent = desk ? '' : L.full;
    if (desk) draw(desk);
    return desk;
  };
  const row = (l: Later) => {
    const here = l.open <= today;
    return el(`li${here ? l.read ? '' : '.arrived' : '.sealed'}`, {},
      el('div', {}, el('b', {}, here ? fill(L.from, { day: dayName(l.day) }) : fill(L.sealed, { day: dayName(l.open) })), here ? null : el('span.hint', {}, fill(L.from, { day: dayName(l.day) }))),
      here ? el('button', { type: 'button', onclick: () => void read(api, l, today) }, l.read ? L.again : L.open) : null,
      el('button.link', { type: 'button', 'aria-label': fill(L.dropOne, { day: dayName(l.day) }), onclick: () => void change({ do: 'dropLater', id: l.id }) }, L.drop));
  };
  const draw = (desk: Desk) => {
    const rank = (l: Later) => (l.open > today ? 1 : l.read ? 2 : 0);
    const all = [...desk.later].sort((a, b) => rank(a) - rank(b) || a.open.localeCompare(b.open));
    list.replaceChildren(...(all.length ? all.map(row) : [el('li.hint', {}, L.none)]));
  };
  const words = el('textarea', { rows: 5, maxlength: LATER_CHARS, required: true, placeholder: L.words, 'aria-label': L.words }) as HTMLTextAreaElement;
  const day = el('input', { type: 'date', required: true, min: monthsOn(today, 0), value: monthsOn(today, 6), 'aria-label': L.when }) as HTMLInputElement;
  const quick = AFTER.map((n, i) => el('button.kind-chip', { type: 'button', onclick: () => { day.value = monthsOn(today, n); mark(); } }, L.after[i]));
  const mark = () => quick.forEach((b, i) => b.setAttribute('aria-pressed', String(day.value === monthsOn(today, AFTER[i]))));
  day.addEventListener('change', mark);
  mark();
  const form = el('form.set-form', {}, el('h4', {}, L.write), words, el('div.kind-chips', { role: 'group', 'aria-label': L.when }, ...quick, day), el('div.actions', {}, el('button.default', { type: 'submit' }, L.seal)));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (day.value <= today) return void (said.textContent = L.tooSoon);
    if (!(await change({ do: 'addLater', text: words.value, open: day.value }))) return;
    words.value = '';
    sfx('click');
    said.textContent = fill(L.done, { day: dayName(day.value) });
  });
  draw(await api.desk());
  replaceOpen(el('div.card.paper.later-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, L.title), el('div.card-scroll', {}, list, form), said));
}

async function read(api: LamplightApi, l: Later, today: string) {
  if (!l.read) await api.changeDesk({ do: 'readLater', id: l.id });
  replaceOpen(el('div.card.paper.later-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, fill(L.from, { day: dayName(l.day) })),
    el('div.card-scroll', {}, el('p.later-words', {}, l.text)), el('div.actions', {}, el('button.default', { type: 'button', onclick: () => void showLater(api, today) }, L.back))));
}
