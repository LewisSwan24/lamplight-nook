import type { Desk, DeskChange } from '../../shared/desk';
import { HABIT_CHARS, habitRun, habitsOn, habitWeeks, type Habit } from '../../shared/habits';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { takeLines } from './eachline';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const H = strings.ui.habits;
const EVERY = [0, 1, 2, 3, 4, 5, 6];

/** The habits (plan-2.1.md K84): each with today's tick, the days in a row and its last four weeks; a day gone by can be ticked too. */
export async function showHabits(api: LamplightApi, today: string, changed: (desk: Desk) => void) {
  const list = el('ul.decks');
  const said = el('p.hint', { role: 'status' });
  const change = async (c: DeskChange) => {
    const next = await api.changeDesk(c);
    said.textContent = next ? '' : H.full;
    if (next) { changed(next); draw(next); }
    return next;
  };
  // Kept on leaving the box: the list is drawn anew then, and would take the typing away before.
  const time = (value: string, keep?: (at: string) => void) => {
    const box = el('input', { type: 'time', value, 'aria-label': H.at, onblur: () => { if (box.value !== value) keep?.(box.value); } }) as HTMLInputElement;
    return box;
  };
  const row = (h: Habit) => {
    const run = habitRun(h, today);
    const due = habitsOn([h], today).length > 0;
    const tick = el('input', { type: 'checkbox', 'aria-label': fill(H.tick, { name: h.name }), onchange: () => { if (tick.checked) sfx('click'); void change({ do: 'tickHabit', id: h.id, day: today, done: tick.checked }); } }) as HTMLInputElement;
    tick.checked = h.done.includes(today);
    return el('li.deck.habit', {}, tick,
      el('div', {}, el('b', {}, h.name), el('span.hint', {}, run > 1 ? fill(H.run, { n: String(run) }) : due ? H.today : fill(H.rest, { days: h.on.map((d) => H.week[d]).join(H.join) })), el('label.habit-at.hint', {}, H.at, time(h.at ?? '', (at) => void change({ do: 'timeHabit', id: h.id, at: at || null })))),
      el('div.habit-weeks', { role: 'group', 'aria-label': H.weeks }, ...habitWeeks(h, today).map(({ day, state }) => el('button.habit-day', { type: 'button', 'data-state': day === today && state !== 'done' ? 'today' : state, disabled: day > today, title: `${day} ${H.states[day === today && state !== 'done' ? 'today' : state]}`, 'aria-label': `${day} ${H.states[day === today && state !== 'done' ? 'today' : state]}`,
        onclick: () => void change({ do: 'tickHabit', id: h.id, day, done: state !== 'done' }) }))),
      fixLink(h.name, () => [{ key: 'name', label: H.name, value: h.name, max: HABIT_CHARS }, { key: 'on', label: H.which, value: h.on, in: 'days' }], (patch) => change({ do: 'putRight', of: 'habits', id: h.id, patch })),
      el('button.link', { type: 'button', 'aria-label': fill(H.dropOne, { name: h.name }), onclick: () => void change({ do: 'dropHabit', id: h.id }) }, H.drop));
  };
  const draw = (desk: Desk) => list.replaceChildren(...(desk.habits.length ? desk.habits.map(row) : [el('li.hint', {}, H.none)]));
  const name = el('input', { type: 'text', maxlength: HABIT_CHARS, placeholder: H.name, 'aria-label': H.name, required: true }) as HTMLInputElement;
  const on = new Set(EVERY);
  const add = el('button.default', { type: 'submit' }, H.add) as HTMLButtonElement;
  const days = EVERY.map((d) => {
    const b = el('button.kind-chip', { type: 'button', 'aria-pressed': 'true', onclick: () => { if (!on.delete(d)) on.add(d); b.setAttribute('aria-pressed', String(on.has(d))); add.disabled = !on.size; } }, H.week[d]);
    return b;
  });
  const at = time('');
  const form = el('form.set-form', {}, el('h4', {}, H.make), name, el('div.kind-chips', { role: 'group', 'aria-label': H.which }, ...days), el('label.habit-at', {}, H.at, at), el('div.actions', {}, add));
  form.addEventListener('submit', async (e) => { e.preventDefault(); if (await change({ do: 'addHabit', name: name.value, on: [...on], ...(at.value ? { at: at.value } : {}) })) { name.value = at.value = ''; name.focus(); } });
  draw(await api.desk());
  replaceOpen(el('div.card.paper.habits-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, H.title), el('div.card-scroll', {}, list, form, takeLines(api, name, 'habits', today, change)), said));
}
