import { fill, strings } from '../../shared/i18n';
import { DEFAULT_AVATAR } from '../../shared/avatars';
import { el } from './dom';
import { unlessUrgent } from './urgentcard';
import type { LamplightApi, Material } from '../../shared/types';
import { keepUnsent, unsent } from '../../shared/unsent';
import { moreFiles } from './morefiles';
import { swapOffer } from './quickchange';
import { closeButton, closePanel, replaceOpen } from './panels';
import { withPortrait, youPortraitEl } from './portraits';

const V = strings.ui.revise;

/**
 * "Change it a bit": Adeng asks what isn't right, the user says it in their own words. Resolves with
 * what to change, or null if they leave it. `title` names an older commission picked from the notebook.
 */
export function showRevise(look = DEFAULT_AVATAR, title?: string, asks?: { mine: string[]; keep: (text: string) => void; drop: (text: string) => void }, start = '', files?: { api: LamplightApi; items: Material[] }, swap?: { api: LamplightApi; id: string }): Promise<string | null> {
  return new Promise((resolve) => {
    const ask = el('textarea', { rows: 3, maxlength: 2000, placeholder: V.placeholder, 'aria-label': V.text }) as HTMLTextAreaElement;
    // What was written for this one before and never got in is here again (D47); what the shop puts there itself comes first.
    const left = swap && !start ? unsent(swap.id) : '';
    ask.value = start || left;
    const wrote = () => { if (swap) keepUnsent(swap.id, ask.value); };
    const done = (text: string | null) => { resolve(text); closePanel(); };
    // Said often (plan-2.1.md K28): a click puts the words in, after what is there already. The user's own first, then a few of the shop's.
    const put = (text: string) => {
      const had = ask.value.trim();
      ask.value = had ? `${had}${/[。.!！?？]$/.test(had) ? V.after : V.join}${text}` : text;
      wrote();
      ask.focus();
    };
    // A new photo, a corrected table: handed over with the change (plan-2.1.md K197), picked, dropped here or pasted.
    const more = files ? moreFiles(files.api, files.items, V.files) : null;
    const keep = el('input', { type: 'checkbox' }) as HTMLInputElement;
    const often = asks ? el('div.kind-chips.revise-often', { role: 'group', 'aria-label': V.often },
      ...asks.mine.map((text) => {
        const row = el('span.sound-set', {}, el('button.kind-chip', { type: 'button', title: text, onclick: () => put(text) }, [...text].length > 24 ? `${[...text].slice(0, 23).join('')}\u2026` : text),
          el('button.link', { type: 'button', 'aria-label': fill(V.forget, { text }), onclick: () => { asks.drop(text); row.remove(); } }, '\u00D7'));
        return row;
      }),
      ...V.common.map((text) => el('button.kind-chip', { type: 'button', onclick: () => put(text) }, text))) : null;
    const offered = el('div', { role: 'status' });
    ask.addEventListener('input', () => { wrote(); offered.replaceChildren(); });
    const card = el('form.card.paper.meeting.revise', {},
      closeButton(),
      withPortrait('adeng', 'calm',
        el('div.card-title', {}, title ? `${V.title} · ${fill(V.oldFolder, { title })}` : V.title),
        el('div', {}, V.text)),
      el('div.speaker.you-says', {}, youPortraitEl(look), ask),
      left ? el('div.hint.revise-left', {}, V.left) : null,
      offered,
      often,
      asks ? el('label.toggle', {}, keep, V.remember) : null,
      more?.row,
      el('div.hint.revise-keep', {}, V.keep),
      el('div.actions', {},
        el('button', { type: 'button', onclick: () => { ask.value = ''; wrote(); done(null); } }, V.never),
        el('button.default', { type: 'submit' }, V.send)),
    );
    card.addEventListener('panel-closed', () => resolve(null));
    card.addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = ask.value.trim();
      if (!text) return;
      const send = () => unlessUrgent(text, () => { if (keep.checked) asks?.keep(text); done(text); });
      // Only one wording for another: the shop does that itself (D42), unless something was handed over with it.
      const offer = swap && !files?.items.length ? await swapOffer(swap.api, swap.id, text, { hand: send, changed: () => { ask.value = ''; wrote(); } }) : null;
      if (!offer) return send();
      offered.replaceChildren(offer);
      offer.querySelector<HTMLElement>('.quick-swap')!.focus();
    });
    more?.listen(card);
    replaceOpen(card);
    ask.focus();
  });
}
