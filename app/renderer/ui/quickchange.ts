import { fill, strings } from '../../shared/i18n';
import { swapAsked } from '../../shared/swapasked';
import { keepUnsent, unsent } from '../../shared/unsent';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { unlessUrgent } from './urgentcard';

const Q = strings.ui.quickChange;
type Swaps = Pick<LamplightApi, 'swapWords'>;

/**
 * "把周三改成周四" needs nobody (D42): when that is all that is asked and the words are in the work, the shop offers to swap them itself.
 * Null when it is something for the staff. `hand`: they are to do it after all; `changed`: it is done.
 */
export async function swapOffer(api: Swaps, id: string, text: string, then: { hand: () => void; changed: () => void }): Promise<HTMLElement | null> {
  const swap = swapAsked(text);
  if (!swap) return null;
  const [seen] = await api.swapWords([id], swap.find, null);
  if (!seen?.n) return null;
  const box = el('div.quick-offer', {}, el('div', {}, fill(Q.found, { n: String(seen.n), find: swap.find })), seen.line ? el('div.hint', {}, seen.line) : null,
    el('div.actions', {}, el('button', { type: 'button', onclick: then.hand }, Q.staff),
      el('button.default.quick-swap', { type: 'button', onclick: async (e: Event) => {
        (e.target as HTMLButtonElement).disabled = true;
        const [done] = await api.swapWords([id], swap.find, swap.to);
        if (done?.why || !done?.n) return box.replaceChildren(el('div.hint.warn', {}, strings.ui.ownWords[done?.why ?? 'gone']));
        sfx('success');
        box.replaceChildren(el('div', {}, fill(Q.done, { n: String(done.n), to: swap.to })));
        then.changed();
      } }, fill(Q.swap, { to: swap.to }))));
  return box;
}

/** What is not right yet, said on the card the work is handed over on: a line, and it goes back. */
export function quickChange(o: { api: Swaps; id: string; hand: (text: string) => void; changed: () => void }): HTMLElement {
  const words = el('input', { type: 'text', maxlength: 500, placeholder: Q.placeholder, 'aria-label': Q.label }) as HTMLInputElement;
  // Written before and not handed in, or handed in and not taken: still here (D47).
  words.value = unsent(o.id);
  const out = el('div', { role: 'status' });
  words.addEventListener('input', () => { keepUnsent(o.id, words.value); out.replaceChildren(); });
  const form = el('form.quick-change', {}, words, el('button', { type: 'submit' }, Q.go), out);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = words.value.trim();
    if (!text) return words.focus();
    const offer = await swapOffer(o.api, o.id, text, { hand: () => unlessUrgent(text, () => o.hand(text)), changed: () => { words.value = ''; keepUnsent(o.id, ''); o.changed(); } });
    if (!offer) return unlessUrgent(text, () => o.hand(text));
    out.replaceChildren(offer);
    offer.querySelector<HTMLElement>('.quick-swap')!.focus();
  });
  return form;
}
