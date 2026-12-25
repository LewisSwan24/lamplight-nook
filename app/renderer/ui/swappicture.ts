import { fill, strings } from '../../shared/i18n';
import type { LamplightApi, WorkPicture } from '../../shared/types';
import { sfx } from '../audio/sound';
import { el } from './dom';

const X = strings.ui.swapPicture;

/** The pictures in a work, each to be changed for one of the user's own (plan-2.1.md K271), at no cost. `done` after a change. */
export function swapPictures(api: LamplightApi, id: string, pictures: readonly WorkPicture[], done: () => void): HTMLElement {
  const said = el('div.hint', { role: 'status' }, X.about);
  return el('details.swap-pictures', {}, el('summary', {}, fill(X.open, { n: String(pictures.length) })), said, el('div.swap-row', {}, ...pictures.map((p, i) => el('button.swap-one', { type: 'button', title: X.pick, 'aria-label': fill(X.pickOne, { n: String(i + 1), name: p.name }), onclick: async () => {
    const r = await api.swapPicture(id, p.key);
    if (r === null) return;
    if (r === 'done') { sfx('success'); return done(); }
    said.textContent = r === 'stale' ? X.unread : strings.ui.ownWords[r];
  } }, el('img', { src: p.look, alt: '' }), el('span.hint', {}, `${p.width} \u00D7 ${p.height}`)))));
}
