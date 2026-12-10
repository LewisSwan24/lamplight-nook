import { strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/** On a snowy day by the wildflowers (plan-2.0.md J43): build a snowman? `start` is called on yes. */
export function showSnowmanOffer(start: () => void) {
  const S = strings.ui.snowman;
  replaceOpen(el('div.card.paper.snowman-offer', {},
    closeButton(),
    el('div.card-title', {}, S.title),
    el('p.ride-say', {}, S.ask),
    el('div.ride-buttons', {},
      el('button.primary.snowman-yes', { type: 'button', onclick: () => { closePanel(); start(); } }, S.yes),
      el('button.snowman-no', { type: 'button', onclick: () => closePanel() }, S.no))));
}
