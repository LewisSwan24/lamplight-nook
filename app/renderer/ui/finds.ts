import findsUrl from '../../../assets/sprites/finds.png';
import { FIND_IDS, FIND_OWNER, isOwned, type FindId } from '../../shared/finds';
import { fill, strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/** A find's picture, `scale` times its size (scripts/art/finds.py). */
export const findIcon = (id: FindId, scale = 3) => el('span.find-icon', { 'aria-hidden': 'true', style: `background-image:url(${findsUrl});--cells:${FIND_IDS.length};--cell:${FIND_IDS.indexOf(id)};--px:${12 * scale}px` });

/**
 * Something picked up off the bank (plan-2.1.md K8): what it is, whether it is the first, the letter if it is the
 * bottle, and, when someone along the streets lost it, the way to give it back.
 */
export function showFind(at: { id: FindId; first: boolean; letter: string | null; canReturn: boolean }, back: () => Promise<boolean>) {
  const F = strings.ui.finds;
  const what = F.things[at.id];
  const said = el('p.find-said', { 'aria-live': 'polite', hidden: true });
  const actions = el('div.actions', {}, el('button', { type: 'button', onclick: () => closePanel() }, F.keep));
  if (at.canReturn && isOwned(at.id)) {
    const who = strings.guests[FIND_OWNER[at.id]];
    const id = at.id;
    actions.prepend(el('button.default.find-back', { type: 'button', onclick: async () => {
      if (!(await back())) return;
      said.textContent = fill(F.says, { who, line: F.thanks[id] });
      said.hidden = false;
      actions.replaceChildren(el('button.default', { type: 'button', onclick: () => closePanel() }, F.done));
    } }, fill(F.back, { who })));
  }
  replaceOpen(el('div.card.paper.find-card', { role: 'dialog', 'data-find': at.id },
    closeButton(),
    el('div.card-title', {}, fill(F.found, { what: what.name })),
    el('div.find-body', {}, findIcon(at.id, 6), el('div', {}, el('p', {}, what.about), el('p.hint', {}, at.first ? F.first : F.more))),
    at.letter ? el('blockquote.find-letter', {}, at.letter) : null,
    said, actions));
}
