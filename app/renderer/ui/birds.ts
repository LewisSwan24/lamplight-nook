import birdsUrl from '../../../assets/sprites/birds.png';
import { BIRD_IDS, namesFor, type BirdId } from '../../shared/birds';
import { fill, strings } from '../../shared/i18n';
import { sing } from '../audio/birdsong';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/** A bird standing, `scale` times its size (scripts/art/birds.py). */
export const birdIcon = (id: BirdId, scale = 2) => el('span.bird-icon', { 'aria-hidden': 'true', style: `background-image:url(${birdsUrl});--row:${BIRD_IDS.indexOf(id)};--rows:${BIRD_IDS.length};--s:${scale}` });

/**
 * What bird is that (plan-2.1.md K9): its picture close up, what to look at, and three names. A wrong one says what that
 * other bird would look like and leaves two; the right one tells about it and `known` writes it down.
 */
export function showBird(id: BirdId, seed: number, known: () => Promise<unknown>) {
  const B = strings.ui.birds;
  const said = el('p.bird-said', { 'aria-live': 'polite' }, B.birds[id].look);
  const names = el('div.bird-names', {});
  const names3 = namesFor(id, seed);
  for (const b of names3) {
    const pick = el('button', { type: 'button', 'data-bird': b, onclick: () => {
      if (b !== id) {
        pick.setAttribute('disabled', '');
        said.textContent = fill(B.wrong, { name: B.birds[b].name, look: B.birds[b].look });
        return;
      }
      void known();
      sing(id);
      said.textContent = fill(B.right, { name: B.birds[id].name, about: B.birds[id].about });
      names.replaceChildren(
        el('button', { type: 'button', onclick: () => sing(id) }, B.hear),
        el('button.default', { type: 'button', onclick: () => closePanel() }, B.done));
    } }, B.birds[b].name);
    names.append(pick);
  }
  replaceOpen(el('div.card.paper.bird-card', { role: 'dialog', 'data-bird': id },
    closeButton(), el('div.card-title', {}, B.title), el('div.bird-close', {}, birdIcon(id, 8)), said, names));
}
