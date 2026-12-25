import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, RememberedAnswer } from '../../shared/types';
import { OWN_CHARS } from '../../shared/decision';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';
import { withPortrait } from './portraits';

const R = strings.ui.remembered;

/** What the staff remember the user saying (plan-2.1.md K214): the recent ones go along with every commission, so each can be put right or forgotten. */
export async function showRemembered(api: LamplightApi, wording: () => void) {
  const list = el('ul.remembered');
  const draw = (all: readonly RememberedAnswer[]) => {
    const part = (told: boolean) => all.filter((r) => r.told === told).map(row);
    list.replaceChildren(...(all.length ? [...part(true), ...(all.some((r) => !r.told) ? [el('li.hint', {}, R.older)] : []), ...part(false)] : [el('li.hint', {}, R.none)]));
  };
  const row = (r: RememberedAnswer): HTMLElement => {
    const li = el('li');
    const plain = () => li.replaceChildren(el('div', {}, r.q), el('div', {}, el('b', {}, r.a), ' ', el('span.hint', {}, fill(R.from, { title: r.title, date: r.date }))),
      el('div', {}, el('button.link', { type: 'button', 'aria-label': `${R.change} ${r.q}`, onclick: write }, R.change), ' ', el('button.link', { type: 'button', 'aria-label': `${R.forget} ${r.q}`, onclick: async () => draw(await api.rememberAs(r.q, null)) }, R.forget)));
    const write = () => {
      const box = el('input', { type: 'text', maxlength: OWN_CHARS, value: r.a, 'aria-label': r.q }) as HTMLInputElement;
      const form = el('form.ask-row', {}, box, el('button', { type: 'submit' }, R.keep));
      form.addEventListener('submit', async (e) => { e.preventDefault(); if (box.value.trim()) draw(await api.rememberAs(r.q, box.value)); });
      li.replaceChildren(el('div', {}, r.q), form);
      box.focus();
    };
    plain();
    return li;
  };
  draw(await api.remembered());
  replaceOpen(el('div.card.paper.remembered-card', {}, closeButton(), withPortrait('adeng', 'calm', el('div.card-title', {}, R.title), el('div', {}, R.about)), list,
    el('div.actions', {}, el('button', { type: 'button', onclick: wording }, strings.ui.wording.title))));
}
