import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * The card at a night market stall (plan-2.0.md J19): the keeper asks whether you will take one thing home, the one
 * for this festival. `take` is called on yes.
 */
export function showMarketOffer(say: string, labels: { take: string; leave: string }, take: () => void) {
  replaceOpen(el('div.card.paper.market-offer', {},
    closeButton(),
    el('p.ride-say', {}, say),
    el('div.ride-buttons', {},
      el('button.primary.market-take', { type: 'button', onclick: () => { closePanel(); take(); } }, labels.take),
      el('button.market-leave', { type: 'button', onclick: () => closePanel() }, labels.leave))));
}
