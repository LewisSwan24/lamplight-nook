import { MAX_NOTES, MAX_SLIPS } from '../../shared/desk';
import { fill, strings } from '../../shared/i18n';
import type { TemplateId } from '../../shared/templates';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const P = strings.ui.packs;
type Pack = { name: string; about: string; day: string; steps: { before: number; text: string }[]; slips: { kind: string; name: string; want: string }[] };
const dayBefore = (day: string, n: number) => new Date(Date.parse(`${day}T00:00:00Z`) - n * 86_400_000).toISOString().slice(0, 10);

/**
 * Everything for a big day in one go (plan-2.1.md K295): counted back from the day, what is to be done as notes with their dates, and
 * the slips for it saved, as a set, with blanks to fill in when they are handed in. Nothing is ordered and nothing is paid yet.
 */
export function showPacks(api: LamplightApi, today: string, sets: () => void, notes: () => void, own: () => void) {
  const list = Object.values(P.list) as Pack[];
  const one = (pack: Pack) => {
    const day = el('input', { type: 'date', min: today, value: dayBefore(today, -30), required: true, onchange: () => draw() }) as HTMLInputElement;
    const said = el('p.hint', { role: 'status' });
    const tick = () => el('input', { type: 'checkbox', checked: true }) as HTMLInputElement;
    const steps = pack.steps.map((s) => ({ ...s, tick: tick(), when: el('span.hint') }));
    const slips = pack.slips.map((s) => ({ ...s, tick: tick() }));
    /** A day that has gone by is today. */
    const due = (s: { before: number }) => { const d = dayBefore(day.value, s.before); return d < today ? today : d; };
    const draw = () => { if (day.value) for (const s of steps) s.when.textContent = ` ${due(s)}`; };
    const form = el('form', {}, el('p.hint', {}, pack.about), el('label', {}, pack.day, ' ', day),
      el('h4', {}, P.steps), ...steps.map((s) => el('label.toggle', {}, s.tick, el('span', {}, s.text, s.when))),
      el('h4', {}, P.slips), ...slips.map((s) => el('label.toggle', {}, s.tick, el('span', {}, el('b', {}, s.name), el('span.hint', {}, ` ${s.want}`)))),
      said, el('div.actions', {}, el('button', { type: 'button', onclick: () => showPacks(api, today, sets, notes, own) }, strings.ui.peek.back), el('button.default', { type: 'submit' }, P.go)));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const desk = await api.desk();
      const [todo, orders] = [steps.filter((s) => s.tick.checked), slips.filter((s) => s.tick.checked)];
      const newSlips = orders.filter((s) => !desk.slips.some((x) => x.name === s.name)).length;
      if (desk.notes.length + todo.length > MAX_NOTES) return void (said.textContent = fill(P.fullNotes, { n: String(MAX_NOTES) }));
      if (desk.slips.length + newSlips > MAX_SLIPS) return void (said.textContent = fill(P.fullSlips, { n: String(MAX_SLIPS) }));
      for (const s of todo) await api.changeDesk({ do: 'addNote', text: s.text, due: due(s) });
      let now = desk;
      // One of that name is the user's own, and stays as it is.
      for (const s of orders) if (!desk.slips.some((x) => x.name === s.name)) now = (await api.changeDesk({ do: 'saveSlip', name: s.name, slip: { want: s.want, template: s.kind as TemplateId } })) ?? now;
      const ids = now.slips.filter((x) => orders.some((s) => s.name === x.name)).map((x) => x.id);
      if (ids.length > 1) await api.changeDesk({ do: 'saveSet', name: pack.name, slips: ids });
      await api.changeDesk({ do: 'addCount', name: pack.day, day: day.value });
      sfx('success');
      replaceOpen(el('div.card.paper.packs-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, pack.name),
        el('p', {}, fill(P.done, { steps: String(todo.length), slips: String(orders.length) })),
        el('div.actions', {}, el('button', { type: 'button', onclick: notes }, P.toNotes), ids.length > 1 ? el('button.default', { type: 'button', onclick: sets }, P.toSets) : null)));
    });
    draw();
    replaceOpen(el('div.card.paper.packs-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, pack.name), el('div.card-scroll', {}, form)));
    day.focus();
  };
  replaceOpen(el('div.card.paper.packs-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, P.title), el('p.hint', {}, P.about),
    el('ul.decks.card-scroll', {}, ...list.map((pack) => el('li.deck', {}, el('div', {}, el('b', {}, pack.name), el('span.hint', {}, pack.about)), el('button.default', { type: 'button', onclick: () => one(pack) }, P.open)))), el('div.actions', {}, el('button.link', { type: 'button', onclick: own }, P.own))));
}
