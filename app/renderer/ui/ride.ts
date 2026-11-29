import { strings } from '../../shared/i18n';
import { el } from './dom';
import { closeButton, closePanel, replaceOpen } from './panels';

/**
 * The boat ride (plan-2.0.md J30): the old angler's offer on the dock, and what he says on the way, under the picture
 * with a way back to shore.
 */
export function showRideOffer(go: () => void, fish: () => void) {
  const R = strings.ui.ride;
  replaceOpen(el('div.card.paper.ride-offer', {},
    closeButton(),
    el('div.card-title.ride-who', {}, strings.ui.map.angler),
    el('p.ride-say', {}, R.offer),
    el('div.ride-buttons', {},
      el('button.primary.ride-go', { type: 'button', onclick: () => { closePanel(); go(); } }, R.go),
      // Or sit on the dock with him and fish a while (plan-2.0.md J31).
      el('button.fish-sit', { type: 'button', onclick: fish }, strings.ui.fishing.sit),
      el('button.ride-no', { type: 'button', onclick: () => closePanel() }, R.no))));
}

/** The strip under the picture while on the water: who is talking, the line, and the way back to shore. */
export function rideStrip(off: () => void) {
  const who = el('span.ride-who', {});
  const line = el('span.ride-line', {});
  const button = el('button.ride-off', { type: 'button', onclick: off });
  const strip = el('div.ride-strip.paper', { role: 'status', hidden: true }, who, line, button);
  return {
    strip,
    show() {
      who.textContent = strings.ui.map.angler;
      line.textContent = '';
      button.textContent = strings.ui.ride.off;
      strip.hidden = false;
    },
    say(text: string) {
      line.textContent = text;
    },
    hide() {
      strip.hidden = true;
    },
    get text() {
      return line.textContent ?? '';
    },
  };
}
