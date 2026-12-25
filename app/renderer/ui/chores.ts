import { CHORE_CHARS, choresInOrder, dueIn, EVERY_MOST, usually, type Chore } from '../../shared/chores';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { takeLines } from './eachline';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const C = strings.ui.chores;
export const choreWhen = (n: number) => (n === 0 ? C.today : n < 0 ? fill(C.late, { n: String(-n) }) : fill(C.inDays, { n: String(n) }));

/** Things done every so many days (plan-2.1.md K156), what is most overdue at the top. */
export async function showChores(api: LamplightApi, today: string) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.aim-list');
  const change = async (c: DeskChange) => { const desk = await api.changeDesk(c); said.textContent = desk ? '' : C.full; if (desk) draw(desk); return desk; };
  const row = (c: Chore) => {
    const left = dueIn(c, today);
    const often = usually(c);
    const did = c.done.includes(today);
    // How much of the time between has gone by.
    const gone = Math.min(1, Math.max(0, 1 - left / c.every));
    return el('li', {}, el('div.aim-head', {}, el('b', {}, c.name), el('span', {}, choreWhen(left))),
      el('div.focus-goal-line', { 'aria-hidden': 'true' }, el('i', { style: `width:${gone * 100}%` })),
      el('div.aim-foot', {}, el('span.hint', {}, [fill(C.every, { n: String(c.every) }), often !== null && often !== c.every ? fill(C.usually, { n: String(often) }) : ''].filter(Boolean).join(' \u00B7 ')),
        el('button', { type: 'button', 'aria-label': `${c.name} ${did ? C.undo : C.did}`, onclick: async () => { if (await change({ do: 'didChore', id: c.id, done: !did })) sfx('click'); } }, did ? C.undo : C.did),
        fixLink(c.name, () => [{ key: 'name', label: C.name, value: c.name, max: CHORE_CHARS }, { key: 'every', label: C.days, value: c.every, in: 'number' }], (patch) => change({ do: 'putRight', of: 'chores', id: c.id, patch })),
        el('button.link', { type: 'button', 'aria-label': fill(C.dropOne, { name: c.name }), onclick: () => void change({ do: 'dropChore', id: c.id }) }, C.drop)));
  };
  const draw = (desk: Desk) => list.replaceChildren(...(desk.chores.length ? choresInOrder(desk.chores, today).map(row) : [el('li.hint', {}, C.none)]));
  const name = el('input', { type: 'text', maxlength: CHORE_CHARS, required: true, placeholder: C.name, 'aria-label': C.name }) as HTMLInputElement;
  const every = el('input', { type: 'number', min: 1, max: EVERY_MOST, required: true, value: 14, 'aria-label': C.days }) as HTMLInputElement;
  const form = el('form.aim-form', {}, name, el('label', {}, C.days, every), el('button.default', { type: 'submit' }, C.add));
  form.addEventListener('submit', async (e) => { e.preventDefault(); if (await change({ do: 'addChore', name: name.value, every: Number(every.value) })) { name.value = ''; name.focus(); } });
  const starts = el('div.try-row', {}, el('span.hint', {}, C.start), ...C.starts.map((s) => el('button.try-chip', { type: 'button', onclick: () => { name.value = s.name; every.value = String(s.every); name.focus(); } }, s.name)));
  draw(await api.desk());
  replaceOpen(el('div.card.paper.chores-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, C.title), el('div.card-scroll', {}, list, form, takeLines(api, name, 'chores', today, change), starts), said));
}
