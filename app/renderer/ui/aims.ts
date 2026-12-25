import { AIM_CHARS, aimNow, UNIT_CHARS, type Aim } from '../../shared/aims';
import type { Desk, DeskChange } from '../../shared/desk';
import { fill, locale, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { fixLink } from './fix';
import { closeButton, replaceOpen } from './panels';

const A = strings.ui.aims;
const say = (n: number) => new Intl.NumberFormat(locale(), { maximumFractionDigits: 2 }).format(n / 100);
const dayName = (day: string) => new Intl.DateTimeFormat(locale(), { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T00:00:00Z`));

/** Things added to bit by bit (plan-2.1.md K139): a line for each, a box to add to it, and how long it may still take. */
export async function showAims(api: LamplightApi, today: string) {
  const said = el('p.hint', { role: 'status' });
  const list = el('ul.aim-list');
  const change = async (c: DeskChange) => {
    const desk = await api.changeDesk(c);
    said.textContent = desk ? '' : A.full;
    if (desk) draw(desk);
    return desk;
  };
  const row = (a: Aim) => {
    const now = aimNow(a, today);
    const amount = (n: number) => (a.unit ? fill(A.amount, { n: say(n), unit: a.unit }) : say(n));
    const last = [...a.log].reverse().find((l) => l.n > 0);
    // The last amount stands ready: most days are like the one before.
    const box = el('input', { type: 'number', step: 0.01, required: true, value: last ? last.n / 100 : '', 'aria-label': fill(A.addTo, { name: a.name }) }) as HTMLInputElement;
    const add = el('form.aim-add', {}, box, el('button', { type: 'submit' }, A.add));
    add.addEventListener('submit', async (e) => {
      e.preventDefault();
      const desk = await change({ do: 'addToAim', id: a.id, n: Math.round(box.valueAsNumber * 100) });
      const next = desk?.aims.find((x) => x.id === a.id);
      if (!next) return;
      const done = aimNow(next, today).done;
      sfx(done && !now.done ? 'success' : 'click');
      if (done && !now.done) said.textContent = fill(A.reached, { name: a.name });
    });
    const words = [a.by ? fill(now.days !== null && now.days <= 0 ? A.past : A.by, { day: dayName(a.by) }) : '', now.aDay ? fill(A.aDay, { n: amount(now.aDay) }) : '', !now.done && now.more && now.more < 3650 ? fill(A.more, { n: String(now.more) }) : ''].filter(Boolean).join(' \u00B7 ');
    return el(`li${now.done ? '.done' : ''}`, {},
      el('div.aim-head', {}, el('b', {}, a.name), el('span', {}, fill(A.of, { n: amount(now.sum), goal: amount(a.goal) }))),
      el('div.focus-goal-line', { role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-valuenow': Math.floor(now.part * 100), 'aria-label': a.name }, el('i', { style: `width:${now.part * 100}%` })),
      el('div.aim-foot', {}, el('span.hint', {}, now.done ? A.done : words), add,
        a.log.length ? el('button.link', { type: 'button', title: A.back, onclick: () => void change({ do: 'backAim', id: a.id }) }, A.back) : null,
        fixLink(a.name, () => [{ key: 'name', label: A.name, value: a.name, max: AIM_CHARS }, { key: 'goal', label: A.goal, value: a.goal / 100, in: 'number' }, { key: 'unit', label: A.unit, value: a.unit, max: UNIT_CHARS, must: false }, { key: 'by', label: A.when, value: a.by ?? '', in: 'date', must: false }], (v) => change({ do: 'putRight', of: 'aims', id: a.id, patch: { ...v, goal: Math.round(Number(v.goal) * 100) } })),
        el('button.link', { type: 'button', 'aria-label': fill(A.dropOne, { name: a.name }), onclick: () => void change({ do: 'dropAim', id: a.id }) }, A.drop)));
  };
  const draw = (desk: Desk) => list.replaceChildren(...(desk.aims.length ? [...desk.aims].sort((a, b) => Number(aimNow(a, today).done) - Number(aimNow(b, today).done)).map(row) : [el('li.hint', {}, A.none)]));
  const name = el('input', { type: 'text', maxlength: AIM_CHARS, required: true, placeholder: A.name, 'aria-label': A.name }) as HTMLInputElement;
  const goal = el('input', { type: 'number', min: 0.01, step: 0.01, max: 10_000_000, required: true, placeholder: A.goal, 'aria-label': A.goal }) as HTMLInputElement;
  const unit = el('input', { type: 'text', maxlength: UNIT_CHARS, placeholder: A.unit, 'aria-label': A.unit }) as HTMLInputElement;
  const by = el('input', { type: 'date', min: today, 'aria-label': A.when }) as HTMLInputElement;
  const form = el('form.aim-form', {}, el('h4', {}, A.newOne), name, goal, unit, el('label', {}, A.when, by), el('button.default', { type: 'submit' }, A.make));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!await change({ do: 'addAim', name: name.value, unit: unit.value, goal: Math.round(goal.valueAsNumber * 100), by: by.value || undefined })) return;
    name.value = goal.value = unit.value = by.value = '';
  });
  draw(await api.desk());
  replaceOpen(el('div.card.paper.aims-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, A.title), el('div.card-scroll', {}, list, form), said));
}
