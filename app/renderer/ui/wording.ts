import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { termsText, wordingOf } from '../../shared/wording';
import { sfx } from '../audio/sound';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const T = strings.ui.wording;

/** Words not wanted, and words always written one way (plan-2.1.md K200): told to the staff with every commission, and looked for in what comes back. */
export async function showWording(api: LamplightApi) {
  const { wording } = await api.desk();
  const shun = el('textarea', { rows: 5, placeholder: T.shunHint }) as HTMLTextAreaElement;
  shun.value = wording.shun.join('\n');
  const terms = el('textarea', { rows: 5, placeholder: T.termsHint }) as HTMLTextAreaElement;
  terms.value = termsText(wording);
  const said = el('span.hint', { role: 'status' });
  const save = async (e: Event) => {
    e.preventDefault();
    const desk = await api.changeDesk({ do: 'setWording', wording: wordingOf(shun.value, terms.value) });
    if (!desk) return;
    shun.value = desk.wording.shun.join('\n');
    terms.value = termsText(desk.wording);
    sfx('success');
    said.textContent = fill(T.kept, { n: String(desk.wording.shun.length + desk.wording.terms.length) });
  };
  replaceOpen(el('form.card.paper.wording-card', { onsubmit: (e: Event) => void save(e) }, closeButton(), el('div.card-title', {}, T.title), el('p.hint', {}, T.about),
    el('label', {}, T.shun, shun), el('label', {}, T.terms, terms),
    el('div.actions', {}, said, el('button.default', { type: 'submit' }, T.save))));
  shun.focus();
}
