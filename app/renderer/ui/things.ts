import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import { lentFor, PLACE_CHARS, THING_CHARS, thingsFound, type Thing } from '../../shared/things';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { takeLines } from './eachline';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.things;

/** Where things are (plan-2.1.md K157): what was put where, and what is with someone else. */
export async function showThings(api: LamplightApi, today: string) {
  let desk: Desk = await api.desk();
  let editing: Thing | null = null;
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.people-list');
  const change = async (c: DeskChange) => { const next = await api.changeDesk(c); said.textContent = next ? '' : T.full; if (next) { desk = next; draw(); } return next; };
  const find = el('input', { type: 'search', placeholder: T.find, 'aria-label': T.find, oninput: () => draw() }) as HTMLInputElement;
  const row = (t: Thing) => {
    const days = lentFor(t, today);
    return el(`li${t.to ? '.now' : ''}`, {}, el('div', {}, el('b', {}, t.name), el('span', {}, t.to ? fill(days ? T.lentFor : T.lentToday, { who: t.to, n: String(days) }) : t.place), t.to && t.place ? el('span.hint', {}, fill(T.home, { place: t.place })) : null),
      t.to ? el('button', { type: 'button', 'aria-label': fill(T.backOne, { name: t.name }), onclick: () => void change({ do: 'keepThing', thing: { ...t, to: undefined, since: undefined } }) }, T.back) : null,
      el('button.link', { type: 'button', 'aria-label': fill(T.editOne, { name: t.name }), onclick: () => edit(t) }, T.edit),
      el('button.link', { type: 'button', 'aria-label': fill(T.dropOne, { name: t.name }), onclick: () => void change({ do: 'dropThing', id: t.id }) }, T.drop));
  };
  const places = el('datalist', { id: 'thing-places' });
  const draw = () => {
    const some = thingsFound(desk.things, find.value);
    list.replaceChildren(...(some.length ? some.slice(0, 200).map(row) : [el('li.hint', {}, desk.things.length ? T.nothing : T.none)]));
    places.replaceChildren(...[...new Set(desk.things.map((t) => t.place).filter(Boolean))].slice(0, 80).map((p) => el('option', { value: p })));
  };
  const box = (label: string, max: number, more: Record<string, unknown> = {}) => el('input', { type: 'text', maxlength: max, placeholder: label, 'aria-label': label, ...more }) as HTMLInputElement;
  const name = box(T.name, THING_CHARS, { required: true });
  const place = box(T.place, PLACE_CHARS, { list: 'thing-places' });
  const to = box(T.to, THING_CHARS);
  const add = el('button.default', { type: 'submit' }, T.add);
  const form = el('form.people-form', {}, name, place, places, to, add);
  const edit = (t: Thing) => { editing = t; name.value = t.name; place.value = t.place; to.value = t.to ?? ''; add.textContent = T.keep; name.focus(); };
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!place.value.trim() && !to.value.trim()) return void (said.textContent = T.where);
    // Still with the same person: since the same day as before.
    if (!await change({ do: 'keepThing', thing: { id: editing?.id, name: name.value, place: place.value, to: to.value || undefined, since: editing?.to === to.value.trim() ? editing.since : undefined } })) return;
    editing = null;
    name.value = place.value = to.value = '';
    add.textContent = T.add;
    name.focus();
  });
  draw();
  replaceOpen(el('div.card.paper.things-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, T.title), desk.things.length ? find : null, el('div.card-scroll', {}, list), form, takeLines(api, name, 'things', today, change), said));
  (desk.things.length ? find : name).focus();
}
