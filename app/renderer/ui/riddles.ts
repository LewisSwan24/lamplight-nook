import { fill, strings } from '../../shared/i18n';
import { guessed, riddleAt } from '../../shared/riddles';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const R = strings.ui.riddles;

/** A riddle to guess (plan-2.1.md K148): a hint for the asking, the answer for giving up; only the guessed ones are kept. */
export async function showRiddles(api: LamplightApi, today: string, skip = 0) {
  const { riddles } = await api.desk();
  const at = riddleAt(riddles, R.list.length, today, skip);
  const count = el('p.hint', {}, fill(R.count, { n: String(riddles.length), all: String(R.list.length) }));
  const solved = riddles.length ? el('details.riddle-solved', {}, el('summary', {}, R.solved), el('ul.week-list', {}, ...riddles.filter((i) => R.list[i]).map((i) => el('li', {}, el('b', {}, R.list[i].a[0]), ` ${R.list[i].q}`)))) : null;
  const card = (...body: (Node | null)[]) => replaceOpen(el('div.card.paper.riddle-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, R.title), ...body.filter((b) => b !== null)));
  if (at === null) return card(el('p', {}, R.all), count, el('div.card-scroll', {}, solved));
  const riddle = R.list[at];
  const said = el('p.hint', { role: 'status' });
  const box = el('input', { type: 'text', maxlength: 24, required: true, placeholder: R.guess, 'aria-label': R.guess, autocomplete: 'off' }) as HTMLInputElement;
  const next = (label: string, by: number) => el('button.default', { type: 'button', onclick: () => void showRiddles(api, today, by) }, label);
  const actions = el('div.actions', {}, el('button.link', { type: 'button', onclick: (e: Event) => { said.textContent = fill(R.hintIs, { text: riddle.hint }); (e.target as HTMLElement).remove(); box.focus(); } }, R.hint),
    el('button.link', { type: 'button', onclick: () => { form.remove(); said.textContent = fill(R.answerIs, { text: riddle.a[0] }); const go = next(R.next, skip + 1); actions.replaceChildren(go); go.focus(); } }, R.giveUp),
    el('button', { type: 'button', onclick: () => void showRiddles(api, today, skip + 1) }, R.other));
  const form = el('form.riddle-form', {}, box, el('button.default', { type: 'submit' }, R.say));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!guessed(box.value, riddle.a)) { said.textContent = R.wrong; box.select(); return; }
    await api.changeDesk({ do: 'riddle', at });
    sfx('success');
    form.remove();
    said.textContent = fill(R.right, { text: riddle.a[0] });
    const go = next(R.next, skip);
    actions.replaceChildren(go);
    go.focus();
  });
  card(el('p.riddle-words', {}, riddle.q), form, said, actions, count, solved && el('div.card-scroll', {}, solved));
  box.focus();
}
