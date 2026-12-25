import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, Work } from '../../shared/types';
import { el } from './dom';
import { closeButton, replaceOpen } from './panels';

const B = strings.ui.beside;

/**
 * Two works side by side (plan-2.1.md K62): the picture of each, or their words, scrolled together. Keeping one stars it
 * and puts the other away; nothing is deleted.
 */
export async function showBeside(api: LamplightApi, pair: [Work, Work], back: () => void) {
  const seen = await Promise.all(pair.map((w) => api.peekWork(w.id)));
  let words = seen.some((s) => !s?.picture) && seen.some((s) => s?.words.length);
  let together = true;
  const sides = pair.map((w, i) => {
    const body = el('div.beside-body', { tabindex: 0, 'aria-label': w.title });
    const keep = el('button', { type: 'button', onclick: async () => {
      const other = pair[1 - i];
      await Promise.all([api.markWork(w.id, { star: true, away: false }), api.markWork(other.id, { away: true })]);
      said.textContent = fill(B.kept, { title: w.title, other: other.title });
      for (const s of sides) s.keep.disabled = true;
    } }, B.keep) as HTMLButtonElement;
    return { w, body, keep, seen: seen[i] };
  });
  const said = el('p.hint', { role: 'status' });
  const draw = () => {
    for (const s of sides) {
      const { picture, words: lines = [] } = s.seen ?? {};
      s.body.replaceChildren(!s.seen ? el('p.hint', {}, strings.ui.shelf.gone)
        : words || !picture ? el('div.peek-words', {}, ...(lines.length ? lines.map((l) => el('p', {}, l)) : [el('p.hint', {}, B.noWords)]))
          : el('img.peek-picture', { src: picture, alt: s.w.title }));
      s.body.scrollTop = 0;
    }
    for (const t of tabs) t.setAttribute('aria-pressed', String((t.dataset.show === 'words') === words));
  };
  // Scrolled by the share of the way down, as the two may not be as long.
  sides.forEach((s, i) => s.body.addEventListener('scroll', () => {
    const other = sides[1 - i].body;
    if (!together || !s.body.matches(':hover, :focus-within, :focus')) return;
    other.scrollTop = (s.body.scrollTop / Math.max(1, s.body.scrollHeight - s.body.clientHeight)) * (other.scrollHeight - other.clientHeight);
  }));
  const tabs = (['picture', 'words'] as const).map((t) => el('button.kind-chip', { type: 'button', 'data-show': t, onclick: () => { words = t === 'words'; draw(); } }, strings.ui.peek.tabs[t]));
  const tie = el('input', { type: 'checkbox', onchange: () => { together = tie.checked; } }) as HTMLInputElement;
  tie.checked = true;
  draw();
  replaceOpen(el('div.card.paper.beside-card', { role: 'dialog' }, closeButton(), el('div.card-title', {}, B.title),
    el('div.beside-top', {}, el('div.kind-chips', {}, ...tabs), el('label.toggle', {}, tie, B.together)),
    el('div.beside', {}, ...sides.map((s) => el('section', {}, el('h4', {}, s.w.title), el('span.hint', {}, s.w.date), s.body,
      el('div.beside-acts', {}, el('button.link', { type: 'button', onclick: () => void api.openWork(s.w.id) }, strings.ui.shelf.open), s.keep)))),
    said, el('div.actions', {}, el('button', { type: 'button', onclick: back }, strings.ui.peek.back))));
}
