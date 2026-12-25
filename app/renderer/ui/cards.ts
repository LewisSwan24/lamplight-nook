import { CARD_CHARS, CARD_NAME_CHARS, type Desk, type DeskChange, type InfoCard } from '../../shared/desk';
import { SHOPS } from '../../shared/dispatch';
import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const K = strings.ui.cards;

/**
 * What the user writes on slips again and again (plan-2.1.md K31): who they are, the colours of their brand, where the shop
 * is. Kept as cards here, and ticked on a slip to go in with it.
 */
export async function showCards(api: LamplightApi, edit?: InfoCard) {
  const desk = await api.desk();
  const said = el('div.hint', { role: 'status' });
  const change = async (c: DeskChange): Promise<Desk | null> => {
    const next = await api.changeDesk(c);
    if (next) await showCards(api);
    else said.textContent = K.full;
    return next;
  };
  const name = el('input', { type: 'text', maxlength: CARD_NAME_CHARS, placeholder: K.nameHint, 'aria-label': K.name }) as HTMLInputElement;
  const words = el('textarea', { rows: 4, maxlength: CARD_CHARS, placeholder: K.textHint, 'aria-label': K.text }) as HTMLTextAreaElement;
  name.value = edit?.name ?? '';
  words.value = edit?.text ?? '';
  const form = el('form.info-form', {}, name, words, el('div.actions', {},
    edit ? el('button', { type: 'button', onclick: () => void showCards(api) }, K.cancel) : null, el('button.default', { type: 'submit' }, edit ? K.save : K.add)));
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!name.value.trim()) return name.focus();
    if (!words.value.trim()) return words.focus();
    void change({ do: 'saveCard', ...(edit ? { id: edit.id } : {}), name: name.value, text: words.value });
  });
  replaceOpen(el('div.card.paper.info-cards', { role: 'dialog' }, closeButton(), el('div.card-title', {}, K.title),
    el('div.card-scroll', {}, el('p.hint', {}, K.about),
      desk.cards.length ? el('ul.info-list', {}, ...desk.cards.map((c) => {
        const drop = el('button.link', { type: 'button', onclick: () => {
          if (!drop.classList.contains('sure')) { drop.classList.add('sure'); drop.textContent = K.dropSure; return; }
          void change({ do: 'dropCard', id: c.id });
        } }, K.drop);
        const always = el('input', { type: 'checkbox', onchange: () => void change({ do: 'alwaysCard', id: c.id, on: always.checked }) }) as HTMLInputElement;
        always.checked = Boolean(c.always);
        return el('li', {}, el('div', {}, el('b', {}, c.name), el('p', {}, c.text), el('label.toggle', {}, always, K.always),
          // Which shops' slips it goes on (plan-2.1.md K138).
          c.always ? el('div.kind-chips.card-shops', { role: 'group', 'aria-label': K.shops }, el('span.hint', {}, c.shops?.length ? K.shops : K.everyShop), ...SHOPS.map((s) => el('button.kind-chip', { type: 'button', 'aria-pressed': String(!!c.shops?.includes(s)),
            onclick: () => void change({ do: 'cardShops', id: c.id, shops: c.shops?.includes(s) ? c.shops.filter((x) => x !== s) : [...(c.shops ?? []), s] }) }, strings.ui.shelf.shops[s]))) : null), el('div.info-acts', {}, el('button.link', { type: 'button', 'aria-label': fill(K.editThis, { name: c.name }), onclick: () => void showCards(api, c) }, K.edit), drop));
      })) : null,
      el('h4', {}, edit ? K.edit : K.newOne), form, said)));
  (edit ? words : name).focus();
}
