import { fill, strings } from '../../shared/i18n';
import type { LamplightApi } from '../../shared/types';
import { sfx } from '../audio/sound';
import { comesBack, el } from './dom';

const S = strings.ui.swapWords;

/** One word changed for another everywhere in the works in hand (plan-2.1.md K246): a name, a number, a date. No cost, and each keeps its last version. */
export function swapWords(api: LamplightApi, works: { id: string; title: string }[]): HTMLElement {
  const find = el('input', { type: 'text', maxlength: 200, 'aria-label': S.find, placeholder: S.find, spellcheck: 'false' }) as HTMLInputElement;
  const to = el('input', { type: 'text', maxlength: 200, 'aria-label': S.to, placeholder: S.to, spellcheck: 'false' }) as HTMLInputElement;
  const out = el('div', { role: 'status' });
  const titleOf = (id: string) => works.find((w) => w.id === id)?.title ?? '';
  const form = el('form.swap-words', {}, find, to, el('button', { type: 'submit' }, S.look), out);
  const again = () => out.replaceChildren();
  find.addEventListener('input', again);
  to.addEventListener('input', again);
  form.addEventListener('submit', comesBack(async (e) => {
    e.preventDefault();
    const [a, b] = [find.value, to.value];
    if (!a.trim() || a === b) return find.focus();
    const seen = await api.swapWords(works.map((w) => w.id), a, null);
    const hits = seen.filter((s) => s.n);
    if (!hits.length) return out.replaceChildren(el('span.hint', {}, S.none));
    const total = hits.reduce((n, h) => n + h.n, 0);
    out.replaceChildren(el('div', {}, fill(S.found, { n: String(total), works: String(hits.length) })),
      el('ul', {}, ...hits.map((h) => el('li', {}, el('b', {}, titleOf(h.id)), ` ${h.n} `, h.line ? el('span.hint', {}, h.line) : null))),
      el('button', { type: 'button', onclick: async (ev: Event) => {
        (ev.target as HTMLButtonElement).disabled = true;
        const done = await api.swapWords(hits.map((h) => h.id), a, b);
        const missed = done.filter((d) => d.why);
        if (missed.length < done.length) sfx('success');
        out.replaceChildren(el('div', {}, fill(b ? S.done : S.doneGone, { n: String(done.reduce((n, d) => n + (d.why ? 0 : d.n), 0)), to: b })),
          ...missed.map((m) => el('div.hint.warn', {}, `${titleOf(m.id)}: ${strings.ui.ownWords[m.why!]}`)));
      } }, b ? fill(S.go, { to: b }) : S.goGone));
  }));
  return form;
}
